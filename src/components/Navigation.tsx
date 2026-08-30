import React from "react";
import {
  Activity, Radio, Send, GitFork, MapPin, PlayCircle,
  FileText, Settings, Shield, Wifi, WifiOff, LogOut,
  AlertTriangle, Server, RefreshCw
} from "lucide-react";
import { AuthUser, NetworkHealthSummary, AlertItem } from "../types";

export type NavTab = 
  | "dashboard"
  | "nodes"
  | "messages"
  | "topology"
  | "map"
  | "simulator"
  | "events"
  | "config";

interface NavigationProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  user: AuthUser | null;
  onLogout: () => void;
  health: NetworkHealthSummary | null;
  activeAlerts: AlertItem[];
  onResetSimulation: () => void;
}

export const Navigation: React.FC<NavigationProps> = ({
  currentTab,
  onSelectTab,
  user,
  onLogout,
  health,
  activeAlerts,
  onResetSimulation
}) => {
  const tabs = [
    { id: "dashboard" as NavTab, label: "DASHBOARD", icon: Activity },
    { id: "nodes" as NavTab, label: "FIELD NODES", icon: Radio },
    { id: "messages" as NavTab, label: "MESSAGES & QUEUE", icon: Send, badge: health?.pending_messages ? `${health.pending_messages}` : undefined },
    { id: "topology" as NavTab, label: "TOPOLOGY", icon: GitFork },
    { id: "map" as NavTab, label: "TACTICAL MAP", icon: MapPin },
    { id: "simulator" as NavTab, label: "SIMULATOR", icon: PlayCircle },
    { id: "events" as NavTab, label: "AUDIT LOGS", icon: FileText },
    { id: "config" as NavTab, label: "HAL CONFIG", icon: Settings }
  ];

  const emergencyAlerts = activeAlerts.filter(a => a.severity === "CRITICAL" || a.severity === "HIGH");
  const healthScore = health?.health_score ?? 86;

  return (
    <header className="sticky top-0 z-40 bg-[#0A0A0B] border-b border-[#262629] text-[#E2E8F0]">
      {/* Emergency alert ribbon if any */}
      {emergencyAlerts.length > 0 && (
        <div className="bg-[#EF4444]/10 border-b border-[#EF4444]/40 px-4 py-1.5 flex items-center justify-between text-xs text-[#EF4444]">
          <div className="flex items-center gap-2 font-mono font-bold">
            <AlertTriangle className="w-3.5 h-3.5 text-[#EF4444] shrink-0" />
            <span className="uppercase">CRITICAL // {emergencyAlerts[0].title} — {emergencyAlerts[0].description}</span>
          </div>
          <button 
            onClick={() => onSelectTab("messages")}
            className="underline hover:text-white transition-colors ml-4 cursor-pointer font-mono text-[10px] font-bold uppercase tracking-wider"
          >
            VIEW INCIDENT &rarr;
          </button>
        </div>
      )}

      {/* Main Top Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 border-b border-[#262629]/60">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-sm bg-[#141416] border border-[#262629] flex items-center justify-center text-[#10B981]">
              <Radio className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-sm tracking-tight text-white uppercase font-sans">
                  Hybrid Resilient Communication System
                </h1>
                <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold rounded-sm bg-[#10B981]/10 border border-[#10B981]/30 text-[#10B981]">
                  OPERATIONAL
                </span>
              </div>
              <p className="text-[10px] text-[#94A3B8] font-mono tracking-wider">
                v2.4.0 // SECURE NODE CLUSTER // MULTI-PATH MESH
              </p>
            </div>
          </div>

          {/* Right Metrics & Quick Actions */}
          <div className="flex items-center gap-6">
            {/* Bento Header Stats */}
            <div className="hidden sm:flex items-center gap-6">
              <div className="text-right">
                <p className="text-[9px] uppercase text-[#64748B] font-bold tracking-widest font-mono">Network Health</p>
                <p className="text-xl font-mono font-bold leading-none mt-0.5 text-[#10B981]">
                  {healthScore}%
                </p>
              </div>
              <div className="text-right">
                <p className="text-[9px] uppercase text-[#64748B] font-bold tracking-widest font-mono">Active Uplinks</p>
                <p className="text-xl font-mono font-bold leading-none mt-0.5 text-[#3B82F6]">
                  {health?.online_nodes ? `0${health.online_nodes}` : "00"}/{health?.total_nodes ? `0${health.total_nodes}` : "05"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 border-l border-[#262629] pl-4">
              <button
                onClick={onResetSimulation}
                title="Restore Baseline Network"
                className="p-1.5 text-[#94A3B8] hover:text-[#10B981] hover:bg-[#141416] border border-[#262629] rounded-sm transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>

              {user ? (
                <div className="flex items-center gap-2">
                  <div className="text-right hidden md:block">
                    <div className="text-xs font-semibold text-[#E2E8F0]">{user.full_name || user.username}</div>
                    <div className="text-[9px] text-[#64748B] font-mono uppercase tracking-wider">
                      {user.role}
                    </div>
                  </div>
                  <button
                    onClick={onLogout}
                    title="Logout"
                    className="p-1.5 text-[#94A3B8] hover:text-[#EF4444] hover:bg-[#141416] border border-[#262629] rounded-sm transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Bento Nav Tabs Bar */}
        <nav className="flex space-x-1 overflow-x-auto py-2 scrollbar-none">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onSelectTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono font-bold tracking-wider rounded-sm whitespace-nowrap transition-all cursor-pointer uppercase ${
                  isActive
                    ? "bg-[#141416] text-[#E2E8F0] border border-[#262629] shadow-sm"
                    : "text-[#94A3B8] hover:text-white hover:bg-[#141416]/50 border border-transparent"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? "text-[#10B981]" : "text-[#64748B]"}`} />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span className="px-1.5 py-0.2 text-[9px] font-mono font-bold rounded-sm bg-[#F59E0B]/20 border border-[#F59E0B]/40 text-[#F59E0B]">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
