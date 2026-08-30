import React, { useState } from "react";
import {
  Activity, Radio, Wifi, WifiOff, Send, Clock,
  ShieldCheck, AlertTriangle, ArrowRight, Zap,
  Play, RotateCcw, CheckCircle2, CornerDownRight, Server, Globe,
  RefreshCw, Cpu, Layers, HardDrive, Shield
} from "lucide-react";
import {
  NetworkHealthSummary, NodeItem, GatewayItem,
  MessageItem, NetworkEventItem, AlertItem
} from "../types";
import { triggerFailure, triggerRestore, sendMessage } from "../services/api";

interface DashboardPageProps {
  health: NetworkHealthSummary | null;
  nodes: NodeItem[];
  gateway: GatewayItem | null;
  messages: MessageItem[];
  events: NetworkEventItem[];
  alerts: AlertItem[];
  onNavigateTo: (tab: any) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  health,
  nodes,
  gateway,
  messages,
  events,
  alerts,
  onNavigateTo
}) => {
  const [quickMsg, setQuickMsg] = useState("");
  const [quickSender, setQuickSender] = useState("Node-01");
  const [quickPriority, setQuickPriority] = useState<"NORMAL" | "HIGH" | "EMERGENCY">("NORMAL");
  const [sending, setSending] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const showNotification = (text: string) => {
    setActionNotice(text);
    setTimeout(() => setActionNotice(null), 4000);
  };

  const handleQuickSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickMsg.trim()) return;
    setSending(true);
    try {
      await sendMessage(quickSender, "Command Server", quickMsg, quickPriority);
      setQuickMsg("");
      showNotification(`Dispatched message from ${quickSender} [${quickPriority}]`);
    } catch (e: any) {
      showNotification(`Error: ${e.message}`);
    } finally {
      setSending(false);
    }
  };

  const handleToggleNode = async (nodeId: string, currentStatus: string) => {
    if (currentStatus === "ONLINE") {
      await triggerFailure("NODE", nodeId, "Manual operator kill switch");
      showNotification(`Injected failure into ${nodeId} -> Set OFFLINE`);
    } else {
      await triggerRestore("NODE", nodeId);
      showNotification(`Restored ${nodeId} -> Set ONLINE`);
    }
  };

  const handleToggleGateway = async () => {
    if (gateway?.status === "ONLINE") {
      await triggerFailure("GATEWAY", "Gateway-01", "Primary power cutoff");
      showNotification("Gateway-01 OFFLINE -> Nodes switched to Store-and-Forward");
    } else {
      await triggerRestore("GATEWAY", "Gateway-01");
      showNotification("Gateway-01 Restored ONLINE -> Draining queued messages");
    }
  };

  const handleToggleInternet = async () => {
    if (gateway?.is_internet_available) {
      await triggerFailure("INTERNET", "ALL_INTERNET", "Fiber cut simulation");
      showNotification("Primary internet severed -> Switched to Satellite SIM backup");
    } else {
      await triggerRestore("INTERNET", "ALL_INTERNET");
      showNotification("Primary high-speed internet backhaul restored");
    }
  };

  const healthScore = health?.health_score ?? 86;
  const onlineCount = nodes.filter(n => n.status === "ONLINE").length;
  const queuedCount = messages.filter(m => m.delivery_status === "QUEUED").length;
  const criticalAlerts = alerts.filter(a => a.severity === "CRITICAL" || a.severity === "HIGH");

  return (
    <div className="space-y-4">
      {/* Toast Notice */}
      {actionNotice && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#141416] border border-[#10B981] text-[#10B981] px-4 py-2.5 rounded-sm shadow-2xl font-mono text-xs flex items-center gap-2">
          <Zap className="w-4 h-4 text-[#10B981] shrink-0" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Row 1: Primary Bento Overview (8-col Hub & 4-col Diagnostics) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* Bento Hub: Tactical Node Array & Link Map Overview (8 cols) */}
        <div className="lg:col-span-8 bg-[#141416] border border-[#262629] rounded-sm p-4 flex flex-col justify-between relative overflow-hidden bento-dot-grid">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#262629]/70">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
                <span className="text-[11px] font-mono font-bold tracking-widest text-[#94A3B8] uppercase">
                  Hybrid Network Topology Matrix
                </span>
              </div>
              <div className="flex items-center gap-2 text-[10px] font-mono text-[#64748B]">
                <span>LATENCY: {health?.average_latency_ms ?? 24}MS</span>
                <span>•</span>
                <span className="text-[#10B981]">AES-256 GCM</span>
              </div>
            </div>

            {/* Tactical Interactive Node Layout Visualizer */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
              {nodes.map((node) => {
                const isOnline = node.status === "ONLINE";
                return (
                  <div
                    key={node.id}
                    className={`bg-[#0A0A0B]/80 border p-3 rounded-sm flex flex-col justify-between transition-all ${
                      isOnline ? "border-[#262629] hover:border-[#3F3F46]" : "border-[#EF4444]/60 bg-[#EF4444]/5"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-white">{node.id}</span>
                      <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? "bg-[#10B981]" : "bg-[#EF4444]"}`} />
                    </div>
                    <div className="my-2">
                      <div className="text-[10px] text-[#64748B] font-mono truncate">{node.node_name}</div>
                      <div className="text-[11px] font-mono font-bold text-[#E2E8F0] mt-0.5">
                        {node.connection_type}
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-1.5 border-t border-[#262629]/50 text-[9px] font-mono text-[#94A3B8]">
                      <span>{node.battery}% BAT</span>
                      <span>{node.signal_strength} dBm</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom telemetry HUD */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#262629]/70 text-[10px] font-mono text-[#94A3B8]">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-sm bg-[#10B981]" /> Wi-Fi Primary
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-sm bg-[#3B82F6]" /> LoRa 915MHz Mesh
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-sm bg-[#F59E0B]" /> Flash Buffered
              </span>
            </div>
            <button
              onClick={() => onNavigateTo("topology")}
              className="text-[#3B82F6] hover:text-white flex items-center gap-1 font-bold uppercase transition-colors cursor-pointer"
            >
              <span>Inspect Full Graph</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Bento Diagnostic Panel: Gateway & Route Paths (4 cols) */}
        <div className="lg:col-span-4 bg-[#141416] border border-[#262629] rounded-sm p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#262629]/70 mb-3">
              <div className="flex items-center gap-2">
                <Server className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span className="text-[11px] font-mono font-bold tracking-widest text-[#94A3B8] uppercase">
                  Gateway Diagnostics
                </span>
              </div>
              <span className={`px-1.5 py-0.5 text-[9px] font-mono font-bold rounded-sm border ${
                gateway?.status === "ONLINE"
                  ? "bg-[#10B981]/10 border-[#10B981]/30 text-[#10B981]"
                  : "bg-[#EF4444]/10 border-[#EF4444]/30 text-[#EF4444]"
              }`}>
                {gateway?.status ?? "ONLINE"}
              </span>
            </div>

            <div className="space-y-2.5">
              {/* Fiber Backhaul */}
              <div className="p-2.5 rounded-sm bg-[#0A0A0B] border border-[#262629] flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-[#64748B] font-mono uppercase">Primary Backhaul (WAN)</div>
                  <div className="text-xs font-mono font-bold text-white mt-0.5">
                    {gateway?.is_internet_available ? "Fiber Gigabit (0.8ms)" : "OFFLINE (Severed)"}
                  </div>
                </div>
                <span className={`w-2 h-2 rounded-full ${gateway?.is_internet_available ? "bg-[#10B981]" : "bg-[#EF4444]"}`} />
              </div>

              {/* Satellite Simulation */}
              <div className="p-2.5 rounded-sm bg-[#0A0A0B] border border-[#262629] flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-[#64748B] font-mono uppercase">Satellite Backup (LEO)</div>
                  <div className="text-xs font-mono font-bold text-white mt-0.5">
                    {gateway?.is_internet_available ? "Standby (Armed)" : "ACTIVE FAILOVER ROUTE"}
                  </div>
                </div>
                <span className={`w-2 h-2 rounded-full ${!gateway?.is_internet_available ? "bg-[#3B82F6] animate-pulse" : "bg-[#64748B]"}`} />
              </div>

              {/* Store and Forward Queue */}
              <div className="p-2.5 rounded-sm bg-[#0A0A0B] border border-[#262629] flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-[#64748B] font-mono uppercase">Store & Forward Buffer</div>
                  <div className="text-xs font-mono font-bold text-white mt-0.5">
                    {queuedCount > 0 ? `${queuedCount} Packets Queued` : "All Buffers Clear (0)"}
                  </div>
                </div>
                <span className={`text-[10px] font-mono font-bold ${queuedCount > 0 ? "text-[#F59E0B]" : "text-[#10B981]"}`}>
                  {queuedCount > 0 ? "HOLDING" : "SYNCED"}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#262629]/70 mt-3">
            <button
              onClick={() => onNavigateTo("map")}
              className="w-full py-2 bg-[#262629] hover:bg-[#3F3F46] border border-[#3F3F46] text-[#E2E8F0] font-mono font-bold text-xs uppercase rounded-sm transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span>Open Tactical GPS Map</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: 4-Column Bento Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Stat 1: Network Health */}
        <div className="bg-[#141416] border border-[#262629] rounded-sm p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold text-[#94A3B8] uppercase tracking-widest">
              Network Health Index
            </span>
            <Activity className="w-3.5 h-3.5 text-[#10B981]" />
          </div>
          <div className="my-2">
            <div className="text-2xl font-mono font-bold text-white">
              {healthScore}%
            </div>
            <div className="text-[10px] text-[#64748B] font-mono mt-0.5">
              {healthScore > 75 ? "Optimal throughput" : healthScore > 40 ? "Mesh failover active" : "Emergency store mode"}
            </div>
          </div>
          <div className="w-full bg-[#0A0A0B] h-1.5 rounded-sm overflow-hidden border border-[#262629]">
            <div
              className={`h-full ${
                healthScore > 75 ? "bg-[#10B981]" : healthScore > 40 ? "bg-[#F59E0B]" : "bg-[#EF4444]"
              }`}
              style={{ width: `${healthScore}%` }}
            />
          </div>
        </div>

        {/* Stat 2: Active Field Nodes */}
        <div className="bg-[#141416] border border-[#262629] rounded-sm p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold text-[#94A3B8] uppercase tracking-widest">
              Field Nodes Connected
            </span>
            <Radio className="w-3.5 h-3.5 text-[#3B82F6]" />
          </div>
          <div className="my-2">
            <div className="text-2xl font-mono font-bold text-white">
              <span className="text-[#10B981]">0{onlineCount}</span>
              <span className="text-[#64748B] text-lg"> / 0{nodes.length}</span>
            </div>
            <div className="text-[10px] text-[#64748B] font-mono mt-0.5">
              {nodes.length - onlineCount > 0
                ? `${nodes.length - onlineCount} node(s) isolated or down`
                : "Full cluster online"}
            </div>
          </div>
          <div className="text-[10px] font-mono text-[#3B82F6] uppercase">
            915MHz LoRa + Wi-Fi Relay
          </div>
        </div>

        {/* Stat 3: Total Packets Logged */}
        <div className="bg-[#141416] border border-[#262629] rounded-sm p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold text-[#94A3B8] uppercase tracking-widest">
              Packets Processed
            </span>
            <Send className="w-3.5 h-3.5 text-[#10B981]" />
          </div>
          <div className="my-2">
            <div className="text-2xl font-mono font-bold text-white">
              {messages.length}
            </div>
            <div className="text-[10px] text-[#64748B] font-mono mt-0.5">
              {queuedCount > 0 ? `${queuedCount} in offline buffer` : "100% delivered to gateway"}
            </div>
          </div>
          <div className="text-[10px] font-mono text-[#10B981] uppercase">
            HMAC-SHA256 Verified
          </div>
        </div>

        {/* Stat 4: Active Alerts & Faults */}
        <div className="bg-[#141416] border border-[#262629] rounded-sm p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold text-[#94A3B8] uppercase tracking-widest">
              Active Faults & Alerts
            </span>
            <AlertTriangle className="w-3.5 h-3.5 text-[#F59E0B]" />
          </div>
          <div className="my-2">
            <div className={`text-2xl font-mono font-bold ${criticalAlerts.length > 0 ? "text-[#EF4444]" : "text-white"}`}>
              0{alerts.length}
            </div>
            <div className="text-[10px] text-[#64748B] font-mono mt-0.5">
              {criticalAlerts.length > 0 ? `${criticalAlerts.length} critical priority` : "Baseline nominal"}
            </div>
          </div>
          <div className="text-[10px] font-mono text-[#94A3B8] uppercase">
            Auto-triage enabled
          </div>
        </div>

      </div>

      {/* Row 3: Bento Grid Split (Quick Controls & Dispatch on Left, Live Node Status Table on Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* Left Column: Fault Injection & Dispatcher (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          
          {/* Bento Box: Fault Injection Buttons */}
          <div className="bg-[#141416] border border-[#262629] rounded-sm p-4">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#262629]/70">
              <div className="flex items-center gap-2">
                <Zap className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span className="text-[11px] font-mono font-bold tracking-widest text-[#94A3B8] uppercase">
                  Fault Simulation Triggers
                </span>
              </div>
              <button
                onClick={() => onNavigateTo("simulator")}
                className="text-[10px] font-mono text-[#3B82F6] hover:underline uppercase cursor-pointer"
              >
                All Scenarios &rarr;
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleToggleNode("Node-01", nodes.find(n => n.id === "Node-01")?.status || "ONLINE")}
                className={`p-2.5 rounded-sm border text-xs font-mono font-bold transition-colors cursor-pointer text-left ${
                  nodes.find(n => n.id === "Node-01")?.status === "ONLINE"
                    ? "bg-[#0A0A0B] hover:bg-[#EF4444]/10 border-[#262629] text-[#E2E8F0] hover:text-[#EF4444] hover:border-[#EF4444]/40"
                    : "bg-[#EF4444]/20 border-[#EF4444] text-[#EF4444]"
                }`}
              >
                <div className="flex justify-between items-center text-[10px]">
                  <span>Node-01</span>
                  <span>{nodes.find(n => n.id === "Node-01")?.status === "ONLINE" ? "ONLINE" : "DOWN"}</span>
                </div>
                <div className="text-[9px] text-[#64748B] mt-1 font-normal">
                  {nodes.find(n => n.id === "Node-01")?.status === "ONLINE" ? "Toggle Cut" : "Restore Node"}
                </div>
              </button>

              <button
                onClick={handleToggleGateway}
                className={`p-2.5 rounded-sm border text-xs font-mono font-bold transition-colors cursor-pointer text-left ${
                  gateway?.status === "ONLINE"
                    ? "bg-[#0A0A0B] hover:bg-[#EF4444]/10 border-[#262629] text-[#E2E8F0] hover:text-[#EF4444] hover:border-[#EF4444]/40"
                    : "bg-[#EF4444]/20 border-[#EF4444] text-[#EF4444]"
                }`}
              >
                <div className="flex justify-between items-center text-[10px]">
                  <span>Gateway-01</span>
                  <span>{gateway?.status === "ONLINE" ? "ONLINE" : "DOWN"}</span>
                </div>
                <div className="text-[9px] text-[#64748B] mt-1 font-normal">
                  {gateway?.status === "ONLINE" ? "Sever Power" : "Restore Hub"}
                </div>
              </button>

              <button
                onClick={handleToggleInternet}
                className={`p-2.5 rounded-sm border text-xs font-mono font-bold transition-colors cursor-pointer text-left ${
                  gateway?.is_internet_available
                    ? "bg-[#0A0A0B] hover:bg-[#F59E0B]/10 border-[#262629] text-[#E2E8F0] hover:text-[#F59E0B] hover:border-[#F59E0B]/40"
                    : "bg-[#F59E0B]/20 border-[#F59E0B] text-[#F59E0B]"
                }`}
              >
                <div className="flex justify-between items-center text-[10px]">
                  <span>Fiber WAN</span>
                  <span>{gateway?.is_internet_available ? "ACTIVE" : "SEVERED"}</span>
                </div>
                <div className="text-[9px] text-[#64748B] mt-1 font-normal">
                  {gateway?.is_internet_available ? "Cut Fiber" : "Restore WAN"}
                </div>
              </button>

              <button
                onClick={() => handleToggleNode("Node-02", nodes.find(n => n.id === "Node-02")?.status || "ONLINE")}
                className={`p-2.5 rounded-sm border text-xs font-mono font-bold transition-colors cursor-pointer text-left ${
                  nodes.find(n => n.id === "Node-02")?.status === "ONLINE"
                    ? "bg-[#0A0A0B] hover:bg-[#EF4444]/10 border-[#262629] text-[#E2E8F0] hover:text-[#EF4444] hover:border-[#EF4444]/40"
                    : "bg-[#EF4444]/20 border-[#EF4444] text-[#EF4444]"
                }`}
              >
                <div className="flex justify-between items-center text-[10px]">
                  <span>Node-02 Relay</span>
                  <span>{nodes.find(n => n.id === "Node-02")?.status === "ONLINE" ? "ONLINE" : "DOWN"}</span>
                </div>
                <div className="text-[9px] text-[#64748B] mt-1 font-normal">
                  {nodes.find(n => n.id === "Node-02")?.status === "ONLINE" ? "Drop Relay" : "Restore Relay"}
                </div>
              </button>
            </div>
          </div>

          {/* Bento Box: Field Packet Transmit */}
          <div className="bg-[#141416] border border-[#262629] rounded-sm p-4">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#262629]/70">
              <div className="flex items-center gap-2">
                <Send className="w-3.5 h-3.5 text-[#10B981]" />
                <span className="text-[11px] font-mono font-bold tracking-widest text-[#94A3B8] uppercase">
                  Transmit Field Packet
                </span>
              </div>
              <span className="text-[9px] font-mono text-[#10B981] px-1.5 py-0.2 rounded-sm bg-[#10B981]/10 border border-[#10B981]/30">
                AES-GCM
              </span>
            </div>

            <form onSubmit={handleQuickSend} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[9px] font-mono text-[#64748B] uppercase mb-1">Origin Node</label>
                  <select
                    value={quickSender}
                    onChange={(e) => setQuickSender(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-[#0A0A0B] border border-[#262629] rounded-sm text-xs font-mono text-[#E2E8F0] focus:outline-none focus:border-[#10B981]"
                  >
                    {nodes.map(n => (
                      <option key={n.id} value={n.id}>
                        {n.id} ({n.status})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[9px] font-mono text-[#64748B] uppercase mb-1">Priority</label>
                  <select
                    value={quickPriority}
                    onChange={(e: any) => setQuickPriority(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-[#0A0A0B] border border-[#262629] rounded-sm text-xs font-mono text-[#E2E8F0] focus:outline-none focus:border-[#10B981]"
                  >
                    <option value="NORMAL">NORMAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="EMERGENCY">EMERGENCY</option>
                    <option value="LOW">LOW</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[9px] font-mono text-[#64748B] uppercase mb-1">Payload / Text</label>
                <input
                  type="text"
                  value={quickMsg}
                  onChange={(e) => setQuickMsg(e.target.value)}
                  placeholder="Telemetry report or observation..."
                  className="w-full px-3 py-1.5 bg-[#0A0A0B] border border-[#262629] rounded-sm text-xs text-[#E2E8F0] placeholder-[#64748B] focus:outline-none focus:border-[#10B981] font-mono"
                />
              </div>

              <button
                type="submit"
                disabled={sending || !quickMsg.trim()}
                className="w-full py-2 bg-[#10B981]/10 hover:bg-[#10B981]/20 border border-[#10B981]/40 text-[#10B981] rounded-sm text-xs font-mono font-bold uppercase transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{sending ? "Routing..." : "Dispatch Packet"}</span>
              </button>
            </form>
          </div>

        </div>

        {/* Right Column: Live Nodes Table & Incident Feed (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          
          {/* Bento Table: Live Field Nodes */}
          <div className="bg-[#141416] border border-[#262629] rounded-sm p-4">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#262629]/70">
              <div className="flex items-center gap-2">
                <Radio className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span className="text-[11px] font-mono font-bold tracking-widest text-[#94A3B8] uppercase">
                  Connected Node Fleet Status
                </span>
              </div>
              <button
                onClick={() => onNavigateTo("nodes")}
                className="text-[10px] font-mono text-[#3B82F6] hover:underline uppercase cursor-pointer"
              >
                Telemetry Diagnostics &rarr;
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="text-[#64748B] border-b border-[#262629]">
                    <th className="pb-2 font-normal text-[10px] uppercase">Node</th>
                    <th className="pb-2 font-normal text-[10px] uppercase">Status</th>
                    <th className="pb-2 font-normal text-[10px] uppercase">Link Medium</th>
                    <th className="pb-2 font-normal text-[10px] uppercase">Battery</th>
                    <th className="pb-2 font-normal text-[10px] uppercase">RSSI</th>
                    <th className="pb-2 font-normal text-[10px] uppercase">Local Buffer</th>
                    <th className="pb-2 font-normal text-[10px] uppercase text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#262629]/50">
                  {nodes.map((node) => {
                    const isOnline = node.status === "ONLINE";
                    return (
                      <tr key={node.id} className="hover:bg-[#1A1A1D] transition-colors">
                        <td className="py-2.5 font-bold text-white">
                          <div className="flex items-center gap-1.5">
                            <span>{node.id}</span>
                            <span className="text-[10px] text-[#64748B] font-normal hidden sm:inline">
                              ({node.node_name.split(' ')[0]})
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5">
                          <span className={`px-1.5 py-0.5 text-[9px] font-bold rounded-sm border ${
                            isOnline
                              ? "bg-[#10B981]/10 border-[#10B981]/30 text-[#10B981]"
                              : "bg-[#EF4444]/10 border-[#EF4444]/30 text-[#EF4444]"
                          }`}>
                            {node.status}
                          </span>
                        </td>
                        <td className="py-2.5 text-[#E2E8F0]">
                          <span className="px-1.5 py-0.5 rounded-sm bg-[#0A0A0B] border border-[#262629] text-[10px]">
                            {node.connection_type}
                          </span>
                        </td>
                        <td className="py-2.5">
                          <span className={node.battery > 50 ? "text-[#10B981]" : node.battery > 20 ? "text-[#F59E0B]" : "text-[#EF4444]"}>
                            {node.battery}%
                          </span>
                        </td>
                        <td className="py-2.5 text-[#94A3B8]">
                          {node.signal_strength} dBm
                        </td>
                        <td className="py-2.5">
                          {(node.local_queue?.length || 0) > 0 ? (
                            <span className="px-1.5 py-0.5 rounded-sm bg-[#F59E0B]/20 border border-[#F59E0B]/40 text-[#F59E0B] font-bold text-[10px]">
                              {node.local_queue?.length} msgs
                            </span>
                          ) : (
                            <span className="text-[#64748B]">0</span>
                          )}
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            onClick={() => handleToggleNode(node.id, node.status)}
                            className="text-[10px] px-2 py-1 bg-[#262629] hover:bg-[#3F3F46] border border-[#3F3F46] rounded-sm text-[#E2E8F0] hover:text-white transition-colors cursor-pointer"
                          >
                            Toggle
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bento Feed: Transmission Traffic & Incident Stream */}
          <div className="bg-[#141416] border border-[#262629] rounded-sm p-4">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#262629]/70">
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span className="text-[11px] font-mono font-bold tracking-widest text-[#94A3B8] uppercase">
                  Recent Transmission & Incident Log
                </span>
              </div>
              <button
                onClick={() => onNavigateTo("messages")}
                className="text-[10px] font-mono text-[#3B82F6] hover:underline uppercase cursor-pointer"
              >
                All Messages &rarr;
              </button>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {messages.slice(0, 4).map((msg) => {
                const isEmergency = msg.priority === "EMERGENCY";
                const isHigh = msg.priority === "HIGH";
                return (
                  <div
                    key={msg.id}
                    className={`p-2.5 rounded-sm border text-xs font-mono ${
                      isEmergency
                        ? "border-l-2 border-l-[#EF4444] bg-[#EF4444]/5 border-[#262629]"
                        : isHigh
                        ? "border-l-2 border-l-[#F59E0B] bg-[#F59E0B]/5 border-[#262629]"
                        : "border-l-2 border-l-[#3B82F6] bg-[#0A0A0B] border-[#262629]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className={`px-1.5 py-0.2 rounded-sm text-[9px] font-bold ${
                          isEmergency ? "bg-[#EF4444]/20 text-[#EF4444]" :
                          isHigh ? "bg-[#F59E0B]/20 text-[#F59E0B]" :
                          "bg-[#3B82F6]/20 text-[#3B82F6]"
                        }`}>
                          {msg.priority}
                        </span>
                        <span className="font-bold text-white">{msg.sender_id}</span>
                        <span className="text-[#64748B]">&rarr;</span>
                        <span className="text-[#94A3B8]">{msg.receiver_id}</span>
                      </div>
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-sm border ${
                        msg.delivery_status === "DELIVERED"
                          ? "bg-[#10B981]/10 border-[#10B981]/30 text-[#10B981]"
                          : "bg-[#F59E0B]/10 border-[#F59E0B]/30 text-[#F59E0B]"
                      }`}>
                        {msg.delivery_status}
                      </span>
                    </div>

                    <p className="text-[#E2E8F0] text-xs mt-1.5 font-sans">
                      {msg.message}
                    </p>

                    <div className="text-[9px] text-[#64748B] flex items-center justify-between pt-1 mt-1 border-t border-[#262629]/50">
                      <span className="truncate max-w-xs text-[#3B82F6]">
                        Route: {msg.path_taken || "Flash Queued (Offline Node)"}
                      </span>
                      <span>{new Date(msg.timestamp).toLocaleTimeString()}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
