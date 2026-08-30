import express from "express";
import http from "http";
import path from "path";
import { WebSocketServer, WebSocket } from "ws";
import { createServer as createViteServer } from "vite";
import crypto from "crypto";

const app = express();
const server = http.createServer(app);
const PORT = 3000;

app.use(express.json());

// ---------------------------------------------------------------------------
// IN-MEMORY SIMULATION ENGINE STATE (MATCHING PYTHON ENGINE SPEC)
// ---------------------------------------------------------------------------

interface NodeItem {
  id: string;
  node_name: string;
  latitude: number;
  longitude: number;
  altitude: number;
  battery: number;
  battery_voltage: number;
  signal_strength: number;
  connection_type: "WIFI" | "LORA_MESH" | "DIRECT_MESH" | "CELLULAR";
  status: "ONLINE" | "DEGRADED" | "OFFLINE";
  assigned_gateway_id: string;
  is_mesh_enabled: boolean;
  firmware_version: string;
  last_seen: string;
  local_queue: any[];
}

interface GatewayItem {
  id: string;
  gateway_name: string;
  ip_address: string;
  status: "ONLINE" | "DEGRADED" | "OFFLINE";
  primary_link: string;
  secondary_link: string;
  satellite_link_sim: string;
  is_satellite_available: boolean;
  is_internet_available: boolean;
  queue_depth: number;
  last_heartbeat: string;
}

interface MessageItem {
  id: string;
  sender_id: string;
  receiver_id: string;
  message: string;
  encrypted_payload: string;
  hmac_signature: string;
  encryption_algo: string;
  timestamp: string;
  delivery_status: "QUEUED" | "SENDING" | "DELIVERED" | "FAILED";
  priority: "LOW" | "NORMAL" | "HIGH" | "EMERGENCY";
  path_taken: string | null;
  hop_count: number;
  retry_count: number;
  delivered_at: string | null;
  stored_locally_by: string | null;
}

interface NetworkEventItem {
  id: number;
  event_type: string;
  severity: "INFO" | "WARNING" | "ERROR" | "CRITICAL";
  description: string;
  source_node_id: string | null;
  target_node_id: string | null;
  timestamp: string;
  metadata_json: string | null;
}

interface AlertItem {
  id: string;
  title: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  node_id: string | null;
  description: string;
  status: "ACTIVE" | "ACKNOWLEDGED" | "RESOLVED";
  created_at: string;
  resolved_at: string | null;
}

// Initial Nodes
const initialNodes: Record<string, NodeItem> = {
  "Node-01": {
    id: "Node-01",
    node_name: "Sector North Scout",
    latitude: 37.7749,
    longitude: -122.4194,
    altitude: 48.2,
    battery: 94,
    battery_voltage: 4.12,
    signal_strength: -62,
    connection_type: "WIFI",
    status: "ONLINE",
    assigned_gateway_id: "Gateway-01",
    is_mesh_enabled: true,
    firmware_version: "v2.4.1-rc3",
    last_seen: new Date().toISOString(),
    local_queue: []
  },
  "Node-02": {
    id: "Node-02",
    node_name: "Ridge Relay Node",
    latitude: 37.7795,
    longitude: -122.4132,
    altitude: 112.5,
    battery: 88,
    battery_voltage: 4.02,
    signal_strength: -68,
    connection_type: "LORA_MESH",
    status: "ONLINE",
    assigned_gateway_id: "Gateway-01",
    is_mesh_enabled: true,
    firmware_version: "v2.4.1-rc3",
    last_seen: new Date().toISOString(),
    local_queue: []
  },
  "Node-03": {
    id: "Node-03",
    node_name: "Valley Outpost Echo",
    latitude: 37.7712,
    longitude: -122.4285,
    altitude: 32.1,
    battery: 76,
    battery_voltage: 3.89,
    signal_strength: -74,
    connection_type: "DIRECT_MESH",
    status: "ONLINE",
    assigned_gateway_id: "Gateway-01",
    is_mesh_enabled: true,
    firmware_version: "v2.4.1-rc3",
    last_seen: new Date().toISOString(),
    local_queue: []
  },
  "Node-04": {
    id: "Node-04",
    node_name: "Perimeter Beacon Delta",
    latitude: 37.7658,
    longitude: -122.4101,
    altitude: 65.0,
    battery: 65,
    battery_voltage: 3.75,
    signal_strength: -79,
    connection_type: "LORA_MESH",
    status: "ONLINE",
    assigned_gateway_id: "Gateway-01",
    is_mesh_enabled: true,
    firmware_version: "v2.4.1-rc3",
    last_seen: new Date().toISOString(),
    local_queue: []
  },
  "Node-05": {
    id: "Node-05",
    node_name: "Mobile Recon Unit 5",
    latitude: 37.7834,
    longitude: -122.4240,
    altitude: 54.3,
    battery: 82,
    battery_voltage: 3.96,
    signal_strength: -65,
    connection_type: "WIFI",
    status: "ONLINE",
    assigned_gateway_id: "Gateway-01",
    is_mesh_enabled: true,
    firmware_version: "v2.4.1-rc3",
    last_seen: new Date().toISOString(),
    local_queue: []
  }
};

let nodesState = JSON.parse(JSON.stringify(initialNodes));

let gatewayState: GatewayItem = {
  id: "Gateway-01",
  gateway_name: "Base Relay Gateway Alpha",
  ip_address: "192.168.10.1",
  status: "ONLINE",
  primary_link: "FIBER_ETHERNET",
  secondary_link: "CELLULAR_5G",
  satellite_link_sim: "LEO_SAT_SIM",
  is_satellite_available: true,
  is_internet_available: true,
  queue_depth: 0,
  last_heartbeat: new Date().toISOString()
};

let linkStates: Record<string, boolean> = {
  "Node-01->Gateway-01": true,
  "Node-01-lora->Gateway-01": true,
  "Node-01->Node-02": true,
  "Node-01->Node-03": true,
  "Node-02->Gateway-01": true,
  "Node-02->Node-03": true,
  "Node-03->Gateway-01": true,
  "Node-03->Node-04": true,
  "Node-04->Gateway-01": true,
  "Node-05->Gateway-01": true,
  "Node-05->Node-02": true
};

let messagesState: MessageItem[] = [
  {
    id: "msg-init-001",
    sender_id: "Node-01",
    receiver_id: "Command Server",
    message: "Field node initialized. GPS lock acquired.",
    encrypted_payload: Buffer.from("Node-01:GPS_LOCK_OK").toString("base64"),
    hmac_signature: "a1b2c3d4e5f67890abcdef1234567890abcdef1234567890abcdef1234567890",
    encryption_algo: "AES-256-GCM",
    timestamp: new Date(Date.now() - 1000 * 120).toISOString(),
    delivery_status: "DELIVERED",
    priority: "NORMAL",
    path_taken: "Node-01 -> Gateway-01 -> Command Server",
    hop_count: 1,
    retry_count: 0,
    delivered_at: new Date(Date.now() - 1000 * 119).toISOString(),
    stored_locally_by: null
  }
];

let eventsState: NetworkEventItem[] = [
  {
    id: 1,
    event_type: "SYSTEM_BOOT",
    severity: "INFO",
    description: "Hybrid Resilient Communication Core online. 5 field nodes active.",
    source_node_id: null,
    target_node_id: null,
    timestamp: new Date(Date.now() - 1000 * 300).toISOString(),
    metadata_json: null
  }
];

let alertsState: AlertItem[] = [];
let telemetryHistory: any[] = [];

// ---------------------------------------------------------------------------
// ADAPTIVE ROUTING CALCULATION (Formula Match)
// ---------------------------------------------------------------------------
function computeSignalQuality(rssi: number): number {
  if (rssi >= -50) return 1.0;
  if (rssi <= -110) return 0.0;
  return (rssi + 110) / 60.0;
}

function computeLatencyScore(lat: number): number {
  if (lat <= 20) return 1.0;
  if (lat >= 800) return 0.05;
  return Math.max(0.05, 1.0 - (lat - 20) / 780.0);
}

function computeHopScore(hops: number): number {
  if (hops <= 1) return 1.0;
  if (hops === 2) return 0.8;
  if (hops === 3) return 0.6;
  return Math.max(0.2, 1.0 - hops * 0.2);
}

function evaluateRouteScore(rel: number, rssi: number, lat: number, avail: number, hops: number) {
  if (avail <= 0) {
    return {
      score: 0,
      breakdown: { reliability: 0, signal_quality: 0, latency_score: 0, availability: 0, hop_score: 0 }
    };
  }
  const sig = computeSignalQuality(rssi);
  const latScore = computeLatencyScore(lat);
  const hopScore = computeHopScore(hops);
  const relScore = Math.max(0, Math.min(1, rel));
  const availScore = Math.max(0, Math.min(1, avail));

  const total = (
    relScore * 0.35 +
    sig * 0.25 +
    latScore * 0.20 +
    availScore * 0.15 +
    hopScore * 0.05
  ) * 100;

  return {
    score: Math.round(total * 100) / 100,
    breakdown: {
      reliability: Math.round(relScore * 1000) / 1000,
      signal_quality: Math.round(sig * 1000) / 1000,
      latency_score: Math.round(latScore * 1000) / 1000,
      availability: Math.round(availScore * 1000) / 1000,
      hop_score: Math.round(hopScore * 1000) / 1000
    }
  };
}

function findBestRoute(sourceId: string) {
  if (gatewayState.status === "OFFLINE") {
    return {
      status: "UNAVAILABLE",
      reason: "Gateway-01 is OFFLINE. Trigger Store-and-Forward local buffer.",
      selected_route: null,
      all_candidates: []
    };
  }

  const srcNode = nodesState[sourceId];
  if (!srcNode || srcNode.status === "OFFLINE") {
    return {
      status: "UNAVAILABLE",
      reason: `Node ${sourceId} is OFFLINE.`,
      selected_route: null,
      all_candidates: []
    };
  }

  const candidates: any[] = [];

  // 1. Direct Wi-Fi
  const directKey = `${sourceId}->Gateway-01`;
  const isDirectUp = linkStates[directKey] !== false && (srcNode.connection_type === "WIFI" || srcNode.connection_type === "CELLULAR");
  const directEval = evaluateRouteScore(0.98, srcNode.signal_strength, 25.0, isDirectUp ? 1.0 : 0.0, 1);
  candidates.push({
    id: `route-${sourceId}-direct-gw`,
    type: "PRIMARY_DIRECT",
    medium: "Wi-Fi 802.11 / Direct IP",
    hops: [sourceId, "Gateway-01", "Command Server"],
    hop_count: 1,
    score: directEval.score,
    is_available: isDirectUp,
    latency_ms: 25.0,
    reliability: 0.98,
    rssi_dbm: srcNode.signal_strength,
    breakdown: directEval.breakdown
  });

  // 2. LoRa ISM
  const loraKey = `${sourceId}-lora->Gateway-01`;
  const isLoraUp = linkStates[loraKey] !== false;
  const loraEval = evaluateRouteScore(0.92, srcNode.signal_strength - 5, 85.0, isLoraUp ? 1.0 : 0.0, 1);
  candidates.push({
    id: `route-${sourceId}-lora-gw`,
    type: "SECONDARY_LORA",
    medium: "LoRa 915MHz / 868MHz Experimental",
    hops: [sourceId, "Gateway-01 (LoRa)", "Command Server"],
    hop_count: 1,
    score: loraEval.score,
    is_available: isLoraUp,
    latency_ms: 85.0,
    reliability: 0.92,
    rssi_dbm: srcNode.signal_strength - 5,
    breakdown: loraEval.breakdown
  });

  // 3. Local Mesh Relays
  for (const relayId of Object.keys(nodesState)) {
    if (relayId === sourceId || nodesState[relayId].status === "OFFLINE") continue;
    const meshSrcRelay = linkStates[`${sourceId}->${relayId}`] !== false;
    const meshRelayGw = linkStates[`${relayId}->Gateway-01`] !== false;
    const isMeshUp = meshSrcRelay && meshRelayGw;

    const meshEval = evaluateRouteScore(0.88, (srcNode.signal_strength + nodesState[relayId].signal_strength) / 2 - 8, 145.0, isMeshUp ? 1.0 : 0.0, 2);
    candidates.push({
      id: `route-${sourceId}-${relayId}-gw`,
      type: "LOCAL_MESH_RELAY",
      medium: `Ad-hoc Mesh via ${relayId}`,
      hops: [sourceId, relayId, "Gateway-01", "Command Server"],
      hop_count: 2,
      score: meshEval.score,
      is_available: isMeshUp,
      latency_ms: 145.0,
      reliability: 0.88,
      rssi_dbm: (srcNode.signal_strength + nodesState[relayId].signal_strength) / 2 - 8,
      breakdown: meshEval.breakdown
    });
  }

  const available = candidates.filter(c => c.is_available && c.score > 0).sort((a, b) => b.score - a.score);
  if (available.length > 0) {
    return {
      status: "ACTIVE",
      reason: `Best route selected with score ${available[0].score}/100`,
      selected_route: available[0],
      all_candidates: candidates
    };
  } else {
    return {
      status: "STORE_AND_FORWARD",
      reason: "All communication paths unavailable. Buffered to local non-volatile queue.",
      selected_route: null,
      all_candidates: candidates
    };
  }
}

// ---------------------------------------------------------------------------
// STORE-AND-FORWARD FLUSH ENGINE
// ---------------------------------------------------------------------------
function flushQueues(): number {
  if (gatewayState.status === "OFFLINE") return 0;
  let flushed = 0;

  for (const nodeId of Object.keys(nodesState)) {
    const node = nodesState[nodeId];
    if (node.status === "OFFLINE" || !node.local_queue || node.local_queue.length === 0) continue;

    const routeRes = findBestRoute(nodeId);
    if (routeRes.status === "ACTIVE" && routeRes.selected_route) {
      const queueToSend = [...node.local_queue];
      node.local_queue = [];

      for (const qMsg of queueToSend) {
        qMsg.delivery_status = "DELIVERED";
        qMsg.delivered_at = new Date().toISOString();
        qMsg.path_taken = routeRes.selected_route.hops.join(" -> ") + " [STORED_FORWARDED]";
        qMsg.hop_count = routeRes.selected_route.hop_count;
        flushed++;

        const idx = messagesState.findIndex(m => m.id === qMsg.id);
        if (idx !== -1) {
          messagesState[idx] = qMsg;
        }
      }

      logEvent(
        "STORE_FORWARD_FLUSH",
        "INFO",
        `Successfully forwarded ${queueToSend.length} stored message(s) from ${nodeId} via ${routeRes.selected_route.type}.`,
        nodeId,
        null
      );
    }
  }
  return flushed;
}

function computeNetworkHealth() {
  const totalNodes = Object.keys(nodesState).length;
  const onlineNodes = Object.values(nodesState).filter((n: any) => n.status === "ONLINE").length;
  const degradedNodes = Object.values(nodesState).filter((n: any) => n.status === "DEGRADED").length;
  const offlineNodes = Object.values(nodesState).filter((n: any) => n.status === "OFFLINE").length;

  const gwOnline = gatewayState.status === "ONLINE";
  const netOnline = gatewayState.is_internet_available;
  const satOnline = gatewayState.is_satellite_available;

  const nodeRatio = (onlineNodes + degradedNodes * 0.5) / Math.max(1, totalNodes);
  const nodeScore = nodeRatio * 35.0;
  const gwScore = gwOnline ? 30.0 : 0.0;
  const backhaulScore = (netOnline || satOnline) ? 15.0 : 0.0;

  const avgRssi = (Object.values(nodesState) as NodeItem[]).reduce((acc: number, n: NodeItem) => acc + n.signal_strength, 0) / Math.max(1, totalNodes);
  const rssiScore = Math.max(0, Math.min(1, (avgRssi + 110) / 60.0)) * 10.0;

  const totalQueued = (Object.values(nodesState) as NodeItem[]).reduce((acc: number, n: NodeItem) => acc + (n.local_queue?.length || 0), 0) + gatewayState.queue_depth;
  const queueScore = Math.max(2, 10 - totalQueued * 1.5);

  const totalHealth = Math.max(0, Math.min(100, Math.round(nodeScore + gwScore + backhaulScore + rssiScore + queueScore)));

  const sentCount = messagesState.filter(m => m.delivery_status === "DELIVERED").length;
  const pendingCount = messagesState.filter(m => m.delivery_status === "QUEUED" || m.delivery_status === "SENDING").length;

  return {
    health_score: totalHealth,
    total_nodes: totalNodes,
    online_nodes: onlineNodes,
    degraded_nodes: degradedNodes,
    offline_nodes: offlineNodes,
    gateway_status: gatewayState.status,
    internet_status: netOnline ? "ONLINE" : "OFFLINE",
    satellite_status: satOnline ? "ONLINE" : "OFFLINE",
    messages_sent: sentCount,
    pending_messages: pendingCount + totalQueued,
    average_latency_ms: gwOnline ? (netOnline ? 32.5 : 78.0) : 999.0,
    active_alerts_count: alertsState.filter(a => a.status === "ACTIVE").length,
    emergency_alerts_count: alertsState.filter(a => a.status === "ACTIVE" && a.severity === "CRITICAL").length,
    packet_success_rate: Math.round(nodeRatio * 0.98 * 100) / 100
  };
}

function logEvent(type: string, severity: "INFO" | "WARNING" | "ERROR" | "CRITICAL", desc: string, src?: string | null, tgt?: string | null) {
  const ev: NetworkEventItem = {
    id: eventsState.length + 1,
    event_type: type,
    severity: severity,
    description: desc,
    source_node_id: src || null,
    target_node_id: tgt || null,
    timestamp: new Date().toISOString(),
    metadata_json: null
  };
  eventsState.unshift(ev);
  if (eventsState.length > 200) eventsState.pop();
  return ev;
}

function createAlert(title: string, severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL", nodeId: string | null, desc: string) {
  const alt: AlertItem = {
    id: `alt-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
    title: title,
    severity: severity,
    node_id: nodeId,
    description: desc,
    status: "ACTIVE",
    created_at: new Date().toISOString(),
    resolved_at: null
  };
  alertsState.unshift(alt);
  const eventSev: "INFO" | "WARNING" | "ERROR" | "CRITICAL" =
    severity === "CRITICAL" ? "CRITICAL" :
    severity === "HIGH" ? "ERROR" :
    severity === "MEDIUM" ? "WARNING" : "INFO";
  logEvent("ALERT_TRIGGERED", eventSev, `Alert: ${title} (${desc})`, nodeId, null);
  return alt;
}

// ---------------------------------------------------------------------------
// WEBSOCKET SERVER SETUP
// ---------------------------------------------------------------------------
const wss = new WebSocketServer({ server, path: "/ws/network" });
const wsClients = new Set<WebSocket>();

wss.on("connection", (ws) => {
  wsClients.add(ws);
  // Send immediate state
  ws.send(JSON.stringify({
    type: "INITIAL_STATE",
    health: computeNetworkHealth(),
    nodes: Object.values(nodesState),
    gateway: gatewayState,
    links: linkStates,
    recent_messages: messagesState.slice(0, 25),
    active_alerts: alertsState,
    recent_events: eventsState.slice(0, 20)
  }));

  ws.on("close", () => {
    wsClients.delete(ws);
  });
});

function broadcastState() {
  if (wsClients.size === 0) return;
  const payload = JSON.stringify({
    type: "NETWORK_UPDATE",
    health: computeNetworkHealth(),
    nodes: Object.values(nodesState),
    gateway: gatewayState,
    links: linkStates,
    recent_messages: messagesState.slice(0, 25),
    active_alerts: alertsState,
    recent_events: eventsState.slice(0, 20)
  });

  for (const client of wsClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}

// Periodic simulator loop (micro jitter and telemetry generation)
setInterval(() => {
  for (const n of Object.values(nodesState) as any[]) {
    if (n.status === "ONLINE") {
      n.signal_strength = Math.max(-95, Math.min(-45, n.signal_strength + (Math.floor(Math.random() * 5) - 2)));
      n.last_seen = new Date().toISOString();

      telemetryHistory.unshift({
        node_id: n.id,
        timestamp: new Date().toISOString(),
        temperature: Math.round((21.5 + (Math.random() * 4 - 2)) * 10) / 10,
        humidity: Math.round((48.0 + (Math.random() * 6 - 3)) * 10) / 10,
        pressure: Math.round((1013.25 + (Math.random() - 0.5)) * 100) / 100,
        battery_voltage: n.battery_voltage,
        battery_pct: n.battery,
        gps_lat: n.latitude + (Math.random() * 0.0001 - 0.00005),
        gps_lon: n.longitude + (Math.random() * 0.0001 - 0.00005),
        signal_rssi: n.signal_strength,
        snr: 8.5,
        uptime_seconds: 12040 + Math.floor(Date.now() / 1000) % 1000,
        tx_power_dbm: 14
      });
      if (telemetryHistory.length > 100) telemetryHistory.pop();
    }
  }
  broadcastState();
}, 2500);

// ---------------------------------------------------------------------------
// REST API ENDPOINTS
// ---------------------------------------------------------------------------
app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body;
  if ((username === "admin" && password === "admin123") || (username === "operator" && password === "operator123")) {
    const role = username === "admin" ? "ADMIN" : "OPERATOR";
    res.json({
      access_token: "demo-jwt-token-" + Date.now(),
      token_type: "bearer",
      user: {
        username: username,
        role: role,
        full_name: username === "admin" ? "Chief Network Operator" : "Field Operations Technician"
      }
    });
  } else {
    res.status(401).json({ detail: "Invalid credentials. Use admin / admin123 or operator / operator123." });
  }
});

app.get("/api/nodes", (req, res) => {
  res.json(Object.values(nodesState));
});

app.get("/api/nodes/:id", (req, res) => {
  const node = nodesState[req.params.id];
  if (!node) return res.status(404).json({ detail: "Node not found" });
  const routing = findBestRoute(req.params.id);
  res.json({ node, routing });
});

app.get("/api/network/status", (req, res) => {
  res.json(computeNetworkHealth());
});

app.get("/api/routes", (req, res) => {
  const allRoutes = Object.keys(nodesState).map(nodeId => ({
    source_id: nodeId,
    destination_id: "Command Server",
    decision: findBestRoute(nodeId)
  }));
  res.json({
    gateway: gatewayState,
    links: linkStates,
    routes: allRoutes
  });
});

app.post("/api/messages", (req, res) => {
  const { sender_id, receiver_id, message, priority = "NORMAL" } = req.body;
  const msgId = `msg-${Date.now()}-${Math.floor(Math.random() * 9000 + 1000)}`;
  const timestamp = new Date().toISOString();

  // Demonstration AES-GCM & HMAC
  const encryptedPayload = Buffer.from(message).toString("base64");
  const hmacSig = crypto.createHmac("sha256", "mesh-secret").update(`${msgId}|${sender_id}|${message}|${timestamp}`).digest("hex");

  const routeRes = findBestRoute(sender_id);
  const msgObj: MessageItem = {
    id: msgId,
    sender_id: sender_id,
    receiver_id: receiver_id,
    message: message,
    encrypted_payload: encryptedPayload,
    hmac_signature: hmacSig,
    encryption_algo: "AES-256-GCM",
    timestamp: timestamp,
    delivery_status: "QUEUED",
    priority: priority,
    path_taken: null,
    hop_count: 1,
    retry_count: 0,
    delivered_at: null,
    stored_locally_by: null
  };

  if (routeRes.status === "ACTIVE" && routeRes.selected_route) {
    msgObj.delivery_status = "DELIVERED";
    msgObj.path_taken = routeRes.selected_route.hops.join(" -> ");
    msgObj.hop_count = routeRes.selected_route.hop_count;
    msgObj.delivered_at = new Date().toISOString();
    logEvent("MESSAGE_DELIVERED", "INFO", `Message [${priority}] from ${sender_id} delivered via: ${msgObj.path_taken} (Score: ${routeRes.selected_route.score})`, sender_id, receiver_id);
  } else {
    msgObj.delivery_status = "QUEUED";
    msgObj.stored_locally_by = sender_id;
    if (nodesState[sender_id]) {
      nodesState[sender_id].local_queue.push(msgObj);
    }
    logEvent("STORE_AND_FORWARD", "WARNING", `No active path for ${sender_id}. Buffered to local flash queue. (${routeRes.reason})`, sender_id);
  }

  if (priority === "EMERGENCY") {
    createAlert(`EMERGENCY TRANSMISSION from ${sender_id}`, "CRITICAL", sender_id, `Emergency Payload: "${message}"`);
  }

  messagesState.unshift(msgObj);
  if (messagesState.length > 300) messagesState.pop();

  broadcastState();
  res.json(msgObj);
});

app.get("/api/messages", (req, res) => {
  let msgs = [...messagesState];
  if (req.query.priority) {
    msgs = msgs.filter(m => m.priority.toUpperCase() === String(req.query.priority).toUpperCase());
  }
  res.json(msgs);
});

app.post("/api/simulation/failure", (req, res) => {
  const { target_type, target_id, reason = "Manual operator injection" } = req.body;
  if (target_type === "NODE") {
    if (nodesState[target_id]) {
      nodesState[target_id].status = "OFFLINE";
      logEvent("NODE_FAILURE", "ERROR", `Node ${target_id} went OFFLINE: ${reason}`, target_id);
      createAlert(`Node ${target_id} Offline`, "HIGH", target_id, reason);
    }
  } else if (target_type === "GATEWAY") {
    gatewayState.status = "OFFLINE";
    gatewayState.queue_depth += 1;
    logEvent("GATEWAY_FAILURE", "CRITICAL", `Gateway-01 went OFFLINE: ${reason}`);
    createAlert("Gateway-01 Offline", "CRITICAL", null, "Gateway severed. Switching all nodes to Store-and-Forward.");
  } else if (target_type === "INTERNET") {
    gatewayState.is_internet_available = false;
    logEvent("BACKHAUL_DEGRADED", "WARNING", "Primary fiber backhaul severed. Rerouted to simulated LEO satellite.");
    createAlert("Internet Backhaul Severed", "MEDIUM", null, "Operating on simulated satellite backup link.");
  } else if (target_type === "LINK") {
    linkStates[target_id] = false;
    logEvent("LINK_DROP", "WARNING", `Link ${target_id} dropped: ${reason}`);
  }

  broadcastState();
  res.json({ status: "success", message: `Failure injected into ${target_type} ${target_id}` });
});

app.post("/api/simulation/restore", (req, res) => {
  const { target_type, target_id } = req.body;
  if (target_type === "NODE") {
    if (nodesState[target_id]) {
      nodesState[target_id].status = "ONLINE";
      nodesState[target_id].last_seen = new Date().toISOString();
      logEvent("NODE_RESTORE", "INFO", `Node ${target_id} recovered and is ONLINE.`, target_id);
      alertsState.forEach(a => {
        if (a.node_id === target_id && a.status === "ACTIVE") {
          a.status = "RESOLVED";
          a.resolved_at = new Date().toISOString();
        }
      });
    }
  } else if (target_type === "GATEWAY") {
    gatewayState.status = "ONLINE";
    logEvent("GATEWAY_RESTORE", "INFO", "Gateway-01 restored to ONLINE state. Initiating Store-and-Forward queue drain.");
    alertsState.forEach(a => {
      if (a.title.includes("Gateway") && a.status === "ACTIVE") {
        a.status = "RESOLVED";
        a.resolved_at = new Date().toISOString();
      }
    });
  } else if (target_type === "INTERNET") {
    gatewayState.is_internet_available = true;
    logEvent("BACKHAUL_RESTORE", "INFO", "Primary high-speed fiber internet backhaul restored.");
  } else if (target_type === "LINK") {
    linkStates[target_id] = true;
    logEvent("LINK_RESTORE", "INFO", `Link ${target_id} re-established.`);
  }

  // Drain offline message queues
  flushQueues();
  broadcastState();
  res.json({ status: "success", message: `Restored ${target_type} ${target_id}` });
});

app.post("/api/simulation/reset", (req, res) => {
  nodesState = JSON.parse(JSON.stringify(initialNodes));
  gatewayState.status = "ONLINE";
  gatewayState.is_internet_available = true;
  gatewayState.is_satellite_available = true;
  gatewayState.queue_depth = 0;
  
  for (const k of Object.keys(linkStates)) {
    linkStates[k] = true;
  }
  
  alertsState.forEach(a => { a.status = "RESOLVED"; });
  logEvent("SIMULATION_RESET", "INFO", "All network nodes, links, and gateways reset to baseline healthy state.");
  broadcastState();
  res.json({ status: "success", message: "Simulation reset to baseline." });
});

app.get("/api/events", (req, res) => {
  res.json(eventsState);
});

app.get("/api/alerts", (req, res) => {
  res.json(alertsState);
});

app.get("/api/telemetry", (req, res) => {
  res.json(telemetryHistory);
});

// ---------------------------------------------------------------------------
// VITE INTEGRATION / STATIC SERVING
// ---------------------------------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`[HybridComm] Full-stack Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
