-- ==============================================================================
-- HYBRID RESILIENT COMMUNICATION SYSTEM - SQLITE DATABASE SCHEMA
-- Proof-of-Concept Civilian & Experimental Field Network Storage
-- ==============================================================================

PRAGMA foreign_keys = ON;

-- 1. USERS (Authentication & Role-Based Access Control)
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'OPERATOR', -- 'ADMIN', 'OPERATOR', 'FIELD_ENGINEER', 'OBSERVER'
    full_name TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_login DATETIME
);

-- 2. GATEWAYS (Intermediary and Base Stations)
CREATE TABLE IF NOT EXISTS gateways (
    id TEXT PRIMARY KEY,
    gateway_name TEXT NOT NULL,
    ip_address TEXT,
    status TEXT NOT NULL DEFAULT 'ONLINE', -- 'ONLINE', 'DEGRADED', 'OFFLINE'
    primary_link TEXT NOT NULL DEFAULT 'FIBER_ETHERNET',
    secondary_link TEXT NOT NULL DEFAULT 'CELLULAR_4G_5G',
    satellite_link_sim TEXT NOT NULL DEFAULT 'LEO_SAT_SIM',
    is_satellite_available BOOLEAN DEFAULT 1,
    is_internet_available BOOLEAN DEFAULT 1,
    queue_depth INTEGER DEFAULT 0,
    last_heartbeat DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. NODES (Field Nodes & Mesh Relays)
CREATE TABLE IF NOT EXISTS nodes (
    id TEXT PRIMARY KEY,
    node_name TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    altitude REAL DEFAULT 45.0,
    battery INTEGER NOT NULL DEFAULT 100, -- 0-100%
    battery_voltage REAL DEFAULT 4.12,    -- 3.0V - 4.2V
    signal_strength INTEGER NOT NULL DEFAULT -65, -- dBm
    connection_type TEXT NOT NULL DEFAULT 'WIFI', -- 'WIFI', 'LORA_MESH', 'CELLULAR', 'SATELLITE_SIM', 'DIRECT_MESH'
    status TEXT NOT NULL DEFAULT 'ONLINE', -- 'ONLINE', 'DEGRADED', 'OFFLINE'
    assigned_gateway_id TEXT REFERENCES gateways(id),
    is_mesh_enabled BOOLEAN DEFAULT 1,
    firmware_version TEXT DEFAULT 'v2.4.1-rc3',
    last_seen DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 4. TELEMETRY (Periodic Sensor & Diagnostic Reports)
CREATE TABLE IF NOT EXISTS telemetry (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    node_id TEXT NOT NULL REFERENCES nodes(id),
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    temperature REAL,     -- Celsius
    humidity REAL,        -- %
    pressure REAL,        -- hPa
    battery_voltage REAL, -- Volts
    battery_pct INTEGER,  -- %
    gps_lat REAL,
    gps_lon REAL,
    signal_rssi INTEGER,  -- dBm
    snr REAL,             -- Signal-to-Noise Ratio (dB)
    uptime_seconds INTEGER DEFAULT 0,
    tx_power_dbm INTEGER DEFAULT 14
);

-- 5. MESSAGES (Store-and-Forward Messages with Priority & Encryption)
CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    sender_id TEXT NOT NULL,
    receiver_id TEXT NOT NULL,
    message TEXT NOT NULL,
    encrypted_payload TEXT,
    hmac_signature TEXT,
    encryption_algo TEXT DEFAULT 'AES-256-GCM',
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    delivery_status TEXT NOT NULL DEFAULT 'QUEUED', -- 'QUEUED', 'SENDING', 'DELIVERED', 'FAILED'
    priority TEXT NOT NULL DEFAULT 'NORMAL',       -- 'LOW', 'NORMAL', 'HIGH', 'EMERGENCY'
    path_taken TEXT,                               -- e.g. "Node-01 -> Node-02 -> Gateway-01 -> Server"
    hop_count INTEGER DEFAULT 1,
    retry_count INTEGER DEFAULT 0,
    delivered_at DATETIME,
    stored_locally_by TEXT
);

-- 6. ROUTES (Dynamic Route Scoring & Topology Table)
CREATE TABLE IF NOT EXISTS routes (
    id TEXT PRIMARY KEY,
    source_id TEXT NOT NULL,
    destination_id TEXT NOT NULL,
    path_hops TEXT NOT NULL, -- JSON array or arrow delimited string
    score REAL NOT NULL,     -- 0.00 to 100.00
    reliability REAL NOT NULL DEFAULT 0.95,
    signal_quality REAL NOT NULL DEFAULT 0.85,
    latency_score REAL NOT NULL DEFAULT 0.90,
    availability REAL NOT NULL DEFAULT 1.0,
    hop_count INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'ACTIVE', -- 'ACTIVE', 'BACKUP', 'UNAVAILABLE'
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 7. NETWORK_EVENTS (Audit Logs & Diagnostic History)
CREATE TABLE IF NOT EXISTS network_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_type TEXT NOT NULL, -- 'ROUTE_SWITCH', 'NODE_FAILURE', 'GATEWAY_RESTORE', 'STORE_AND_FORWARD', 'EMERGENCY_ALERT'
    severity TEXT NOT NULL DEFAULT 'INFO', -- 'INFO', 'WARNING', 'ERROR', 'CRITICAL'
    description TEXT NOT NULL,
    source_node_id TEXT,
    target_node_id TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    metadata_json TEXT
);

-- 8. ALERTS (Incident Response & Action Items)
CREATE TABLE IF NOT EXISTS alerts (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'HIGH', -- 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'
    node_id TEXT REFERENCES nodes(id),
    description TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'ACTIVE', -- 'ACTIVE', 'ACKNOWLEDGED', 'RESOLVED'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    resolved_at DATETIME
);

-- Indices for rapid querying
CREATE INDEX IF NOT EXISTS idx_telemetry_node_time ON telemetry(node_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_messages_status_priority ON messages(delivery_status, priority, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_events_time ON network_events(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_status ON alerts(status, created_at DESC);
