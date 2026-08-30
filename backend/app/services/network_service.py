from typing import Dict, Any, List, Optional
from backend.app.simulation.network_simulator import NetworkSimulatorEngine

# Global singleton simulation instance for Python backend
simulator = NetworkSimulatorEngine()

def get_simulator() -> NetworkSimulatorEngine:
    return simulator
