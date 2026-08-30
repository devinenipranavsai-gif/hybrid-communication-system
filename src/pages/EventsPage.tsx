import React, { useState } from "react";
import {
  FileText, Search, Filter, Download, AlertTriangle,
  Info, AlertCircle, RefreshCw, Clock, CheckCircle2
} from "lucide-react";
import { NetworkEventItem, SeverityLevel } from "../types";

interface EventsPageProps {
  events: NetworkEventItem[];
  onRefresh: () => void;
}

export const EventsPage: React.FC<EventsPageProps> = ({ events, onRefresh }) => {
  const [severityFilter, setSeverityFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredEvents = events.filter((ev) => {
    const matchesSeverity = severityFilter === "ALL" || ev.severity === severityFilter;
    const matchesSearch =
      ev.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ev.event_type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (ev.source_node_id && ev.source_node_id.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSeverity && matchesSearch;
  });

  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(events, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `hybrid_network_audit_log_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const getSeverityIcon = (sev: SeverityLevel) => {
    switch (sev) {
      case "CRITICAL":
        return <AlertTriangle className="w-3.5 h-3.5 text-[#EF4444] shrink-0" />;
      case "ERROR":
        return <AlertCircle className="w-3.5 h-3.5 text-[#EF4444] shrink-0" />;
      case "WARNING":
        return <AlertTriangle className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />;
      default:
        return <Info className="w-3.5 h-3.5 text-[#10B981] shrink-0" />;
    }
  };

  return (
    <div className="space-y-4">
      {/* Bento Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#141416] border border-[#262629] rounded-sm p-4">
        <div>
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#10B981]" />
            <h2 className="text-xs font-mono font-bold tracking-widest text-white uppercase">
              Network Audit & System Event Logs
            </h2>
          </div>
          <p className="text-[11px] text-[#94A3B8] font-mono mt-0.5">
            Tamper-evident chronological record of routing events, failures, and packet forwardings.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportJSON}
            className="px-2.5 py-1.5 bg-[#0A0A0B] hover:bg-[#262629] border border-[#262629] rounded-sm text-[11px] font-mono text-[#E2E8F0] flex items-center gap-1.5 transition-colors cursor-pointer uppercase font-bold"
          >
            <Download className="w-3.5 h-3.5 text-[#10B981]" />
            <span>Export Audit Log</span>
          </button>

          <button
            onClick={onRefresh}
            className="p-1.5 bg-[#0A0A0B] hover:bg-[#262629] border border-[#262629] rounded-sm text-[#94A3B8] hover:text-[#10B981] transition-colors cursor-pointer"
            title="Refresh Events"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[#141416] border border-[#262629] rounded-sm p-3">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
          <input
            type="text"
            placeholder="Search events by event type, keyword, or node ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-[#0A0A0B] border border-[#262629] rounded-sm text-xs font-mono text-[#E2E8F0] placeholder-[#64748B] focus:outline-none focus:border-[#10B981]"
          />
        </div>

        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="px-3 py-1.5 bg-[#0A0A0B] border border-[#262629] rounded-sm text-xs font-mono text-[#E2E8F0] focus:outline-none focus:border-[#10B981] uppercase"
        >
          <option value="ALL">ALL SEVERITIES</option>
          <option value="CRITICAL">CRITICAL ONLY</option>
          <option value="ERROR">ERROR ONLY</option>
          <option value="WARNING">WARNING ONLY</option>
          <option value="INFO">INFO ONLY</option>
        </select>
      </div>

      {/* Events Table / Feed */}
      <div className="bg-[#141416] border border-[#262629] rounded-sm overflow-hidden shadow-sm font-mono">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0A0A0B] border-b border-[#262629] text-[#64748B]">
              <tr>
                <th className="py-2.5 px-4 font-bold text-[10px] uppercase">Timestamp</th>
                <th className="py-2.5 px-4 font-bold text-[10px] uppercase">Severity</th>
                <th className="py-2.5 px-4 font-bold text-[10px] uppercase">Event Type</th>
                <th className="py-2.5 px-4 font-bold text-[10px] uppercase">Source</th>
                <th className="py-2.5 px-4 font-bold text-[10px] uppercase">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262629]/70">
              {filteredEvents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#64748B]">
                    No event logs found matching criteria.
                  </td>
                </tr>
              ) : (
                filteredEvents.map((ev) => (
                  <tr key={ev.id} className="hover:bg-[#1C1C1F] transition-colors">
                    <td className="py-2.5 px-4 text-[#94A3B8] whitespace-nowrap text-[11px]">
                      {new Date(ev.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm text-[9px] font-bold border ${
                        ev.severity === "CRITICAL" ? "bg-[#EF4444]/10 text-[#EF4444] border-[#EF4444]/30" :
                        ev.severity === "ERROR" ? "bg-[#EF4444]/10 text-[#EF4444] border-[#EF4444]/20" :
                        ev.severity === "WARNING" ? "bg-[#F59E0B]/10 text-[#F59E0B] border-[#F59E0B]/30" :
                        "bg-[#10B981]/10 text-[#10B981] border-[#10B981]/30"
                      }`}>
                        {getSeverityIcon(ev.severity)}
                        {ev.severity}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-bold text-white whitespace-nowrap text-[11px]">
                      {ev.event_type}
                    </td>
                    <td className="py-2.5 px-4 text-[#64748B] whitespace-nowrap text-[11px]">
                      {ev.source_node_id || "--"}
                    </td>
                    <td className="py-2.5 px-4 text-[#CBD5E1] font-sans text-xs">
                      {ev.description}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
