# Hybrid Resilient Communication System

A comprehensive prototype and simulation framework for multi-node, resilient field communication networks. Designed for university research, college capstones, disaster-response prototyping, and IoT mesh experiments using legal civilian communication technologies.

---

## 🌟 Key Features

1. **Multi-Factor Adaptive Routing**:
   - Evaluates paths across Wi-Fi (802.11), 915/868 MHz LoRa ISM mesh, Direct Mesh, Cellular 4G/5G, and Simulated LEO Satellite IoT.
   - Dynamic path score:
     $$\text{Score} = (0.35 \times \text{Reliability} + 0.25 \times \text{Signal} + 0.20 \times \text{Latency} + 0.15 \times \text{Availability} + 0.05 \times \text{Hops}) \times 100$$
2. **Resilient Store-and-Forward**:
   - Automatically buffers packets to local non-volatile queues when gateways or physical links fail.
   - Flushes and forwards queued packets automatically upon link recovery.
3. **Priority Ingestion & Emergency Channels**:
   - Supports `LOW`, `NORMAL`, `HIGH`, and `EMERGENCY` priorities with real-time alerting.
4. **Demonstration Cryptography & Integrity**:
   - AES-256-GCM AEAD payload encryption.
   - HMAC-SHA256 tamper-evident integrity signatures.
5. **Interactive Command Dashboard**:
   - Built with React, TypeScript, Tailwind CSS, Leaflet OpenStreetMap, and WebSockets.
   - Visual topology graph with live link pulse animations.
   - Interactive fault injection (drop links, sever gateway, disable internet/satellite).
   - Automated step-by-step demonstration walkthrough.
6. **Embedded ESP32 Firmware**:
   - C++ firmware with Hardware Abstraction Layer (HAL) for Wi-Fi and LoRa.
   - Sensor emulation, ADC battery sampling, GPS parsing, and AT-style serial command interface.
7. **Complete Testing & Docs**:
   - Automated Pytest test suite, SQLite relational schema, architecture diagrams, and step-by-step setup guides.

---

## 🚀 Quick Start in VS Code

### 1. Backend & CLI Simulation (Python)
```bash
python -m venv venv
# On Windows:
venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

pip install -r backend/requirements.txt

# Run CLI simulation
python simulator.py

# Run unit tests
pytest
```

### 2. Full-Stack Web Dashboard (React + Express)
```bash
npm install
npm run dev
```
Open **`http://localhost:3000`** in your browser.

**Demo Credentials**:
- `admin` / `admin123`
- `operator` / `operator123`

---

## 📁 Repository Structure
```
├── backend/                  # Python FastAPI Backend & Routing Core
│   ├── app/
│   │   ├── api/              # REST Endpoints
│   │   ├── database/         # SQLite DB Engine & Seeders
│   │   ├── models/           # SQLAlchemy & Pydantic Entities
│   │   ├── routing/          # Multi-factor Adaptive Routing Engine
│   │   ├── security/         # AES-256-GCM & HMAC Security
│   │   └── simulation/       # Network Simulation Engine
│   └── requirements.txt
├── firmware/
│   └── esp32/
│       └── main.cpp          # ESP32 C++ HAL & Store-and-Forward Firmware
├── database/
│   └── schema.sql            # SQLite DDL Schema Definition
├── docs/                     # Architecture, API & Setup Documentation
├── tests/                    # Pytest Unit & Integration Tests
├── src/                      # React TypeScript Frontend UI
├── server.ts                 # Full-Stack Node/Express API & WebSocket Server
├── simulator.py              # Python Standalone CLI Simulator
├── docker-compose.yml
└── Dockerfile
```
