from fastapi import APIRouter, HTTPException, Depends, Header, status
from typing import List, Optional, Dict, Any
from backend.app.models.schemas import (
    NodeSchema, GatewaySchema, MessageCreate, MessageSchema,
    RouteSchema, TelemetrySchema, NetworkEventSchema, AlertSchema,
    FailureRequest, RestoreRequest, NetworkHealthSummary,
    UserLogin, Token, UserBase
)
from backend.app.services.network_service import get_simulator
from backend.app.security.auth import (
    verify_password, create_access_token, decode_access_token,
    get_password_hash
)

router = APIRouter(prefix="/api")

# In-memory users for lightweight demo auth
USERS_DB = {
    "admin": {"username": "admin", "password_hash": get_password_hash("admin123"), "role": "ADMIN", "full_name": "Chief Network Operator"},
    "operator": {"username": "operator", "password_hash": get_password_hash("operator123"), "role": "OPERATOR", "full_name": "Field Technician"}
}

def get_current_user(authorization: Optional[str] = Header(None)) -> Optional[Dict[str, Any]]:
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.split(" ")[1]
    payload = decode_access_token(token)
    if not payload:
        return None
    username = payload.get("sub")
    if username in USERS_DB:
        return USERS_DB[username]
    return None

@router.post("/auth/login", response_model=Token)
def login(login_data: UserLogin):
    user = USERS_DB.get(login_data.username)
    if not user or not verify_password(login_data.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials. Use admin / admin123 or operator / operator123."
        )
    token = create_access_token({"sub": user["username"], "role": user["role"]})
    return Token(
        access_token=token,
        token_type="bearer",
        user=UserBase(username=user["username"], role=user["role"], full_name=user["full_name"])
    )

@router.get("/auth/me", response_model=UserBase)
def get_me(user: Optional[Dict[str, Any]] = Depends(get_current_user)):
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return UserBase(username=user["username"], role=user["role"], full_name=user["full_name"])

@router.get("/nodes", response_model=List[Dict[str, Any]])
def list_nodes():
    sim = get_simulator()
    return list(sim.nodes.values())

@router.get("/nodes/{node_id}")
def get_node(node_id: str):
    sim = get_simulator()
    if node_id not in sim.nodes:
        raise HTTPException(status_code=404, detail="Node not found")
    node_data = sim.nodes[node_id]
    # Also attach current best route from this node to Gateway
    route_info = sim.router.find_best_route(
        source_id=node_id,
        destination_id="Command Server",
        network_nodes=sim.nodes,
        link_states=sim.link_states,
        gateway_online=(sim.gateway["status"] == "ONLINE"),
        internet_online=sim.gateway["is_internet_available"]
    )
    return {
        "node": node_data,
        "routing": route_info
    }

@router.get("/network/status", response_model=NetworkHealthSummary)
def get_network_status():
    sim = get_simulator()
    return sim.compute_network_health()

@router.get("/routes")
def list_routes():
    sim = get_simulator()
    gw_online = (sim.gateway["status"] == "ONLINE")
    internet_online = sim.gateway["is_internet_available"]
    all_routes = []
    
    for n_id in sim.nodes.keys():
        res = sim.router.find_best_route(
            source_id=n_id,
            destination_id="Command Server",
            network_nodes=sim.nodes,
            link_states=sim.link_states,
            gateway_online=gw_online,
            internet_online=internet_online
        )
        all_routes.append({
            "source_id": n_id,
            "destination_id": "Command Server",
            "decision": res
        })
    
    return {
        "gateway": sim.gateway,
        "links": sim.link_states,
        "routes": all_routes
    }

@router.post("/messages", response_model=Dict[str, Any])
def create_message(msg: MessageCreate):
    sim = get_simulator()
    result = sim.send_message(
        sender_id=msg.sender_id,
        receiver_id=msg.receiver_id,
        text=msg.message,
        priority=msg.priority
    )
    return result

@router.get("/messages", response_model=List[Dict[str, Any]])
def list_messages(priority: Optional[str] = None):
    sim = get_simulator()
    msgs = sim.messages
    if priority:
        msgs = [m for m in msgs if m["priority"].upper() == priority.upper()]
    return msgs

@router.post("/simulation/failure")
def trigger_failure(req: FailureRequest):
    sim = get_simulator()
    sim.trigger_failure(req.target_type, req.target_id, req.reason or "Manual injection")
    return {"status": "success", "message": f"Failure injected into {req.target_type} {req.target_id}"}

@router.post("/simulation/restore")
def trigger_restore(req: RestoreRequest):
    sim = get_simulator()
    sim.trigger_restore(req.target_type, req.target_id)
    return {"status": "success", "message": f"Restored {req.target_type} {req.target_id}"}

@router.get("/events", response_model=List[Dict[str, Any]])
def list_events():
    sim = get_simulator()
    return sim.events

@router.get("/alerts", response_model=List[Dict[str, Any]])
def list_alerts():
    sim = get_simulator()
    return sim.alerts

@router.get("/telemetry", response_model=List[Dict[str, Any]])
def list_telemetry():
    sim = get_simulator()
    return sim.telemetry_history
