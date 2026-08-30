import React, { useState } from "react";
import {
  Radio, Battery, Wifi, WifiOff, MapPin, Activity,
  Clock, Shield, Cpu, RefreshCw, AlertCircle, HardDrive,
  Sliders, Search, Filter, CheckCircle2, ChevronRight, X
} from "lucide-react";
import { NodeItem, TelemetryRecord } from "../types";
import { triggerFailure, triggerRestore } from "../services/api";

interface NodeMonitoringPageProps {
  nodes: NodeItem[];
  telemetryHistory: TelemetryRecord[];
  onRefresh: () => void;
}

export const NodeMonitoringPage: React.FC<NodeMonitoringPageProps> = ({
  nodes,
  telemetryHistory,
  onRefresh
}) => {
  const [selectedNode, setSelectedNode] = useState<NodeItem | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const filteredNodes = nodes.filter((n) => {
    const matchesSearch =
      n.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.node_name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === "ALL" || n.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleToggleStatus = async (node: NodeItem) => {
    if (node.status === "ONLINE") {
      await triggerFailure("NODE", node.id, "Manual state toggle from Node Monitor");
    } else {
      await triggerRestore("NODE", node.id);
    }
  };

  const getRecentTelemetry = (nodeId: string) => {
    return telemetryHistory.filter(t => t.node_id === nodeId).slice(0, 8);
  };

  return (
    <div className="space-y-4">
      {/* Bento Header with Search and Stats */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#141416] border border-[#262629] rounded-sm p-4">
        <div>
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-[#10B981]" />
            <h2 className="text-xs font-mono font-bold tracking-widest text-white uppercase">
              Field Node Telemetry & Diagnostics
            </h2>
          </div>
          <p className="text-[11px] text-[#94A3B8] font-mono mt-0.5">
            Monitor sensor state, battery health, RF signal RSSI, and local Store-and-Forward queues.
          </p>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-52">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              placeholder="Filter node ID or name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-[#0A0A0B] border border-[#262629] rounded-sm text-xs font-mono text-[#E2E8F0] placeholder-[#64748B] focus:outline-none focus:border-[#10B981]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-[#0A0A0B] border border-[#262629] rounded-sm text-xs font-mono text-[#E2E8F0] focus:outline-none focus:border-[#10B981] uppercase"
          >
            <option value="ALL">ALL STATUS</option>
            <option value="ONLINE">ONLINE ONLY</option>
            <option value="OFFLINE">OFFLINE ONLY</option>
          </select>

          <button
            onClick={onRefresh}
            className="p-2 bg-[#0A0A0B] hover:bg-[#262629] border border-[#262629] rounded-sm text-[#94A3B8] hover:text-[#10B981] transition-colors cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Nodes Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredNodes.map((node) => {
          const isOnline = node.status === "ONLINE";

          return (
            <div
              key={node.id}
              className={`bg-[#141416] border rounded-sm p-4 transition-all relative flex flex-col justify-between ${
                isOnline
                  ? "border-[#262629] hover:border-[#3F3F46]"
                  : "border-[#EF4444]/40 bg-[#EF4444]/5"
              }`}
            >
              <div>
                {/* Node Card Header */}
                <div className="flex items-start justify-between pb-3 border-b border-[#262629]/70 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-9 h-9 rounded-sm flex items-center justify-center font-mono font-bold text-xs ${
                      isOnline
                        ? "bg-[#10B981]/10 border border-[#10B981]/30 text-[#10B981]"
                        : "bg-[#EF4444]/10 border border-[#EF4444]/30 text-[#EF4444]"
                    }`}>
                      {node.id.replace("Node-", "N")}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white font-mono flex items-center gap-2">
                        <span>{node.id}</span>
                        <span className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded-sm text-[9px] font-bold border ${
                          isOnline
                            ? "bg-[#10B981]/10 text-[#10B981] border-[#10B981]/30"
                            : "bg-[#EF4444]/10 text-[#EF4444] border-[#EF4444]/30"
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? "bg-[#10B981]" : "bg-[#EF4444]"}`} />
                          {node.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#64748B] truncate max-w-[150px]">
                        {node.node_name}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleToggleStatus(node)}
                    className={`text-[10px] font-mono px-2 py-1 rounded-sm border transition-colors cursor-pointer ${
                      isOnline
                        ? "bg-[#0A0A0B] hover:bg-[#EF4444]/20 border-[#262629] text-[#94A3B8] hover:text-[#EF4444]"
                        : "bg-[#10B981]/10 hover:bg-[#10B981]/20 border-[#10B981]/40 text-[#10B981]"
                    }`}
                  >
                    {isOnline ? "Simulate Cut" : "Restore"}
                  </button>
                </div>

                {/* Key Metrics Grid */}
                <div className="grid grid-cols-2 gap-2 mb-3 text-xs font-mono">
                  <div className="bg-[#0A0A0B] p-2 rounded-sm border border-[#262629]">
                    <div className="text-[10px] text-[#64748B] flex items-center justify-between uppercase">
                      <span>Battery</span>
                      <Battery className="w-3 h-3 text-[#10B981]" />
                    </div>
                    <div className="text-xs font-bold text-[#E2E8F0] mt-1">
                      {node.battery}%
                      <span className="text-[10px] text-[#64748B] font-normal ml-1">
                        ({node.battery_voltage}V)
                      </span>
                    </div>
                  </div>

                  <div className="bg-[#0A0A0B] p-2 rounded-sm border border-[#262629]">
                    <div className="text-[10px] text-[#64748B] flex items-center justify-between uppercase">
                      <span>Signal RSSI</span>
                      <Wifi className="w-3 h-3 text-[#3B82F6]" />
                    </div>
                    <div className="text-xs font-bold text-[#E2E8F0] mt-1">
                      {node.signal_strength} dBm
                    </div>
                  </div>

                  <div className="bg-[#0A0A0B] p-2 rounded-sm border border-[#262629]">
                    <div className="text-[10px] text-[#64748B] flex items-center justify-between uppercase">
                      <span>Connection</span>
                      <Cpu className="w-3 h-3 text-[#3B82F6]" />
                    </div>
                    <div className="text-[11px] font-bold text-[#E2E8F0] mt-1 truncate">
                      {node.connection_type}
                    </div>
                  </div>

                  <div className="bg-[#0A0A0B] p-2 rounded-sm border border-[#262629]">
                    <div className="text-[10px] text-[#64748B] flex items-center justify-between uppercase">
                      <span>Local Buffer</span>
                      <HardDrive className="w-3 h-3 text-[#F59E0B]" />
                    </div>
                    <div className={`text-xs font-bold mt-1 ${
                      (node.local_queue?.length || 0) > 0 ? "text-[#F59E0B]" : "text-[#64748B]"
                    }`}>
                      {node.local_queue?.length || 0} queued
                    </div>
                  </div>
                </div>

                {/* GPS Coordinates & Firmware */}
                <div className="space-y-1 text-[10px] font-mono text-[#94A3B8] bg-[#0A0A0B] p-2 rounded-sm border border-[#262629]">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-[#64748B]">
                      <MapPin className="w-3 h-3 text-[#10B981]" />
                      GPS:
                    </span>
                    <span className="text-white font-bold">
                      {node.latitude.toFixed(4)}, {node.longitude.toFixed(4)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-[#64748B]">
                      <Clock className="w-3 h-3 text-[#64748B]" />
                      Last Seen:
                    </span>
                    <span className="text-[#94A3B8]">
                      {new Date(node.last_seen).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <button
                onClick={() => setSelectedNode(node)}
                className="mt-3 w-full py-1.5 bg-[#0A0A0B] hover:bg-[#262629] border border-[#262629] rounded-sm text-xs font-mono text-[#10B981] flex items-center justify-center gap-1.5 transition-colors cursor-pointer uppercase font-bold text-[10px]"
              >
                <span>Inspect Granular Telemetry</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Detailed Telemetry Modal */}
      {selectedNode && (
        <div className="fixed inset-0 z-50 bg-[#0A0A0B]/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#141416] border border-[#262629] rounded-sm max-w-2xl w-full p-5 shadow-2xl space-y-4 font-mono">
            <div className="flex items-start justify-between pb-3 border-b border-[#262629]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-sm bg-[#10B981]/10 border border-[#10B981]/30 text-[#10B981] font-mono font-bold flex items-center justify-center text-xs">
                  {selectedNode.id.replace("Node-", "N")}
                </div>
                <div>
                  <h3 className="text-xs font-bold font-mono text-white flex items-center gap-2 uppercase tracking-wide">
                    <span>{selectedNode.id} Detailed Diagnostics</span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded-sm bg-[#0A0A0B] border border-[#262629] text-[#94A3B8]">
                      {selectedNode.firmware_version}
                    </span>
                  </h3>
                  <p className="text-[10px] text-[#64748B] font-mono">
                    {selectedNode.node_name} • Assigned Gateway: {selectedNode.assigned_gateway_id}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedNode(null)}
                className="p-1 text-[#94A3B8] hover:text-white rounded-sm hover:bg-[#262629] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Sensor Diagnostics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
              <div className="bg-[#0A0A0B] p-2.5 rounded-sm border border-[#262629]">
                <span className="text-[#64748B] text-[9px] uppercase">Temp Sensor</span>
                <div className="text-sm font-bold text-white mt-0.5">22.4 °C</div>
              </div>
              <div className="bg-[#0A0A0B] p-2.5 rounded-sm border border-[#262629]">
                <span className="text-[#64748B] text-[9px] uppercase">Humidity</span>
                <div className="text-sm font-bold text-white mt-0.5">48.2 %</div>
              </div>
              <div className="bg-[#0A0A0B] p-2.5 rounded-sm border border-[#262629]">
                <span className="text-[#64748B] text-[9px] uppercase">Barometric</span>
                <div className="text-sm font-bold text-white mt-0.5">1013.2 hPa</div>
              </div>
              <div className="bg-[#0A0A0B] p-2.5 rounded-sm border border-[#262629]">
                <span className="text-[#64748B] text-[9px] uppercase">Tx Power</span>
                <div className="text-sm font-bold text-[#10B981] mt-0.5">14 dBm (25mW)</div>
              </div>
            </div>

            {/* Telemetry Log History */}
            <div>
              <div className="text-[10px] font-mono font-bold text-[#94A3B8] uppercase mb-2 flex items-center justify-between">
                <span>Recent Telemetry Snapshots</span>
                <span className="text-[9px] text-[#64748B] font-normal">Auto-sampled every 2.5s</span>
              </div>
              <div className="bg-[#0A0A0B] border border-[#262629] rounded-sm max-h-48 overflow-y-auto font-mono text-[10px]">
                <table className="w-full text-left">
                  <thead className="border-b border-[#262629] text-[#64748B] bg-[#141416]">
                    <tr>
                      <th className="p-2">TIME</th>
                      <th className="p-2">BATTERY</th>
                      <th className="p-2">RSSI</th>
                      <th className="p-2">GPS LAT/LON</th>
                      <th className="p-2 text-right">UPTIME</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#262629]/50">
                    {getRecentTelemetry(selectedNode.id).map((t, idx) => (
                      <tr key={idx} className="hover:bg-[#141416]/50">
                        <td className="p-2 text-[#94A3B8]">{new Date(t.timestamp).toLocaleTimeString()}</td>
                        <td className="p-2 text-[#10B981]">{t.battery_pct}% ({t.battery_voltage}V)</td>
                        <td className="p-2 text-[#E2E8F0]">{t.signal_rssi} dBm</td>
                        <td className="p-2 text-[#94A3B8]">{t.gps_lat?.toFixed(5)}, {t.gps_lon?.toFixed(5)}</td>
                        <td className="p-2 text-right text-[#94A3B8]">{t.uptime_seconds}s</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setSelectedNode(null)}
                className="px-3 py-1.5 bg-[#262629] hover:bg-[#3F3F46] text-white rounded-sm text-xs font-mono cursor-pointer uppercase font-bold text-[10px]"
              >
                Close Diagnostics
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
