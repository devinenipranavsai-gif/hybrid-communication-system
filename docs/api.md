# REST & WebSocket API Specification

## 1. Base URL
- Local Server: `http://localhost:3000` (or `http://localhost:8000` for standalone Python)
- WebSocket: `ws://localhost:3000/ws/network`

---

## 2. Authentication Endpoints

### `POST /api/auth/login`
Authenticates an operator or administrator.
- **Request Body:**
```json
{
  "username": "admin",
  "password": "admin123"
}
```
- **Response (200 OK):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsIn...",
  "token_type": "bearer",
  "user": {
    "username": "admin",
    "role": "ADMIN",
    "full_name": "Chief Network Operator"
  }
}
```

---

## 3. Nodes & Network Topology

### `GET /api/nodes`
Returns list of all active, degraded, or offline nodes.

### `GET /api/nodes/{id}`
Returns granular telemetry, battery state, and active calculated routing table for a specific node.

### `GET /api/network/status`
Returns overall health telemetry:
```json
{
  "health_score": 86,
  "total_nodes": 5,
  "online_nodes": 5,
  "degraded_nodes": 0,
  "offline_nodes": 0,
  "gateway_status": "ONLINE",
  "internet_status": "ONLINE",
  "satellite_status": "ONLINE",
  "messages_sent": 42,
  "pending_messages": 0,
  "average_latency_ms": 32.5,
  "active_alerts_count": 0,
  "emergency_alerts_count": 0,
  "packet_success_rate": 0.98
}
```

### `GET /api/routes`
Returns all evaluated paths and multi-factor scores from each field node to base gateway.

---

## 4. Messages & Store-and-Forward

### `POST /api/messages`
Dispatches a field message with automatic adaptive routing and AES-256 encryption.
- **Request Body:**
```json
{
  "sender_id": "Node-01",
  "receiver_id": "Command Server",
  "message": "Field observation: Perimeter secure.",
  "priority": "HIGH"
}
```
- **Response:**
```json
{
  "id": "msg-1725000000000-8421",
  "sender_id": "Node-01",
  "receiver_id": "Command Server",
  "message": "Field observation: Perimeter secure.",
  "encrypted_payload": "U2FsdGVkX1+...",
  "hmac_signature": "e3b0c44298fc1c149afbf4c8996fb924...",
  "delivery_status": "DELIVERED",
  "priority": "HIGH",
  "path_taken": "Node-01 -> Node-02 -> Gateway-01 -> Command Server",
  "hop_count": 2
}
```

### `GET /api/messages`
Retrieves message audit trail. Filterable by `?priority=EMERGENCY`.

---

## 5. Fault Simulation & Injection

### `POST /api/simulation/failure`
```json
{
  "target_type": "NODE" | "GATEWAY" | "INTERNET" | "LINK",
  "target_id": "Node-01" | "Gateway-01" | "Node-01->Gateway-01",
  "reason": "RF Interference test"
}
```

### `POST /api/simulation/restore`
```json
{
  "target_type": "NODE" | "GATEWAY" | "INTERNET" | "LINK",
  "target_id": "Node-01" | "Gateway-01" | "Node-01->Gateway-01"
}
```
Restoring a link or gateway triggers automatic flushing of all local offline message queues.

---

## 6. Live WebSocket Streaming

### `WS /ws/network`
Emits real-time state packets on every telemetry tick and network topology event:
```json
{
  "type": "NETWORK_UPDATE",
  "health": { ... },
  "nodes": [ ... ],
  "gateway": { ... },
  "links": { ... },
  "recent_messages": [ ... ],
  "active_alerts": [ ... ]
}
```
