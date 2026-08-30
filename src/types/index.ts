export type ConnectionType = "WIFI" | "LORA_MESH" | "DIRECT_MESH" | "CELLULAR";
export type NodeStatus = "ONLINE" | "DEGRADED" | "OFFLINE";
export type MessagePriority = "LOW" | "NORMAL" | "HIGH" | "EMERGENCY";
export type DeliveryStatus = "QUEUED" | "SENDING" | "DELIVERED" | "FAILED";
export type SeverityLevel = "INFO" | "WARNING" | "ERROR" | "CRITICAL";

export interface NodeItem {
  id: string;
  node_name: string;
  latitude: number;
  longitude: number;
  altitude: number;
  battery: number;
  battery_voltage: number;
  signal_strength: number;
  connection_type: ConnectionType;
  status: NodeStatus;
  assigned_gateway_id: string;
  is_mesh_enabled: boolean;
  firmware_version: string;
  last_seen: string;
  local_queue?: any[];
}

export interface GatewayItem {
  id: string;
  gateway_name: string;
  ip_address: string;
  status: NodeStatus;
  primary_link: string;
  secondary_link: string;
  satellite_link_sim: string;
  is_satellite_available: boolean;
  is_internet_available: boolean;
  queue_depth: number;
  last_heartbeat: string;
}

export interface RouteScoreBreakdown {
  reliability: number;
  signal_quality: number;
  latency_score: number;
  availability: number;
  hop_score: number;
}

export interface RouteCandidate {
  id: string;
  type: "PRIMARY_DIRECT" | "SECONDARY_LORA" | "LOCAL_MESH_RELAY";
  medium: string;
  hops: string[];
  hop_count: number;
  score: number;
  is_available: boolean;
  latency_ms: number;
  reliability: number;
  rssi_dbm: number;
  breakdown: RouteScoreBreakdown;
}

export interface RoutingDecision {
  status: "ACTIVE" | "UNAVAILABLE" | "STORE_AND_FORWARD";
  reason: string;
  selected_route: RouteCandidate | null;
  all_candidates: RouteCandidate[];
}

export interface MessageItem {
  id: string;
  sender_id: string;
  receiver_id: string;
  message: string;
  encrypted_payload: string;
  hmac_signature: string;
  encryption_algo: string;
  timestamp: string;
  delivery_status: DeliveryStatus;
  priority: MessagePriority;
  path_taken: string | null;
  hop_count: number;
  retry_count: number;
  delivered_at: string | null;
  stored_locally_by: string | null;
}

export interface NetworkHealthSummary {
  health_score: number;
  total_nodes: number;
  online_nodes: number;
  degraded_nodes: number;
  offline_nodes: number;
  gateway_status: string;
  internet_status: string;
  satellite_status: string;
  messages_sent: number;
  pending_messages: number;
  average_latency_ms: number;
  active_alerts_count: number;
  emergency_alerts_count: number;
  packet_success_rate: number;
}

export interface NetworkEventItem {
  id: number;
  event_type: string;
  severity: SeverityLevel;
  description: string;
  source_node_id: string | null;
  target_node_id: string | null;
  timestamp: string;
  metadata_json: string | null;
}

export interface AlertItem {
  id: string;
  title: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  node_id: string | null;
  description: string;
  status: "ACTIVE" | "ACKNOWLEDGED" | "RESOLVED";
  created_at: string;
  resolved_at: string | null;
}

export interface TelemetryRecord {
  node_id: string;
  timestamp: string;
  temperature: number;
  humidity: number;
  pressure: number;
  battery_voltage: number;
  battery_pct: number;
  gps_lat: number;
  gps_lon: number;
  signal_rssi: number;
  snr: number;
  uptime_seconds: number;
  tx_power_dbm: number;
}

export interface AuthUser {
  username: string;
  role: "ADMIN" | "OPERATOR" | "FIELD_ENGINEER" | "OBSERVER";
  full_name: string;
}
