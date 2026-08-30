import {
  NodeItem, GatewayItem, MessageItem, NetworkHealthSummary,
  NetworkEventItem, AlertItem, TelemetryRecord, AuthUser
} from "../types";

const API_BASE = "/api";

export async function fetchNodes(): Promise<NodeItem[]> {
  const res = await fetch(`${API_BASE}/nodes`);
  if (!res.ok) throw new Error("Failed to fetch nodes");
  return res.json();
}

export async function fetchNodeDetails(id: string) {
  const res = await fetch(`${API_BASE}/nodes/${id}`);
  if (!res.ok) throw new Error("Failed to fetch node details");
  return res.json();
}

export async function fetchNetworkStatus(): Promise<NetworkHealthSummary> {
  const res = await fetch(`${API_BASE}/network/status`);
  if (!res.ok) throw new Error("Failed to fetch network status");
  return res.json();
}

export async function fetchRoutes() {
  const res = await fetch(`${API_BASE}/routes`);
  if (!res.ok) throw new Error("Failed to fetch routes");
  return res.json();
}

export async function sendMessage(senderId: string, receiverId: string, message: string, priority: string = "NORMAL"): Promise<MessageItem> {
  const res = await fetch(`${API_BASE}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sender_id: senderId,
      receiver_id: receiverId,
      message: message,
      priority: priority
    })
  });
  if (!res.ok) throw new Error("Failed to send message");
  return res.json();
}

export async function fetchMessages(priority?: string): Promise<MessageItem[]> {
  const url = priority ? `${API_BASE}/messages?priority=${priority}` : `${API_BASE}/messages`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch messages");
  return res.json();
}

export async function triggerFailure(targetType: "NODE" | "GATEWAY" | "INTERNET" | "LINK", targetId: string, reason?: string) {
  const res = await fetch(`${API_BASE}/simulation/failure`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      target_type: targetType,
      target_id: targetId,
      reason: reason || "Manual test"
    })
  });
  return res.json();
}

export async function triggerRestore(targetType: "NODE" | "GATEWAY" | "INTERNET" | "LINK", targetId: string) {
  const res = await fetch(`${API_BASE}/simulation/restore`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      target_type: targetType,
      target_id: targetId
    })
  });
  return res.json();
}

export async function resetSimulation() {
  const res = await fetch(`${API_BASE}/simulation/reset`, { method: "POST" });
  return res.json();
}

export async function fetchEvents(): Promise<NetworkEventItem[]> {
  const res = await fetch(`${API_BASE}/events`);
  if (!res.ok) throw new Error("Failed to fetch events");
  return res.json();
}

export async function fetchAlerts(): Promise<AlertItem[]> {
  const res = await fetch(`${API_BASE}/alerts`);
  if (!res.ok) throw new Error("Failed to fetch alerts");
  return res.json();
}

export async function fetchTelemetry(): Promise<TelemetryRecord[]> {
  const res = await fetch(`${API_BASE}/telemetry`);
  if (!res.ok) throw new Error("Failed to fetch telemetry");
  return res.json();
}

export async function loginUser(username: string, password: string): Promise<{ access_token: string; user: AuthUser }> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || "Authentication failed");
  }
  return res.json();
}

// WebSocket Connection Manager with reconnect
type WSCallback = (data: any) => void;

class WebSocketService {
  private ws: WebSocket | null = null;
  private listeners: Set<WSCallback> = new Set();
  private reconnectTimer: any = null;

  public connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws/network`;

    try {
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log("[WS] Connected to Network Telemetry stream");
      };

      this.ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          this.listeners.forEach((callback) => callback(parsed));
        } catch (e) {
          console.error("[WS] Parse error:", e);
        }
      };

      this.ws.onclose = () => {
        this.scheduleReconnect();
      };

      this.ws.onerror = () => {
        this.ws?.close();
      };
    } catch (err) {
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => {
      this.connect();
    }, 3000);
  }

  public subscribe(callback: WSCallback) {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }
}

export const wsService = new WebSocketService();
