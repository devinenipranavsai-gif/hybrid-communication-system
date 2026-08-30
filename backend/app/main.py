import asyncio
import json
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from backend.app.api.endpoints import router as api_router
from backend.app.services.network_service import get_simulator
from backend.app.database.db import init_db

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("HybridCommBackend")

# Active WebSocket subscribers
active_connections: list[WebSocket] = []

async def broadcast_network_state():
    """Broadcasts live state snapshots to all connected WebSockets."""
    if not active_connections:
        return
    sim = get_simulator()
    payload = {
        "type": "NETWORK_UPDATE",
        "health": sim.compute_network_health(),
        "nodes": list(sim.nodes.values()),
        "gateway": sim.gateway,
        "links": sim.link_states,
        "recent_messages": sim.messages[:15],
        "active_alerts": [a for a in sim.alerts if a["status"] == "ACTIVE"],
        "recent_events": sim.events[:10]
    }
    dead_connections = []
    for ws in active_connections:
        try:
            await ws.send_text(json.dumps(payload))
        except Exception:
            dead_connections.append(ws)
    
    for dead in dead_connections:
        if dead in active_connections:
            active_connections.remove(dead)

async def simulation_background_loop():
    """Simulates realistic field node telemetry and periodic link health."""
    sim = get_simulator()
    while True:
        try:
            await asyncio.sleep(2.5)
            sim.generate_step_telemetry()
            await broadcast_network_state()
        except asyncio.CancelledError:
            break
        except Exception as e:
            logger.error(f"Error in simulation loop: {e}")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("Initializing SQLite database & simulation engine...")
    init_db()
    sim_task = asyncio.create_task(simulation_background_loop())
    yield
    # Shutdown
    sim_task.cancel()
    try:
        await sim_task
    except asyncio.CancelledError:
        pass

app = FastAPI(
    title="Hybrid Resilient Communication System API",
    description="Backend service for multi-node resilient communication network simulation",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)

@app.websocket("/ws/network")
async def websocket_network_endpoint(websocket: WebSocket):
    await websocket.accept()
    active_connections.append(websocket)
    logger.info(f"New WebSocket client connected. Total clients: {len(active_connections)}")
    
    # Send immediate state on connect
    try:
        sim = get_simulator()
        init_payload = {
            "type": "INITIAL_STATE",
            "health": sim.compute_network_health(),
            "nodes": list(sim.nodes.values()),
            "gateway": sim.gateway,
            "links": sim.link_states,
            "recent_messages": sim.messages[:20],
            "active_alerts": sim.alerts,
            "recent_events": sim.events[:15]
        }
        await websocket.send_text(json.dumps(init_payload))

        while True:
            data = await websocket.receive_text()
            # Handle incoming ping / command
            try:
                cmd = json.loads(data)
                if cmd.get("action") == "PING":
                    await websocket.send_text(json.dumps({"type": "PONG"}))
            except Exception:
                pass
    except WebSocketDisconnect:
        if websocket in active_connections:
            active_connections.remove(websocket)
        logger.info("WebSocket client disconnected.")
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        if websocket in active_connections:
            active_connections.remove(websocket)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.app.main:app", host="0.0.0.0", port=8000, reload=True)
