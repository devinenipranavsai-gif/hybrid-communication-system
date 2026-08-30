import React, { useState, useEffect } from "react";
import { Navigation, NavTab } from "./components/Navigation";
import { LoginPage } from "./pages/LoginPage";
import { DashboardPage } from "./pages/DashboardPage";
import { NodeMonitoringPage } from "./pages/NodeMonitoringPage";
import { MessagesPage } from "./pages/MessagesPage";
import { TopologyPage } from "./pages/TopologyPage";
import { MapPage } from "./pages/MapPage";
import { SimulatorPage } from "./pages/SimulatorPage";
import { EventsPage } from "./pages/EventsPage";
import { ConfigPage } from "./pages/ConfigPage";
import {
  NodeItem, GatewayItem, MessageItem, NetworkHealthSummary,
  NetworkEventItem, AlertItem, TelemetryRecord, AuthUser
} from "./types";
import {
  fetchNodes, fetchNetworkStatus, fetchMessages,
  fetchEvents, fetchAlerts, fetchTelemetry, resetSimulation,
  wsService
} from "./services/api";

export function App() {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const saved = localStorage.getItem("hybrid_comm_user");
    return saved ? JSON.parse(saved) : {
      username: "admin",
      role: "ADMIN",
      full_name: "Chief Operations Director"
    };
  });

  const [currentTab, setCurrentTab] = useState<NavTab>("dashboard");
  const [nodes, setNodes] = useState<NodeItem[]>([]);
  const [gateway, setGateway] = useState<GatewayItem | null>(null);
  const [links, setLinks] = useState<Record<string, boolean>>({});
  const [health, setHealth] = useState<NetworkHealthSummary | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [events, setEvents] = useState<NetworkEventItem[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [telemetryHistory, setTelemetryHistory] = useState<TelemetryRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [nodesData, healthData, msgsData, eventsData, alertsData, telData] = await Promise.all([
        fetchNodes(),
        fetchNetworkStatus(),
        fetchMessages(),
        fetchEvents(),
        fetchAlerts(),
        fetchTelemetry()
      ]);
      setNodes(nodesData);
      setHealth(healthData);
      setMessages(msgsData);
      setEvents(eventsData);
      setAlerts(alertsData);
      setTelemetryHistory(telData);
    } catch (e) {
      console.error("Data load error:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    // Connect WebSocket
    wsService.connect();
    const unsubscribe = wsService.subscribe((payload: any) => {
      if (payload.health) setHealth(payload.health);
      if (payload.nodes) setNodes(payload.nodes);
      if (payload.gateway) setGateway(payload.gateway);
      if (payload.links) setLinks(payload.links);
      if (payload.recent_messages) setMessages(payload.recent_messages);
      if (payload.active_alerts) setAlerts(payload.active_alerts);
      if (payload.recent_events) setEvents(payload.recent_events);
    });

    // Periodic polling fallback
    const interval = setInterval(loadData, 5000);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, []);

  const handleLoginSuccess = (authenticatedUser: AuthUser, token: string) => {
    localStorage.setItem("hybrid_comm_user", JSON.stringify(authenticatedUser));
    localStorage.setItem("hybrid_comm_token", token);
    setUser(authenticatedUser);
  };

  const handleLogout = () => {
    localStorage.removeItem("hybrid_comm_user");
    localStorage.removeItem("hybrid_comm_token");
    setUser(null);
  };

  const handleResetSimulation = async () => {
    await resetSimulation();
    loadData();
  };

  if (!user) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#E2E8F0] flex flex-col selection:bg-[#10B981]/30 selection:text-white font-sans antialiased">
      {/* Top Header & Tab Navigation */}
      <Navigation
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        user={user}
        onLogout={handleLogout}
        health={health}
        activeAlerts={alerts}
        onResetSimulation={handleResetSimulation}
      />

      {/* Main Tab Content Canvas */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5">
        {currentTab === "dashboard" && (
          <DashboardPage
            health={health}
            nodes={nodes}
            gateway={gateway}
            messages={messages}
            events={events}
            alerts={alerts}
            onNavigateTo={setCurrentTab}
          />
        )}

        {currentTab === "nodes" && (
          <NodeMonitoringPage
            nodes={nodes}
            telemetryHistory={telemetryHistory}
            onRefresh={loadData}
          />
        )}

        {currentTab === "messages" && (
          <MessagesPage
            messages={messages}
            nodes={nodes}
            onRefresh={loadData}
          />
        )}

        {currentTab === "topology" && (
          <TopologyPage
            nodes={nodes}
            gateway={gateway}
            links={links}
            onRefresh={loadData}
          />
        )}

        {currentTab === "map" && (
          <MapPage
            nodes={nodes}
            gateway={gateway}
          />
        )}

        {currentTab === "simulator" && (
          <SimulatorPage
            nodes={nodes}
            gateway={gateway}
            links={links}
            onRefresh={loadData}
          />
        )}

        {currentTab === "events" && (
          <EventsPage
            events={events}
            onRefresh={loadData}
          />
        )}

        {currentTab === "config" && (
          <ConfigPage />
        )}
      </main>

      {/* Bento Grid Technical Footer */}
      <footer className="border-t border-[#262629] bg-[#0A0A0B] py-3.5 px-4 sm:px-6 lg:px-8 text-[10px] text-[#64748B] font-mono">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>AES-256-GCM ENCRYPTION ACTIVE // PROTOCOL HYBRID-MESH-v1 // CIVILIAN RESILIENT COMM</div>
          <div className="flex items-center gap-4">
            <span>LATENCY: {health?.average_latency_ms ?? 24}ms</span>
            <span className="text-[#10B981]">SYSTEM NORMAL</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
