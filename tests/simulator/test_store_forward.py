import pytest
from backend.app.simulation.network_simulator import NetworkSimulatorEngine

def test_store_and_forward_on_gateway_offline():
    sim = NetworkSimulatorEngine()
    
    # 1. Disable Gateway
    sim.trigger_failure("GATEWAY", "Gateway-01", "Power outage")
    assert sim.gateway["status"] == "OFFLINE"
    
    # 2. Node-01 attempts to send message
    msg = sim.send_message("Node-01", "Command Server", "STATUS_REPORT_ALPHA", priority="HIGH")
    assert msg["delivery_status"] == "QUEUED"
    assert msg["stored_locally_by"] == "Node-01"
    assert len(sim.nodes["Node-01"]["local_queue"]) == 1
    
    # 3. Restore Gateway
    sim.trigger_restore("GATEWAY", "Gateway-01")
    assert sim.gateway["status"] == "ONLINE"
    
    # 4. Local queue should be flushed and message marked DELIVERED
    assert len(sim.nodes["Node-01"]["local_queue"]) == 0
    assert msg["delivery_status"] == "DELIVERED"
    assert msg["delivered_at"] is not None

def test_emergency_message_priority_sorting():
    sim = NetworkSimulatorEngine()
    
    # Send normal then low then emergency
    sim.send_message("Node-01", "Command Server", "Routine status", priority="LOW")
    sim.send_message("Node-02", "Command Server", "Sensor check", priority="NORMAL")
    sim.send_message("Node-03", "Command Server", "CRITICAL_WILDFIRE_ALERT", priority="EMERGENCY")
    
    # Emergency should appear first
    assert sim.messages[0]["priority"] == "EMERGENCY"
    assert len(sim.alerts) > 0
