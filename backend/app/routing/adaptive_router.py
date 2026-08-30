import math
from typing import List, Dict, Any, Optional, Tuple

class AdaptiveRouter:
    """
    Hybrid Resilient Adaptive Routing Engine.
    Evaluates multi-path topologies (Wi-Fi, LoRa Mesh, Cellular, Direct Mesh, Satellite SIM)
    using a multi-factor score algorithm to choose optimal, resilient transmission routes.
    
    Formula:
    Route Score (0-100) = (
        reliability * 0.35 +
        signal_quality * 0.25 +
        latency_score * 0.20 +
        availability * 0.15 +
        hop_score * 0.05
    ) * 100
    """
    
    WEIGHT_RELIABILITY = 0.35
    WEIGHT_SIGNAL = 0.25
    WEIGHT_LATENCY = 0.20
    WEIGHT_AVAILABILITY = 0.15
    WEIGHT_HOPS = 0.05

    def __init__(self):
        # Weights can be tuned dynamically via configuration
        self.weights = {
            "reliability": self.WEIGHT_RELIABILITY,
            "signal": self.WEIGHT_SIGNAL,
            "latency": self.WEIGHT_LATENCY,
            "availability": self.WEIGHT_AVAILABILITY,
            "hops": self.WEIGHT_HOPS
        }

    def compute_signal_quality(self, rssi_dbm: float) -> float:
        """
        Normalizes RSSI (-110 dBm to -40 dBm) into 0.0 - 1.0 quality score.
        """
        if rssi_dbm >= -50:
            return 1.0
        elif rssi_dbm <= -110:
            return 0.0
        return (rssi_dbm + 110) / 60.0

    def compute_latency_score(self, latency_ms: float) -> float:
        """
        Normalizes Latency (10ms to 1000ms). Lower latency gives higher score.
        """
        if latency_ms <= 20:
            return 1.0
        elif latency_ms >= 800:
            return 0.05
        return max(0.05, 1.0 - (latency_ms - 20) / 780.0)

    def compute_hop_score(self, hop_count: int) -> float:
        """
        Fewer hops yield higher score (1 hop = 1.0, 2 hops = 0.8, 3 hops = 0.6, 4+ hops = 0.3).
        """
        if hop_count <= 1:
            return 1.0
        elif hop_count == 2:
            return 0.8
        elif hop_count == 3:
            return 0.6
        else:
            return max(0.2, 1.0 - (hop_count * 0.2))

    def evaluate_route_score(
        self,
        reliability: float,     # 0.0 - 1.0 (Packet delivery ratio)
        rssi_dbm: float,        # -110 to -40 dBm
        latency_ms: float,      # ms
        availability: float,    # 1.0 if link up, 0.0 if down
        hop_count: int          # integer hops
    ) -> Tuple[float, Dict[str, float]]:
        """
        Calculates the aggregate score for a specific route candidate.
        Returns (total_score_0_to_100, component_breakdown_dict)
        """
        if availability <= 0.0:
            return 0.0, {
                "reliability": 0.0,
                "signal_quality": 0.0,
                "latency_score": 0.0,
                "availability": 0.0,
                "hop_score": 0.0
            }

        sig_score = self.compute_signal_quality(rssi_dbm)
        lat_score = self.compute_latency_score(latency_ms)
        hop_score = self.compute_hop_score(hop_count)
        rel_score = max(0.0, min(1.0, reliability))
        avail_score = max(0.0, min(1.0, availability))

        w = self.weights
        total_normalized = (
            rel_score * w["reliability"] +
            sig_score * w["signal"] +
            lat_score * w["latency"] +
            avail_score * w["availability"] +
            hop_score * w["hops"]
        )

        total_score = round(total_normalized * 100.0, 2)
        
        breakdown = {
            "reliability": round(rel_score, 3),
            "signal_quality": round(sig_score, 3),
            "latency_score": round(lat_score, 3),
            "availability": round(avail_score, 3),
            "hop_score": round(hop_score, 3)
        }
        
        return total_score, breakdown

    def find_best_route(
        self,
        source_id: str,
        destination_id: str,
        network_nodes: Dict[str, Any],
        link_states: Dict[str, bool],
        gateway_online: bool = True,
        internet_online: bool = True
    ) -> Dict[str, Any]:
        """
        Finds and ranks all viable routes from source to destination.
        Returns selected best route and candidates list.
        """
        # If destination is gateway/server and gateway is offline
        if not gateway_online:
            return {
                "status": "UNAVAILABLE",
                "reason": "Gateway is OFFLINE. Trigger Store-and-Forward local buffer.",
                "selected_route": None,
                "all_candidates": []
            }

        src_node = network_nodes.get(source_id)
        if not src_node or src_node.get("status") == "OFFLINE":
            return {
                "status": "UNAVAILABLE",
                "reason": f"Source node {source_id} is OFFLINE.",
                "selected_route": None,
                "all_candidates": []
            }

        candidates = []

        # 1. Primary Direct Route (e.g., Wi-Fi direct to Gateway)
        link_key_direct = f"{source_id}->Gateway-01"
        is_direct_available = link_states.get(link_key_direct, True) and (src_node.get("connection_type") == "WIFI" or src_node.get("connection_type") == "CELLULAR")
        
        direct_rel = 0.98 if is_direct_available else 0.0
        direct_lat = 25.0
        direct_rssi = src_node.get("signal_strength", -65)
        direct_score, direct_breakdown = self.evaluate_route_score(
            reliability=direct_rel,
            rssi_dbm=direct_rssi,
            latency_ms=direct_lat,
            availability=1.0 if is_direct_available else 0.0,
            hop_count=1
        )
        
        candidates.append({
            "id": f"route-{source_id}-direct-gw",
            "type": "PRIMARY_DIRECT",
            "medium": "Wi-Fi 802.11 / Direct IP",
            "hops": [source_id, "Gateway-01", "Command Server"],
            "hop_count": 1,
            "score": direct_score,
            "is_available": is_direct_available,
            "latency_ms": direct_lat,
            "reliability": direct_rel,
            "rssi_dbm": direct_rssi,
            "breakdown": direct_breakdown
        })

        # 2. Secondary Direct LoRa / Cellular Route
        link_key_lora = f"{source_id}-lora->Gateway-01"
        is_lora_available = link_states.get(link_key_lora, True)
        lora_rel = 0.92 if is_lora_available else 0.0
        lora_lat = 85.0
        lora_rssi = src_node.get("signal_strength", -72) - 5
        lora_score, lora_breakdown = self.evaluate_route_score(
            reliability=lora_rel,
            rssi_dbm=lora_rssi,
            latency_ms=lora_lat,
            availability=1.0 if is_lora_available else 0.0,
            hop_count=1
        )
        
        candidates.append({
            "id": f"route-{source_id}-lora-gw",
            "type": "SECONDARY_LORA",
            "medium": "LoRa 915MHz / 868MHz Experimental",
            "hops": [source_id, "Gateway-01 (LoRa)", "Command Server"],
            "hop_count": 1,
            "score": lora_score,
            "is_available": is_lora_available,
            "latency_ms": lora_lat,
            "reliability": lora_rel,
            "rssi_dbm": lora_rssi,
            "breakdown": lora_breakdown
        })

        # 3. Local Mesh Multi-Hop Relays (Relaying through other available nodes)
        for relay_id, relay_node in network_nodes.items():
            if relay_id == source_id or relay_node.get("status") == "OFFLINE":
                continue
            
            link_src_relay = f"{source_id}->{relay_id}"
            link_relay_gw = f"{relay_id}->Gateway-01"
            
            mesh_link_up = link_states.get(link_src_relay, True) and link_states.get(link_relay_gw, True)
            
            if mesh_link_up:
                mesh_rel = 0.88
                mesh_lat = 145.0
                mesh_rssi = (src_node.get("signal_strength", -70) + relay_node.get("signal_strength", -70)) / 2 - 8
                mesh_score, mesh_breakdown = self.evaluate_route_score(
                    reliability=mesh_rel,
                    rssi_dbm=mesh_rssi,
                    latency_ms=mesh_lat,
                    availability=1.0,
                    hop_count=2
                )
                
                candidates.append({
                    "id": f"route-{source_id}-{relay_id}-gw",
                    "type": "LOCAL_MESH_RELAY",
                    "medium": f"Ad-hoc Mesh via {relay_id}",
                    "hops": [source_id, relay_id, "Gateway-01", "Command Server"],
                    "hop_count": 2,
                    "score": mesh_score,
                    "is_available": True,
                    "latency_ms": mesh_lat,
                    "reliability": mesh_rel,
                    "rssi_dbm": mesh_rssi,
                    "breakdown": mesh_breakdown
                })

        # Filter available candidates and sort by highest score
        available_candidates = [c for c in candidates if c["is_available"] and c["score"] > 0]
        available_candidates.sort(key=lambda x: x["score"], reverse=True)

        if available_candidates:
            best = available_candidates[0]
            return {
                "status": "ACTIVE",
                "reason": f"Best route selected with score {best['score']}/100",
                "selected_route": best,
                "all_candidates": candidates
            }
        else:
            return {
                "status": "STORE_AND_FORWARD",
                "reason": "All communication paths currently degraded/offline. Queuing locally.",
                "selected_route": None,
                "all_candidates": candidates
            }
