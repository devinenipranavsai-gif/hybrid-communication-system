import random
import time
import datetime
from typing import Dict, List, Any, Optional
from backend.app.routing.adaptive_router import AdaptiveRouter
from backend.app.security.auth import (
    encrypt_message_payload,
    generate_hmac_signature
)

class NetworkSimulatorEngine:
    """
    Stateful simulation engine for multi-node resilient communication network.
    Maintains active node states, link graphs, store-and-forward buffers, and telemetry generators.
    """

    def __init__(self):
        self.router = AdaptiveRouter()
        self.gateway = {
            "id": "Gateway-01",
            "name": "Base Relay Gateway Alpha",
            "ip": "192.168.10.1",
            "status": "ONLINE",
            "primary_link": "FIBER_ETHERNET",
            "secondary_link": "CELLULAR_5G",
            "satellite_link_sim": "LEO_SAT_SIM",
            "is_satellite_available": True,
            "is_internet_available": True,
            "queue_depth": 0
        }

        self.nodes: Dict[str, Dict[str, Any]] = {
            "Node-01": {
                "id": "Node-01",
                "node_name": "Sector North Scout",
                "latitude": 37.7749,
                "longitude": -122.4194,
                "altitude": 48.2,
                "battery": 94,
                "battery_voltage": 4.12,
                "signal_strength": -62,
                "connection_type": "WIFI",
                "status": "ONLINE",
                "assigned_gateway_id": "Gateway-01",
                "is_mesh_enabled": True,
                "firmware_version": "v2.4.1-rc3",
                "last_seen": datetime.datetime.utcnow().isoformat(),
                "local_queue": [] # Store-and-forward offline buffer
            },
            "Node-02": {
                "id": "Node-02",
                "node_name": "Ridge Relay Node",
                "latitude": 37.7795,
                "longitude": -122.4132,
                "altitude": 112.5,
                "battery": 88,
                "battery_voltage": 4.02,
                "signal_strength": -68,
                "connection_type": "LORA_MESH",
                "status": "ONLINE",
                "assigned_gateway_id": "Gateway-01",
                "is_mesh_enabled": True,
                "firmware_version": "v2.4.1-rc3",
                "last_seen": datetime.datetime.utcnow().isoformat(),
                "local_queue": []
            },
            "Node-03": {
                "id": "Node-03",
                "node_name": "Valley Outpost Echo",
                "latitude": 37.7712,
                "longitude": -122.4285,
                "altitude": 32.1,
                "battery": 76,
                "battery_voltage": 3.89,
                "signal_strength": -74,
                "connection_type": "DIRECT_MESH",
                "status": "ONLINE",
                "assigned_gateway_id": "Gateway-01",
                "is_mesh_enabled": True,
                "firmware_version": "v2.4.1-rc3",
                "last_seen": datetime.datetime.utcnow().isoformat(),
                "local_queue": []
            },
            "Node-04": {
                "id": "Node-04",
                "node_name": "Perimeter Beacon Delta",
                "latitude": 37.7658,
                "longitude": -122.4101,
                "altitude": 65.0,
                "battery": 65,
                "battery_voltage": 3.75,
                "signal_strength": -79,
                "connection_type": "LORA_MESH",
                "status": "ONLINE",
                "assigned_gateway_id": "Gateway-01",
                "is_mesh_enabled": True,
                "firmware_version": "v2.4.1-rc3",
                "last_seen": datetime.datetime.utcnow().isoformat(),
                "local_queue": []
            },
            "Node-05": {
                "id": "Node-05",
                "node_name": "Mobile Recon Unit 5",
                "latitude": 37.7834,
                "longitude": -122.4240,
                "altitude": 54.3,
                "battery": 82,
                "battery_voltage": 3.96,
                "signal_strength": -65,
                "connection_type": "WIFI",
                "status": "ONLINE",
                "assigned_gateway_id": "Gateway-01",
                "is_mesh_enabled": True,
                "firmware_version": "v2.4.1-rc3",
                "last_seen": datetime.datetime.utcnow().isoformat(),
                "local_queue": []
            }
        }

        # Simulated link state table (Source -> Target => True if up, False if down)
        self.link_states: Dict[str, bool] = {
            "Node-01->Gateway-01": True,
            "Node-01-lora->Gateway-01": True,
            "Node-01->Node-02": True,
            "Node-01->Node-03": True,
            "Node-02->Gateway-01": True,
            "Node-02->Node-03": True,
            "Node-03->Gateway-01": True,
            "Node-03->Node-04": True,
            "Node-04->Gateway-01": True,
            "Node-05->Gateway-01": True,
            "Node-05->Node-02": True
        }

        self.messages: List[Dict[str, Any]] = []
        self.events: List[Dict[str, Any]] = []
        self.alerts: List[Dict[str, Any]] = []
        self.telemetry_history: List[Dict[str, Any]] = []

        # Initial event
        self.log_event("SYSTEM_BOOT", "INFO", "Hybrid Resilient Communication Simulation Engine initialized with 5 nodes and Gateway-01.")

    def log_event(self, event_type: str, severity: str, description: str, src_node: Optional[str] = None, tgt_node: Optional[str] = None, metadata: Optional[Dict[str, Any]] = None):
        event = {
            "id": len(self.events) + 1,
            "event_type": event_type,
            "severity": severity,
            "description": description,
            "source_node_id": src_node,
            "target_node_id": tgt_node,
            "timestamp": datetime.datetime.utcnow().isoformat(),
            "metadata_json": str(metadata) if metadata else None
        }
        self.events.insert(0, event)
        if len(self.events) > 200:
            self.events.pop()
        return event

    def create_alert(self, title: str, severity: str, node_id: Optional[str], description: str):
        alert_id = f"alt-{int(time.time()*1000)}-{random.randint(100, 999)}"
        alert = {
            "id": alert_id,
            "title": title,
            "severity": severity,
            "node_id": node_id,
            "description": description,
            "status": "ACTIVE",
            "created_at": datetime.datetime.utcnow().isoformat(),
            "resolved_at": None
        }
        self.alerts.insert(0, alert)
        self.log_event("ALERT_TRIGGERED", severity, f"Alert created: {title} ({description})", src_node=node_id)
        return alert

    def compute_network_health(self) -> Dict[str, Any]:
        total_nodes = len(self.nodes)
        online_nodes = sum(1 for n in self.nodes.values() if n["status"] == "ONLINE")
        degraded_nodes = sum(1 for n in self.nodes.values() if n["status"] == "DEGRADED")
        offline_nodes = sum(1 for n in self.nodes.values() if n["status"] == "OFFLINE")

        gw_online = self.gateway["status"] == "ONLINE"
        net_online = self.gateway["is_internet_available"]
        sat_online = self.gateway["is_satellite_available"]

        # Calculate factor weights:
        # Available nodes ratio: 35%
        node_ratio = (online_nodes + (degraded_nodes * 0.5)) / max(1, total_nodes)
        node_score = node_ratio * 35.0

        # Gateway availability: 30%
        gw_score = 30.0 if gw_online else 0.0

        # Backhaul availability (Internet/Satellite): 15%
        backhaul_score = 15.0 if (net_online or sat_online) else 0.0

        # Average Signal Strength: 10%
        avg_rssi = sum(n["signal_strength"] for n in self.nodes.values()) / max(1, total_nodes)
        rssi_score = max(0.0, min(1.0, (avg_rssi + 110) / 60.0)) * 10.0

        # Packet Delivery / Queue Health: 10%
        total_queued = sum(len(n["local_queue"]) for n in self.nodes.values()) + self.gateway["queue_depth"]
        queue_score = max(2.0, 10.0 - (total_queued * 1.5))

        total_health = int(round(node_score + gw_score + backhaul_score + rssi_score + queue_score))
        total_health = max(0, min(100, total_health))

        # Latency calculation
        avg_lat = 32.5 if gw_online else 999.0
        if not net_online and sat_online:
            avg_lat += 45.0 # Satellite latency penalty

        # Count sent vs pending
        sent_count = sum(1 for m in self.messages if m["delivery_status"] == "DELIVERED")
        pending_count = sum(1 for m in self.messages if m["delivery_status"] in ["QUEUED", "SENDING"])

        emergency_count = sum(1 for a in self.alerts if a["status"] == "ACTIVE" and a["severity"] in ["HIGH", "CRITICAL"])

        return {
            "health_score": total_health,
            "total_nodes": total_nodes,
            "online_nodes": online_nodes,
            "degraded_nodes": degraded_nodes,
            "offline_nodes": offline_nodes,
            "gateway_status": self.gateway["status"],
            "internet_status": "ONLINE" if net_online else "OFFLINE",
            "satellite_status": "ONLINE" if sat_online else "OFFLINE",
            "messages_sent": sent_count,
            "pending_messages": pending_count + total_queued,
            "average_latency_ms": round(avg_lat, 1),
            "active_alerts_count": len([a for a in self.alerts if a["status"] == "ACTIVE"]),
            "emergency_alerts_count": emergency_count,
            "packet_success_rate": round(node_ratio * 0.98, 2)
        }

    def send_message(self, sender_id: str, receiver_id: str, text: str, priority: str = "NORMAL") -> Dict[str, Any]:
        msg_id = f"msg-{int(time.time()*1000)}-{random.randint(1000, 9999)}"
        timestamp_str = datetime.datetime.utcnow().isoformat()

        # Encrypt and Sign message for demonstration security
        encrypted_payload = encrypt_message_payload(text)
        hmac_sig = generate_hmac_signature(msg_id, sender_id, text, timestamp_str)

        # Route evaluation
        gw_online = self.gateway["status"] == "ONLINE"
        route_decision = self.router.find_best_route(
            source_id=sender_id,
            destination_id=receiver_id,
            network_nodes=self.nodes,
            link_states=self.link_states,
            gateway_online=gw_online,
            internet_online=self.gateway["is_internet_available"]
        )

        msg_obj = {
            "id": msg_id,
            "sender_id": sender_id,
            "receiver_id": receiver_id,
            "message": text,
            "encrypted_payload": encrypted_payload,
            "hmac_signature": hmac_sig,
            "encryption_algo": "AES-256-GCM",
            "timestamp": timestamp_str,
            "priority": priority,
            "delivery_status": "QUEUED",
            "path_taken": None,
            "hop_count": 1,
            "retry_count": 0,
            "delivered_at": None,
            "stored_locally_by": None
        }

        if route_decision["status"] == "ACTIVE" and route_decision["selected_route"]:
            best_route = route_decision["selected_route"]
            msg_obj["path_taken"] = " -> ".join(best_route["hops"])
            msg_obj["hop_count"] = best_route["hop_count"]
            msg_obj["delivery_status"] = "DELIVERED"
            msg_obj["delivered_at"] = datetime.datetime.utcnow().isoformat()
            
            self.log_event(
                "MESSAGE_DELIVERED",
                "INFO",
                f"Message [{priority}] from {sender_id} delivered via route: {msg_obj['path_taken']} (Score: {best_route['score']})",
                src_node=sender_id,
                tgt_node=receiver_id
            )
        else:
            # Store-and-Forward queue locally
            msg_obj["delivery_status"] = "QUEUED"
            msg_obj["stored_locally_by"] = sender_id
            if sender_id in self.nodes:
                self.nodes[sender_id]["local_queue"].append(msg_obj)
            
            self.log_event(
                "STORE_AND_FORWARD",
                "WARNING",
                f"No active route for message from {sender_id}. Stored in local flash queue. Reason: {route_decision['reason']}",
                src_node=sender_id
            )

        # Emergency alerts priority bump
        if priority == "EMERGENCY":
            self.create_alert(
                f"EMERGENCY TRANSMISSION from {sender_id}",
                "CRITICAL",
                sender_id,
                f"Emergency Priority Message: '{text}'"
            )
            # Insert at the top of messages
            self.messages.insert(0, msg_obj)
        else:
            self.messages.insert(0, msg_obj)

        if len(self.messages) > 300:
            self.messages.pop()

        return msg_obj

    def flush_store_and_forward_queues(self) -> int:
        """
        Transmits stored messages when network connectivity or gateway returns.
        """
        flushed_count = 0
        gw_online = self.gateway["status"] == "ONLINE"
        if not gw_online:
            return 0

        for node_id, node in self.nodes.items():
            if node["status"] == "OFFLINE" or not node["local_queue"]:
                continue

            # Check if route is now viable
            route_res = self.router.find_best_route(
                source_id=node_id,
                destination_id="Command Server",
                network_nodes=self.nodes,
                link_states=self.link_states,
                gateway_online=gw_online,
                internet_online=self.gateway["is_internet_available"]
            )

            if route_res["status"] == "ACTIVE" and route_res["selected_route"]:
                best_route = route_res["selected_route"]
                queue_to_send = list(node["local_queue"])
                node["local_queue"] = []

                for q_msg in queue_to_send:
                    q_msg["delivery_status"] = "DELIVERED"
                    q_msg["delivered_at"] = datetime.datetime.utcnow().isoformat()
                    q_msg["path_taken"] = " -> ".join(best_route["hops"]) + " [STORED_FORWARDED]"
                    q_msg["hop_count"] = best_route["hop_count"]
                    flushed_count += 1
                    
                    # Update in main list
                    for idx, m in enumerate(self.messages):
                        if m["id"] == q_msg["id"]:
                            self.messages[idx] = q_msg
                            break

                self.log_event(
                    "STORE_FORWARD_FLUSH",
                    "INFO",
                    f"Successfully forwarded {len(queue_to_send)} stored message(s) from {node_id} via {best_route['type']}.",
                    src_node=node_id
                )

        return flushed_count

    def trigger_failure(self, target_type: str, target_id: str, reason: str = "Operator manual failure"):
        """
        Injects network failure (DISABLE_NODE, DISABLE_GATEWAY, DISABLE_INTERNET, DROP_LINK)
        """
        if target_type == "NODE":
            if target_id in self.nodes:
                self.nodes[target_id]["status"] = "OFFLINE"
                self.log_event("NODE_FAILURE", "ERROR", f"Node {target_id} went OFFLINE: {reason}", src_node=target_id)
                self.create_alert(f"Node {target_id} Offline", "HIGH", target_id, f"Node ceased heartbeats. {reason}")
        
        elif target_type == "GATEWAY":
            self.gateway["status"] = "OFFLINE"
            self.gateway["queue_depth"] += 1
            self.log_event("GATEWAY_FAILURE", "CRITICAL", f"Gateway-01 went OFFLINE: {reason}")
            self.create_alert("Gateway-01 Offline", "CRITICAL", None, "Gateway unreachable. All nodes switching to local Store-and-Forward.")

        elif target_type == "INTERNET":
            self.gateway["is_internet_available"] = False
            self.log_event("BACKHAUL_DEGRADED", "WARNING", "Primary fiber internet backhaul down. Rerouting traffic to simulated LEO satellite.")
            self.create_alert("Internet Backhaul Severed", "MEDIUM", None, "Operating on simulated satellite backup link.")

        elif target_type == "LINK":
            self.link_states[target_id] = False
            self.log_event("LINK_DROP", "WARNING", f"Link {target_id} dropped: {reason}")

    def trigger_restore(self, target_type: str, target_id: str):
        """
        Restores failed network component and flushes queued store-and-forward buffers.
        """
        if target_type == "NODE":
            if target_id in self.nodes:
                self.nodes[target_id]["status"] = "ONLINE"
                self.nodes[target_id]["last_seen"] = datetime.datetime.utcnow().isoformat()
                self.log_event("NODE_RESTORE", "INFO", f"Node {target_id} recovered and is ONLINE.", src_node=target_id)
                # Resolve alerts
                for a in self.alerts:
                    if a["node_id"] == target_id and a["status"] == "ACTIVE":
                        a["status"] = "RESOLVED"
                        a["resolved_at"] = datetime.datetime.utcnow().isoformat()

        elif target_type == "GATEWAY":
            self.gateway["status"] = "ONLINE"
            self.log_event("GATEWAY_RESTORE", "INFO", "Gateway-01 restored to ONLINE state. Initiating queue drain.")
            for a in self.alerts:
                if "Gateway" in a["title"] and a["status"] == "ACTIVE":
                    a["status"] = "RESOLVED"
                    a["resolved_at"] = datetime.datetime.utcnow().isoformat()

        elif target_type == "INTERNET":
            self.gateway["is_internet_available"] = True
            self.log_event("BACKHAUL_RESTORE", "INFO", "Primary high-speed internet backhaul restored.")

        elif target_type == "LINK":
            self.link_states[target_id] = True
            self.log_event("LINK_RESTORE", "INFO", f"Link {target_id} re-established.")

        # Trigger automatic Store-and-Forward queue transmission
        self.flush_store_and_forward_queues()

    def generate_step_telemetry(self):
        """
        Simulates slight battery drain, GPS drift, RSSI jitter, and logs telemetry.
        """
        for n_id, n in self.nodes.items():
            if n["status"] == "ONLINE":
                # Small random jitter for live realism
                n["signal_strength"] = max(-95, min(-45, n["signal_strength"] + random.randint(-2, 2)))
                # Micro battery discharge
                if random.random() < 0.05 and n["battery"] > 10:
                    n["battery"] -= 1
                    n["battery_voltage"] = round(3.5 + (n["battery"] / 100.0) * 0.7, 2)
                n["last_seen"] = datetime.datetime.utcnow().isoformat()

                # Generate telemetry record
                rec = {
                    "node_id": n_id,
                    "timestamp": datetime.datetime.utcnow().isoformat(),
                    "temperature": round(21.5 + random.uniform(-1.5, 2.5), 1),
                    "humidity": round(48.0 + random.uniform(-3.0, 3.0), 1),
                    "pressure": round(1013.25 + random.uniform(-0.5, 0.5), 2),
                    "battery_voltage": n["battery_voltage"],
                    "battery_pct": n["battery"],
                    "gps_lat": n["latitude"] + random.uniform(-0.00005, 0.00005),
                    "gps_lon": n["longitude"] + random.uniform(-0.00005, 0.00005),
                    "signal_rssi": n["signal_strength"],
                    "snr": round(8.5 + random.uniform(-1.0, 1.5), 1),
                    "uptime_seconds": 12040 + int(time.time()) % 1000,
                    "tx_power_dbm": 14
                }
                self.telemetry_history.insert(0, rec)
                if len(self.telemetry_history) > 100:
                    self.telemetry_history.pop()
