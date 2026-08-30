import React, { useState, useEffect } from "react";
import {
  GitFork, Radio, Server, Wifi, WifiOff, Globe,
  Shield, Activity, ArrowRight, Zap, RefreshCw, Layers
} from "lucide-react";
import { NodeItem, GatewayItem, RouteCandidate } from "../types";
import { fetchRoutes } from "../services/api";

interface TopologyPageProps {
  nodes: NodeItem[];
  gateway: GatewayItem | null;
  links: Record<string, boolean>;
  onRefresh: () => void;
}

export const TopologyPage: React.FC<TopologyPageProps> = ({
  nodes,
  gateway,
  links,
  onRefresh
}) => {
  const [selectedNodeId, setSelectedNodeId] = useState<string>("Node-01");
  const [routesData, setRoutesData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const loadRoutes = async () => {
    setLoading(true);
    try {
      const data = await fetchRoutes();
      setRoutesData(data);
    } catch (err) {
      console.error("Error loading routes:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoutes();
  }, [nodes, gateway, links]);

  const activeDecision = routesData?.routes?.find((r: any) => r.source_id === selectedNodeId)?.decision;
  const selectedNode = nodes.find(n => n.id === selectedNodeId);

  // Visual layout coordinates for SVG diagram
  const nodeCoords: Record<string, { x: number; y: number }> = {
    "Node-01": { x: 90, y: 80 },
    "Node-02": { x: 90, y: 170 },
    "Node-03": { x: 90, y: 260 },
    "Node-04": { x: 90, y: 350 },
    "Node-05": { x: 90, y: 440 },
    "Relay-Mesh": { x: 260, y: 260 },
    "Gateway-01": { x: 440, y: 260 },
    "Command-Server": { x: 620, y: 260 }
  };

  return (
    <div className="space-y-4">
      {/* Bento Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#141416] border border-[#262629] rounded-sm p-4">
        <div>
          <div className="flex items-center gap-2">
            <GitFork className="w-4 h-4 text-[#10B981]" />
            <h2 className="text-xs font-mono font-bold tracking-widest text-white uppercase">
              Dynamic Multi-Path Topology Map
            </h2>
          </div>
          <p className="text-[11px] text-[#94A3B8] font-mono mt-0.5">
            Real-time visualization of RF links, mesh routing paths, and multi-factor score breakdown.
          </p>
        </div>

        <button
          onClick={loadRoutes}
          className="px-3 py-1.5 bg-[#0A0A0B] hover:bg-[#262629] border border-[#262629] rounded-sm text-xs font-mono text-[#10B981] flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span className="uppercase font-bold text-[10px]">Recalculate Routes</span>
        </button>
      </div>

      {/* Main Grid: SVG Topology Graph + Route Analysis Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* SVG Interactive Graph (7 cols) */}
        <div className="lg:col-span-7 bg-[#141416] border border-[#262629] rounded-sm p-4 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between pb-3 mb-2 border-b border-[#262629]/70">
            <span className="text-[11px] font-mono font-bold tracking-widest text-[#94A3B8] uppercase">Network Graph View</span>
            <div className="flex items-center gap-3 text-[10px] font-mono text-[#94A3B8]">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-0.5 bg-[#3B82F6] inline-block" /> Wi-Fi / Direct
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-0.5 bg-[#10B981] border-dashed inline-block" /> LoRa Mesh
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-0.5 bg-[#EF4444] inline-block" /> Severed Link
              </span>
            </div>
          </div>

          {/* SVG Diagram Canvas */}
          <div className="relative w-full overflow-x-auto bg-[#0A0A0B] rounded-sm border border-[#262629] p-2">
            <svg viewBox="0 0 720 520" className="w-full h-auto min-w-[550px] font-mono">
              <defs>
                {/* Glow Filter */}
                <filter id="glow-emerald" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>

              {/* Background Link Lines */}
              {/* Node-01 to Gateway */}
              <line
                x1="120" y1="80" x2="410" y2="260"
                stroke={links["Node-01->Gateway-01"] !== false ? "#3B82F6" : "#EF4444"}
                strokeWidth={links["Node-01->Gateway-01"] !== false ? "2" : "1.5"}
                strokeDasharray={links["Node-01->Gateway-01"] !== false ? "none" : "4 4"}
                opacity={selectedNodeId === "Node-01" ? "1" : "0.35"}
              />

              {/* Node-02 to Gateway */}
              <line
                x1="120" y1="170" x2="410" y2="260"
                stroke={links["Node-02->Gateway-01"] !== false ? "#10B981" : "#EF4444"}
                strokeWidth="2"
                strokeDasharray="6 3"
                opacity={selectedNodeId === "Node-02" ? "1" : "0.35"}
              />

              {/* Node-03 to Gateway */}
              <line
                x1="120" y1="260" x2="410" y2="260"
                stroke={links["Node-03->Gateway-01"] !== false ? "#3B82F6" : "#EF4444"}
                strokeWidth="2"
                opacity={selectedNodeId === "Node-03" ? "1" : "0.35"}
              />

              {/* Node-04 to Gateway */}
              <line
                x1="120" y1="350" x2="410" y2="260"
                stroke={links["Node-04->Gateway-01"] !== false ? "#10B981" : "#EF4444"}
                strokeWidth="2"
                strokeDasharray="6 3"
                opacity={selectedNodeId === "Node-04" ? "1" : "0.35"}
              />

              {/* Node-05 to Gateway */}
              <line
                x1="120" y1="440" x2="410" y2="260"
                stroke={links["Node-05->Gateway-01"] !== false ? "#3B82F6" : "#EF4444"}
                strokeWidth="2"
                opacity={selectedNodeId === "Node-05" ? "1" : "0.35"}
              />

              {/* Inter-Node Mesh Relay Links */}
              <line
                x1="120" y1="80" x2="120" y2="170"
                stroke={links["Node-01->Node-02"] !== false ? "#10B981" : "#EF4444"}
                strokeWidth="1.5"
                strokeDasharray="3 3"
                opacity="0.6"
              />
              <line
                x1="120" y1="170" x2="120" y2="260"
                stroke={links["Node-02->Node-03"] !== false ? "#10B981" : "#EF4444"}
                strokeWidth="1.5"
                strokeDasharray="3 3"
                opacity="0.6"
              />
              <line
                x1="120" y1="260" x2="120" y2="350"
                stroke={links["Node-03->Node-04"] !== false ? "#10B981" : "#EF4444"}
                strokeWidth="1.5"
                strokeDasharray="3 3"
                opacity="0.6"
              />

              {/* Gateway to Server Backhaul */}
              <line
                x1="470" y1="260" x2="590" y2="260"
                stroke={gateway?.status === "ONLINE" ? (gateway?.is_internet_available ? "#10B981" : "#F59E0B") : "#EF4444"}
                strokeWidth="3"
                strokeDasharray={gateway?.is_internet_available ? "none" : "6 4"}
              />

              {/* Nodes Elements */}
              {nodes.map((node) => {
                const coord = nodeCoords[node.id];
                const isSelected = selectedNodeId === node.id;
                const isOnline = node.status === "ONLINE";

                return (
                  <g
                    key={node.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedNodeId(node.id)}
                  >
                    <circle
                      cx={coord.x}
                      cy={coord.y}
                      r={isSelected ? "26" : "22"}
                      fill={isSelected ? "#10B981" : "#141416"}
                      fillOpacity={isSelected ? "0.2" : "1"}
                      stroke={isSelected ? "#10B981" : isOnline ? "#262629" : "#EF4444"}
                      strokeWidth={isSelected ? "2.5" : "1.5"}
                      filter={isSelected ? "url(#glow-emerald)" : undefined}
                    />
                    <text
                      x={coord.x}
                      y={coord.y + 4}
                      textAnchor="middle"
                      fill={isOnline ? "#E2E8F0" : "#EF4444"}
                      fontSize="10"
                      fontWeight="bold"
                    >
                      {node.id.replace("Node-", "N")}
                    </text>
                    <text
                      x={coord.x + 36}
                      y={coord.y + 4}
                      fill="#94A3B8"
                      fontSize="9"
                    >
                      {node.id} ({node.signal_strength}dBm)
                    </text>
                  </g>
                );
              })}

              {/* Gateway Element */}
              <g transform="translate(440, 260)">
                <rect
                  x="-35"
                  y="-25"
                  width="70"
                  height="50"
                  rx="4"
                  fill="#141416"
                  stroke={gateway?.status === "ONLINE" ? "#3B82F6" : "#EF4444"}
                  strokeWidth="2"
                />
                <text x="0" y="-4" textAnchor="middle" fill="#3B82F6" fontSize="10" fontWeight="bold">
                  GATEWAY
                </text>
                <text x="0" y="12" textAnchor="middle" fill={gateway?.status === "ONLINE" ? "#10B981" : "#EF4444"} fontSize="8">
                  {gateway?.status}
                </text>
              </g>

              {/* Cloud / Command Server Element */}
              <g transform="translate(620, 260)">
                <rect
                  x="-32"
                  y="-25"
                  width="64"
                  height="50"
                  rx="4"
                  fill="#141416"
                  stroke="#10B981"
                  strokeWidth="2"
                />
                <text x="0" y="-4" textAnchor="middle" fill="#10B981" fontSize="9" fontWeight="bold">
                  DASHBOARD
                </text>
                <text x="0" y="12" textAnchor="middle" fill="#10B981" fontSize="8">
                  HOST
                </text>
              </g>
            </svg>
          </div>

          <div className="pt-3 border-t border-[#262629] text-[11px] font-mono text-[#94A3B8] flex items-center justify-between">
            <span>Click any node in graph to evaluate dynamic multi-path formula</span>
            <span className="text-[#10B981] font-bold">Focus: {selectedNodeId}</span>
          </div>
        </div>

        {/* Dynamic Route Formula & Decision Breakdown (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          
          {/* Selected Route Score Card */}
          <div className="bg-[#141416] border border-[#262629] rounded-sm p-4">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#262629]/70">
              <div className="flex items-center gap-2">
                <Shield className="w-3.5 h-3.5 text-[#10B981]" />
                <span className="text-[11px] font-mono font-bold tracking-widest text-[#94A3B8] uppercase">
                  {selectedNodeId} Route Analysis
                </span>
              </div>
              <span className={`px-2 py-0.5 rounded-sm text-[9px] font-mono font-bold border ${
                activeDecision?.status === "ACTIVE"
                  ? "bg-[#10B981]/10 text-[#10B981] border-[#10B981]/30"
                  : "bg-[#F59E0B]/10 text-[#F59E0B] border-[#F59E0B]/30"
              }`}>
                {activeDecision?.status || "CALCULATING"}
              </span>
            </div>

            {/* Selected Route Highlights */}
            {activeDecision?.selected_route ? (
              <div className="space-y-3">
                <div className="bg-[#0A0A0B] p-3 rounded-sm border border-[#262629]">
                  <div className="text-[10px] font-mono text-[#64748B] uppercase">Selected Optimal Path</div>
                  <div className="text-xs font-mono font-bold text-[#10B981] mt-1">
                    {activeDecision.selected_route.hops.join("  ➔  ")}
                  </div>
                  <div className="text-[11px] font-mono text-[#94A3B8] mt-1">
                    Medium: {activeDecision.selected_route.medium}
                  </div>
                </div>

                {/* Score Dial */}
                <div className="flex items-center justify-between bg-[#0A0A0B] p-3 rounded-sm border border-[#262629]">
                  <div>
                    <div className="text-[10px] font-mono text-[#64748B] uppercase">Dynamic Path Score</div>
                    <div className="text-2xl font-bold font-mono text-[#10B981] mt-0.5">
                      {activeDecision.selected_route.score} <span className="text-xs text-[#64748B]">/ 100</span>
                    </div>
                  </div>
                  <div className="text-right text-[11px] font-mono text-[#94A3B8]">
                    <div>Latency: {activeDecision.selected_route.latency_ms}ms</div>
                    <div>Hops: {activeDecision.selected_route.hop_count}</div>
                  </div>
                </div>

                {/* Formula Multi-Factor Breakdown */}
                <div>
                  <div className="text-[10px] font-mono font-bold text-[#94A3B8] uppercase mb-2">
                    Score Factor Contribution Weights
                  </div>
                  <div className="space-y-2 text-xs font-mono">
                    <div>
                      <div className="flex justify-between text-[#94A3B8] text-[11px] mb-1">
                        <span>Reliability (35% weight)</span>
                        <span className="text-white">{Math.round(activeDecision.selected_route.breakdown.reliability * 35)} pts</span>
                      </div>
                      <div className="w-full bg-[#0A0A0B] h-1.5 rounded-sm overflow-hidden border border-[#262629]">
                        <div className="bg-[#10B981] h-full" style={{ width: `${activeDecision.selected_route.breakdown.reliability * 100}%` }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[#94A3B8] text-[11px] mb-1">
                        <span>Signal RSSI (25% weight)</span>
                        <span className="text-white">{Math.round(activeDecision.selected_route.breakdown.signal_quality * 25)} pts</span>
                      </div>
                      <div className="w-full bg-[#0A0A0B] h-1.5 rounded-sm overflow-hidden border border-[#262629]">
                        <div className="bg-[#3B82F6] h-full" style={{ width: `${activeDecision.selected_route.breakdown.signal_quality * 100}%` }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[#94A3B8] text-[11px] mb-1">
                        <span>Latency Factor (20% weight)</span>
                        <span className="text-white">{Math.round(activeDecision.selected_route.breakdown.latency_score * 20)} pts</span>
                      </div>
                      <div className="w-full bg-[#0A0A0B] h-1.5 rounded-sm overflow-hidden border border-[#262629]">
                        <div className="bg-[#F59E0B] h-full" style={{ width: `${activeDecision.selected_route.breakdown.latency_score * 100}%` }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[#94A3B8] text-[11px] mb-1">
                        <span>Link Availability (15% weight)</span>
                        <span className="text-white">{Math.round(activeDecision.selected_route.breakdown.availability * 15)} pts</span>
                      </div>
                      <div className="w-full bg-[#0A0A0B] h-1.5 rounded-sm overflow-hidden border border-[#262629]">
                        <div className="bg-[#10B981] h-full" style={{ width: `${activeDecision.selected_route.breakdown.availability * 100}%` }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[#94A3B8] text-[11px] mb-1">
                        <span>Hop Penalty (5% weight)</span>
                        <span className="text-white">{Math.round(activeDecision.selected_route.breakdown.hop_score * 5)} pts</span>
                      </div>
                      <div className="w-full bg-[#0A0A0B] h-1.5 rounded-sm overflow-hidden border border-[#262629]">
                        <div className="bg-[#64748B] h-full" style={{ width: `${activeDecision.selected_route.breakdown.hop_score * 100}%` }} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 text-center text-xs font-mono text-[#F59E0B] bg-[#F59E0B]/5 border border-[#F59E0B]/30 rounded-sm space-y-1">
                <p className="font-bold">ALL PHYSICAL ROUTES BLOCKED</p>
                <p className="text-[#94A3B8] text-[10px]">
                  {activeDecision?.reason || "Switching node to local Store-and-Forward flash memory buffer."}
                </p>
              </div>
            )}
          </div>

          {/* All Route Candidates Ranking */}
          <div className="bg-[#141416] border border-[#262629] rounded-sm p-4">
            <div className="text-[11px] font-mono font-bold tracking-widest text-[#94A3B8] uppercase mb-3 flex items-center justify-between">
              <span>Evaluated Route Candidates</span>
              <span className="text-[10px] text-[#64748B]">{activeDecision?.all_candidates?.length || 0} evaluated</span>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {activeDecision?.all_candidates?.map((cand: RouteCandidate) => (
                <div
                  key={cand.id}
                  className={`p-2 rounded-sm border text-[11px] font-mono flex items-center justify-between ${
                    cand.score === activeDecision?.selected_route?.score && cand.score > 0
                      ? "bg-[#10B981]/10 border-[#10B981]/40 text-[#10B981]"
                      : cand.is_available
                      ? "bg-[#0A0A0B] border-[#262629] text-[#E2E8F0]"
                      : "bg-[#EF4444]/5 border-[#EF4444]/20 text-[#EF4444] opacity-60"
                  }`}
                >
                  <div className="truncate max-w-[200px]">
                    <div className="font-bold truncate">{cand.medium}</div>
                    <div className="text-[10px] text-[#64748B]">{cand.hops.join(" > ")}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className={`font-bold ${cand.score > 0 ? "text-[#10B981]" : "text-[#64748B]"}`}>
                      {cand.score > 0 ? `${cand.score} pts` : "BLOCKED"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
