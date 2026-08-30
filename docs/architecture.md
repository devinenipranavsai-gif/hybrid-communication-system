# Hybrid Resilient Communication System - System Architecture

## 1. Executive Summary
The **Hybrid Resilient Communication System** is a civilian, multi-node communication network simulator and prototype designed to maintain high availability in degraded, bandwidth-constrained, and disaster-affected environments.

The architecture combines heterogeneous communication physical media (Wi-Fi, 915/868 MHz LoRa ISM mesh, Direct Mesh, Cellular 4G/5G, and Simulated LEO Satellite IoT backhaul) with an intelligent, multi-factor adaptive routing engine and local non-volatile Store-and-Forward queue buffers.

---

## 2. Conceptual System Topology

```
+-------------------------------------------------------------+
|                     FIELD NODES (ESP32 / Linux)             |
|                                                             |
|  [ Node-01: Scout ]   [ Node-02: Ridge ]   [ Node-03: Outpost ]
|         |                     |                     |
+---------+---------------------+---------------------+-------+
          |                     |                     |
          | (Wi-Fi / 802.11)    | (LoRa ISM 915MHz)   | (Direct Mesh)
          v                     v                     v
+-------------------------------------------------------------+
|                ADAPTIVE ROUTING & MESH LAYER                |
|  - Dynamically calculates best route score (0-100)          |
|  - Automatic rerouting around severed nodes & links         |
|  - Local non-volatile Store-and-Forward ring buffers        |
+-------------------------------------------------------------+
                                |
                                v
+-------------------------------------------------------------+
|                     GATEWAY NODE (Gateway-01)               |
|  - Base station aggregator                                  |
|  - Queue drain engine                                       |
|  - Dual backhaul: Fiber Ethernet + LEO Satellite Simulation |
+-------------------------------------------------------------+
                                |
                                v
+-------------------------------------------------------------+
|                COMMAND DASHBOARD & API SERVER               |
|  - Real-time WebSockets & Telemetry ingestion               |
|  - AES-256-GCM AEAD decryption & HMAC-SHA256 verification  |
|  - Leaflet OpenStreetMap live tactical GPS visualization    |
|  - Fault injection & automated recovery scenario runner     |
+-------------------------------------------------------------+
```

---

## 3. Adaptive Routing Algorithm Formula

Each available communication path is evaluated dynamically using a multi-factor score:

$$\text{Route Score} = (\text{Reliability} \times 0.35 + \text{Signal Quality} \times 0.25 + \text{Latency Score} \times 0.20 + \text{Availability} \times 0.15 + \text{Hop Score} \times 0.05) \times 100$$

### Component Normalization:
1. **Reliability ($R \in [0.0, 1.0]$)**: Moving average of successful packet ACKs.
2. **Signal Quality ($S \in [0.0, 1.0]$)**: Normalized RSSI: $S = \min(1.0, \max(0.0, \frac{\text{RSSI} + 110}{60}))$.
3. **Latency Score ($L \in [0.05, 1.0]$)**: Normalized ping response time.
4. **Availability ($A \in \{0.0, 1.0\}$)**: Binary physical carrier / link detection.
5. **Hop Score ($H \in [0.2, 1.0]$)**: Penalty function per intermediate mesh hop ($1 \text{ hop} = 1.0, 2 \text{ hops} = 0.8, \dots$).

---

## 4. Resilient Store-and-Forward Mechanism

```
[Packet Created]
       |
       v
[Is Primary Link UP?] ---> YES ---> [Transmit to Gateway] ---> [Delivered]
       | NO
       v
[Is Mesh/LoRa Path UP?] -> YES ---> [Reroute via Mesh Node] -> [Delivered]
       | NO
       v
[Status: QUEUED] ---> [Persist to SQLite / ESP32 Flash Buffer]
       |
       | (Periodic background heartbeat / link discovery)
       v
[Link / Gateway Restored?]
       | YES
       v
[QUEUED -> SENDING -> DELIVERED] ---> [Broadcast ACK to Dashboard]
```

---

## 5. Security & Cryptographic Model (Civic Prototype)

1. **Authentication**: Role-based access control (Admin, Operator) using salted PBKDF2-HMAC-SHA256 password hashes and signed JWT access tokens.
2. **Payload Protection**: Simulated end-to-end payload encryption using AES-256-GCM authenticated encryption.
3. **Tamper Detection**: HMAC-SHA256 message signatures calculated over message ID, sender ID, timestamp, and payload.
4. **Hardware Abstraction Layer**: Clear boundaries preventing direct radio misuse, adhering strictly to civilian ISM frequency allocations (915 MHz US / 868 MHz EU).
