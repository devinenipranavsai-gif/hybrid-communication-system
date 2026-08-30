import pytest
from backend.app.routing.adaptive_router import AdaptiveRouter

def test_adaptive_router_score_formula():
    router = AdaptiveRouter()
    score, breakdown = router.evaluate_route_score(
        reliability=1.0,
        rssi_dbm=-50,
        latency_ms=20,
        availability=1.0,
        hop_count=1
    )
    # With perfect parameters, normalized sum = 1.0, score = 100.0
    assert score == 100.0
    assert breakdown["reliability"] == 1.0
    assert breakdown["signal_quality"] == 1.0
    assert breakdown["latency_score"] == 1.0
    assert breakdown["hop_score"] == 1.0

def test_adaptive_router_degraded_link():
    router = AdaptiveRouter()
    score, breakdown = router.evaluate_route_score(
        reliability=0.6,
        rssi_dbm=-95,
        latency_ms=300,
        availability=1.0,
        hop_count=3
    )
    assert 20.0 < score < 70.0
    assert breakdown["signal_quality"] < 0.5
    assert breakdown["hop_score"] == 0.6

def test_adaptive_router_unavailable_link():
    router = AdaptiveRouter()
    score, breakdown = router.evaluate_route_score(
        reliability=0.9,
        rssi_dbm=-60,
        latency_ms=50,
        availability=0.0,
        hop_count=1
    )
    assert score == 0.0

def test_adaptive_router_automatic_reroute():
    router = AdaptiveRouter()
    nodes = {
        "Node-01": {"status": "ONLINE", "connection_type": "WIFI", "signal_strength": -65},
        "Node-02": {"status": "ONLINE", "connection_type": "LORA_MESH", "signal_strength": -70}
    }
    
    # Primary Wi-Fi link UP
    link_states_up = {
        "Node-01->Gateway-01": True,
        "Node-01->Node-02": True,
        "Node-02->Gateway-01": True
    }
    res1 = router.find_best_route("Node-01", "Command Server", nodes, link_states_up, gateway_online=True)
    assert res1["status"] == "ACTIVE"
    assert res1["selected_route"]["type"] == "PRIMARY_DIRECT"

    # Primary Wi-Fi link DOWN -> failover to mesh via Node-02
    link_states_down = {
        "Node-01->Gateway-01": False,
        "Node-01-lora->Gateway-01": False,
        "Node-01->Node-02": True,
        "Node-02->Gateway-01": True
    }
    res2 = router.find_best_route("Node-01", "Command Server", nodes, link_states_down, gateway_online=True)
    assert res2["status"] == "ACTIVE"
    assert res2["selected_route"]["type"] == "LOCAL_MESH_RELAY"
    assert "Node-02" in res2["selected_route"]["hops"]
