import datetime
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship

Base = declarative_base()

class User(Base):
    __tablename__ = "users"
    id = Column(String, primary_key=True)
    username = Column(String, unique=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(String, default="OPERATOR")
    full_name = Column(String)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    last_login = Column(DateTime)

class Gateway(Base):
    __tablename__ = "gateways"
    id = Column(String, primary_key=True)
    gateway_name = Column(String, nullable=False)
    ip_address = Column(String)
    status = Column(String, default="ONLINE")  # ONLINE, DEGRADED, OFFLINE
    primary_link = Column(String, default="FIBER_ETHERNET")
    secondary_link = Column(String, default="CELLULAR_4G_5G")
    satellite_link_sim = Column(String, default="LEO_SAT_SIM")
    is_satellite_available = Column(Boolean, default=True)
    is_internet_available = Column(Boolean, default=True)
    queue_depth = Column(Integer, default=0)
    last_heartbeat = Column(DateTime, default=datetime.datetime.utcnow)

class Node(Base):
    __tablename__ = "nodes"
    id = Column(String, primary_key=True)
    node_name = Column(String, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    altitude = Column(Float, default=45.0)
    battery = Column(Integer, default=100)
    battery_voltage = Column(Float, default=4.12)
    signal_strength = Column(Integer, default=-65)
    connection_type = Column(String, default="WIFI")
    status = Column(String, default="ONLINE")  # ONLINE, DEGRADED, OFFLINE
    assigned_gateway_id = Column(String, ForeignKey("gateways.id"))
    is_mesh_enabled = Column(Boolean, default=True)
    firmware_version = Column(String, default="v2.4.1-rc3")
    last_seen = Column(DateTime, default=datetime.datetime.utcnow)

class Telemetry(Base):
    __tablename__ = "telemetry"
    id = Column(Integer, primary_key=True, autoincrement=True)
    node_id = Column(String, ForeignKey("nodes.id"), nullable=False)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    temperature = Column(Float)
    humidity = Column(Float)
    pressure = Column(Float)
    battery_voltage = Column(Float)
    battery_pct = Column(Integer)
    gps_lat = Column(Float)
    gps_lon = Column(Float)
    signal_rssi = Column(Integer)
    snr = Column(Float)
    uptime_seconds = Column(Integer, default=0)
    tx_power_dbm = Column(Integer, default=14)

class Message(Base):
    __tablename__ = "messages"
    id = Column(String, primary_key=True)
    sender_id = Column(String, nullable=False)
    receiver_id = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    encrypted_payload = Column(Text)
    hmac_signature = Column(String)
    encryption_algo = Column(String, default="AES-256-GCM")
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    delivery_status = Column(String, default="QUEUED")  # QUEUED, SENDING, DELIVERED, FAILED
    priority = Column(String, default="NORMAL")  # LOW, NORMAL, HIGH, EMERGENCY
    path_taken = Column(String)
    hop_count = Column(Integer, default=1)
    retry_count = Column(Integer, default=0)
    delivered_at = Column(DateTime)
    stored_locally_by = Column(String)

class Route(Base):
    __tablename__ = "routes"
    id = Column(String, primary_key=True)
    source_id = Column(String, nullable=False)
    destination_id = Column(String, nullable=False)
    path_hops = Column(String, nullable=False)
    score = Column(Float, nullable=False)
    reliability = Column(Float, default=0.95)
    signal_quality = Column(Float, default=0.85)
    latency_score = Column(Float, default=0.90)
    availability = Column(Float, default=1.0)
    hop_count = Column(Integer, default=1)
    status = Column(String, default="ACTIVE")
    updated_at = Column(DateTime, default=datetime.datetime.utcnow)

class NetworkEvent(Base):
    __tablename__ = "network_events"
    id = Column(Integer, primary_key=True, autoincrement=True)
    event_type = Column(String, nullable=False)
    severity = Column(String, default="INFO")
    description = Column(Text, nullable=False)
    source_node_id = Column(String)
    target_node_id = Column(String)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    metadata_json = Column(Text)

class Alert(Base):
    __tablename__ = "alerts"
    id = Column(String, primary_key=True)
    title = Column(String, nullable=False)
    severity = Column(String, default="HIGH")
    node_id = Column(String, ForeignKey("nodes.id"))
    description = Column(Text, nullable=False)
    status = Column(String, default="ACTIVE")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    resolved_at = Column(DateTime)
