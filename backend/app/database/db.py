import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session
from backend.app.models.entities import Base, User, Node, Gateway, Route, Message, NetworkEvent, Alert
from backend.app.security.auth import get_password_hash
import datetime

DB_FILE = os.getenv("SQLITE_DB_PATH", "hybrid_network.db")
DATABASE_URL = f"sqlite:///{DB_FILE}"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # Check if users exist
        if not db.query(User).filter_by(username="admin").first():
            admin_user = User(
                id="usr-admin-01",
                username="admin",
                password_hash=get_password_hash("admin123"),
                role="ADMIN",
                full_name="Network Command Admin",
                created_at=datetime.datetime.utcnow()
            )
            op_user = User(
                id="usr-op-02",
                username="operator",
                password_hash=get_password_hash("operator123"),
                role="OPERATOR",
                full_name="Field Ops Technician",
                created_at=datetime.datetime.utcnow()
            )
            db.add(admin_user)
            db.add(op_user)
        
        # Check Gateway
        if not db.query(Gateway).filter_by(id="Gateway-01").first():
            gw = Gateway(
                id="Gateway-01",
                gateway_name="Base Relay Gateway Alpha",
                ip_address="192.168.10.1",
                status="ONLINE",
                primary_link="FIBER_ETHERNET",
                secondary_link="CELLULAR_5G",
                satellite_link_sim="LEO_SAT_SIM",
                is_satellite_available=True,
                is_internet_available=True,
                queue_depth=0
            )
            db.add(gw)
        
        # Check Nodes (At least 5 field nodes + Gateway)
        default_nodes = [
            {"id": "Node-01", "name": "Sector North Scout", "lat": 37.7749, "lon": -122.4194, "bat": 94, "sig": -62, "conn": "WIFI", "status": "ONLINE"},
            {"id": "Node-02", "name": "Ridge Relay Node", "lat": 37.7795, "lon": -122.4132, "bat": 88, "sig": -68, "conn": "LORA_MESH", "status": "ONLINE"},
            {"id": "Node-03", "name": "Valley Outpost Echo", "lat": 37.7712, "lon": -122.4285, "bat": 76, "sig": -74, "conn": "DIRECT_MESH", "status": "ONLINE"},
            {"id": "Node-04", "name": "Perimeter Beacon Delta", "lat": 37.7658, "lon": -122.4101, "bat": 65, "sig": -79, "conn": "LORA_MESH", "status": "ONLINE"},
            {"id": "Node-05", "name": "Mobile Recon Unit 5", "lat": 37.7834, "lon": -122.4240, "bat": 82, "sig": -65, "conn": "WIFI", "status": "ONLINE"}
        ]
        
        for n in default_nodes:
            if not db.query(Node).filter_by(id=n["id"]).first():
                node_entity = Node(
                    id=n["id"],
                    node_name=n["name"],
                    latitude=n["lat"],
                    longitude=n["lon"],
                    battery=n["bat"],
                    signal_strength=n["sig"],
                    connection_type=n["conn"],
                    status=n["status"],
                    assigned_gateway_id="Gateway-01",
                    is_mesh_enabled=True,
                    firmware_version="v2.4.1-rc3",
                    last_seen=datetime.datetime.utcnow()
                )
                db.add(node_entity)

        db.commit()
    finally:
        db.close()
