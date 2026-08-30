#!/usr/bin/env python3
"""
Hybrid Resilient Communication System - Standalone CLI Simulator
Demonstrates multi-node adaptive routing, failure failover, and store-and-forward queueing.
"""

import time
import sys
import os

# Add project root to sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from backend.app.routing.adaptive_router import AdaptiveRouter
from backend.app.simulation.network_simulator import NetworkSimulatorEngine

def print_banner():
    banner = """
========================================================================
       HYBRID RESILIENT COMMUNICATION SYSTEM - CLI SIMULATOR
    Adaptive Routing | Store-and-Forward Queue | Fault Tolerance
========================================================================
"""
    print(banner)

def run_cli_simulation():
    print_banner()
    sim = NetworkSimulatorEngine()
    
    print("[1] INITIALIZING NETWORK TOPOLOGY...")
    time.sleep(0.8)
    for n_id, n in sim.nodes.items():
        print(f"  > {n_id:<8} : {n['node_name']:<24} [{n['status']}] (Battery: {n['battery']}%, Conn: {n['connection_type']})")
    print(f"  > {sim.gateway['id']:<8} : {sim.gateway['name']:<24} [{sim.gateway['status']}] (Backhaul: {sim.gateway['primary_link']})")
    
    print("\n------------------------------------------------------------------------")
    print("[2] EVALUATING BEST ROUTE (Node-01 -> Command Server)...")
    time.sleep(1.0)
    
    route_res = sim.router.find_best_route(
        source_id="Node-01",
        destination_id="Command Server",
        network_nodes=sim.nodes,
        link_states=sim.link_states,
        gateway_online=True
    )
    
    best = route_res["selected_route"]
    if best:
        print(f"  Best Route Selected: {' -> '.join(best['hops'])}")
        print(f"  Route Score        : {best['score']}/100")
        print(f"  Medium             : {best['medium']}")
        print(f"  Score Breakdown    : Reliability={best['breakdown']['reliability']}, Signal={best['breakdown']['signal_quality']}, Latency={best['breakdown']['latency_score']}, Hops={best['breakdown']['hop_score']}")
    
    print("\nSending telemetry message from Node-01...")
    time.sleep(0.8)
    msg1 = sim.send_message("Node-01", "Command Server", "TELEMETRY_SAMPLE: Temp=22.4C, Bat=94%, Status=NORMAL", priority="NORMAL")
    print(f"  Result: [{msg1['delivery_status']}] via {msg1['path_taken']}")
    print(f"  AES-256 Payload (Demo Encrypted): {msg1['encrypted_payload'][:32]}...")
    print(f"  HMAC-SHA256 Signature           : {msg1['hmac_signature'][:24]}...")

    print("\n------------------------------------------------------------------------")
    print("[3] SIMULATING FAILURE: Primary Wi-Fi Direct Link dropped...")
    time.sleep(1.2)
    print("ALERT: Primary network unavailable (Link Node-01->Gateway-01 DOWN).")
    sim.trigger_failure("LINK", "Node-01->Gateway-01", "Severe RF obstruction")
    
    print("Recalculating adaptive route...")
    time.sleep(1.0)
    
    route_res2 = sim.router.find_best_route(
        source_id="Node-01",
        destination_id="Command Server",
        network_nodes=sim.nodes,
        link_states=sim.link_states,
        gateway_online=True
    )
    best2 = route_res2["selected_route"]
    if best2:
        print(f"  New Route Selected: {' -> '.join(best2['hops'])}")
        print(f"  Route Score       : {best2['score']}/100 (Switched to {best2['medium']})")
    
    print("\nSending high priority field alert via rerouted mesh...")
    time.sleep(0.8)
    msg2 = sim.send_message("Node-01", "Command Server", "ALERT: Seismic tremor detected in sector 4", priority="HIGH")
    print(f"  Result: [{msg2['delivery_status']}] via {msg2['path_taken']}")

    print("\n------------------------------------------------------------------------")
    print("[4] SIMULATING TOTAL OUTAGE: Gateway-01 Offline & All direct paths severed...")
    time.sleep(1.2)
    sim.trigger_failure("GATEWAY", "Gateway-01", "Power supply fault at base relay")
    print("Gateway-01 status: OFFLINE")
    
    print("\nNode-01 attempts to transmit emergency message...")
    time.sleep(0.8)
    msg3 = sim.send_message("Node-01", "Command Server", "EMERGENCY: Power substation temperature anomaly", priority="EMERGENCY")
    print(f"  No route available! Message status: [{msg3['delivery_status']}]")
    print(f"  Stored in Node-01 local non-volatile flash queue (Queue Depth: {len(sim.nodes['Node-01']['local_queue'])})")

    print("\n------------------------------------------------------------------------")
    print("[5] RECOVERY & STORE-AND-FORWARD DRAIN...")
    time.sleep(1.5)
    print("Restoring Gateway-01 and primary links...")
    sim.trigger_restore("GATEWAY", "Gateway-01")
    sim.trigger_restore("LINK", "Node-01->Gateway-01")
    print("Gateway-01 status: ONLINE")
    
    print("Automatically checking and forwarding queued offline messages...")
    time.sleep(1.0)
    flushed = sim.flush_store_and_forward_queues()
    print(f"  Forwarded {flushed} stored message(s) successfully.")
    
    for m in sim.messages:
        if m["stored_locally_by"] == "Node-01":
            print(f"  -> Msg ID {m['id']}: [{m['delivery_status']}] Delivered at {m['delivered_at']} via {m['path_taken']}")

    print("\n========================================================================")
    print("  SIMULATION COMPLETE: All messages delivered through resilient failover!")
    print("========================================================================\n")

if __name__ == "__main__":
    run_cli_simulation()
