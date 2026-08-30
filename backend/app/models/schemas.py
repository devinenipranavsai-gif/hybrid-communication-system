from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

class UserBase(BaseModel):
    username: str
    role: str = "OPERATOR"
    full_name: Optional[str] = None

class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserBase

class NodeSchema(BaseModel):
    id: str
    node_name: str
    latitude: float
    longitude: float
    altitude: float = 45.0
    battery: int
    battery_voltage: float = 4.12
    signal_strength: int
    connection_type: str
    status: str
    assigned_gateway_id: Optional[str] = None
    is_mesh_enabled: bool = True
    firmware_version: str = "v2.4.1-rc3"
    last_seen: Optional[datetime] = None

class GatewaySchema(BaseModel):
    id: str
    gateway_name: str
    ip_address: Optional[str] = "192.168.4.1"
    status: str
    primary_link: str = "FIBER_ETHERNET"
    secondary_link: str = "CELLULAR_4G_5G"
    satellite_link_sim: str = "LEO_SAT_SIM"
    is_satellite_available: bool = True
    is_internet_available: bool = True
    queue_depth: int = 0
    last_heartbeat: Optional[datetime] = None

class MessageCreate(BaseModel):
    sender_id: str
    receiver_id: str
    message: str
    priority: str = "NORMAL" # LOW, NORMAL, HIGH, EMERGENCY

class MessageSchema(BaseModel):
    id: str
    sender_id: str
    receiver_id: str
    message: str
    encrypted_payload: Optional[str] = None
    hmac_signature: Optional[str] = None
    encryption_algo: str = "AES-256-GCM"
    timestamp: datetime
    delivery_status: str
    priority: str
    path_taken: Optional[str] = None
    hop_count: int = 1
    retry_count: int = 0
    delivered_at: Optional[datetime] = None
    stored_locally_by: Optional[str] = None

class RouteSchema(BaseModel):
    id: str
    source_id: str
    destination_id: str
    path_hops: str
    score: float
    reliability: float
    signal_quality: float
    latency_score: float
    availability: float
    hop_count: int
    status: str
    updated_at: Optional[datetime] = None

class TelemetrySchema(BaseModel):
    id: Optional[int] = None
    node_id: str
    timestamp: datetime
    temperature: float
    humidity: float
    pressure: float
    battery_voltage: float
    battery_pct: int
    gps_lat: float
    gps_lon: float
    signal_rssi: int
    snr: float
    uptime_seconds: int = 0
    tx_power_dbm: int = 14

class NetworkEventSchema(BaseModel):
    id: Optional[int] = None
    event_type: str
    severity: str
    description: str
    source_node_id: Optional[str] = None
    target_node_id: Optional[str] = None
    timestamp: datetime
    metadata_json: Optional[str] = None

class AlertSchema(BaseModel):
    id: str
    title: str
    severity: str
    node_id: Optional[str] = None
    description: str
    status: str
    created_at: datetime
    resolved_at: Optional[datetime] = None

class FailureRequest(BaseModel):
    target_type: str # "NODE", "GATEWAY", "INTERNET", "LINK"
    target_id: str   # e.g., "Node-01", "Gateway-01", "Node-01:Node-02", "ALL_INTERNET"
    reason: Optional[str] = "Manual operator injection"

class RestoreRequest(BaseModel):
    target_type: str
    target_id: str

class NetworkHealthSummary(BaseModel):
    health_score: int
    total_nodes: int
    online_nodes: int
    degraded_nodes: int
    offline_nodes: int
    gateway_status: str
    internet_status: str
    satellite_status: str
    messages_sent: int
    pending_messages: int
    average_latency_ms: float
    active_alerts_count: int
    emergency_alerts_count: int
    packet_success_rate: float
