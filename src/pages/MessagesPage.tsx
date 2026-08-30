import React, { useState } from "react";
import {
  Send, Lock, Shield, Key, AlertTriangle, CheckCircle2,
  Clock, HardDrive, RefreshCw, Filter, Search, ArrowRight, Eye, X
} from "lucide-react";
import { MessageItem, NodeItem, MessagePriority } from "../types";
import { sendMessage, triggerRestore } from "../services/api";

interface MessagesPageProps {
  messages: MessageItem[];
  nodes: NodeItem[];
  onRefresh: () => void;
}

export const MessagesPage: React.FC<MessagesPageProps> = ({
  messages,
  nodes,
  onRefresh
}) => {
  const [senderId, setSenderId] = useState("Node-01");
  const [receiverId, setReceiverId] = useState("Command Server");
  const [messageText, setMessageText] = useState("");
  const [priority, setPriority] = useState<MessagePriority>("NORMAL");
  const [priorityFilter, setPriorityFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [sending, setSending] = useState(false);
  const [selectedMsgForCrypto, setSelectedMsgForCrypto] = useState<MessageItem | null>(null);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim()) return;
    setSending(true);
    try {
      await sendMessage(senderId, receiverId, messageText, priority);
      setMessageText("");
      onRefresh();
    } catch (err: any) {
      alert(`Dispatch Error: ${err.message}`);
    } finally {
      setSending(false);
    }
  };

  const handleDrainQueues = async () => {
    await triggerRestore("GATEWAY", "Gateway-01");
    onRefresh();
  };

  const filteredMessages = messages.filter((m) => {
    const matchesPriority = priorityFilter === "ALL" || m.priority === priorityFilter;
    const matchesSearch =
      m.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.sender_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.id.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesPriority && matchesSearch;
  });

  const queuedCount = messages.filter(m => m.delivery_status === "QUEUED").length;
  const emergencyCount = messages.filter(m => m.priority === "EMERGENCY").length;

  return (
    <div className="space-y-4">
      {/* Bento Header with Stats & Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono">
        {/* Total & Delivered */}
        <div className="bg-[#141416] border border-[#262629] rounded-sm p-4 flex items-center justify-between">
          <div>
            <div className="text-[10px] text-[#64748B] uppercase tracking-wider font-bold">Total Packets Logged</div>
            <div className="text-2xl font-bold text-white mt-0.5">{messages.length}</div>
          </div>
          <div className="w-8 h-8 rounded-sm bg-[#10B981]/10 border border-[#10B981]/30 text-[#10B981] flex items-center justify-center">
            <Send className="w-4 h-4" />
          </div>
        </div>

        {/* Queued in Store-and-Forward */}
        <div className="bg-[#141416] border border-[#262629] rounded-sm p-4 flex items-center justify-between">
          <div>
            <div className="text-[10px] text-[#64748B] uppercase tracking-wider font-bold">Store-and-Forward Queue</div>
            <div className="text-2xl font-bold text-[#F59E0B] mt-0.5">{queuedCount} buffered</div>
          </div>
          {queuedCount > 0 ? (
            <button
              onClick={handleDrainQueues}
              title="Force Flush Queued Messages"
              className="px-2.5 py-1.5 bg-[#F59E0B]/10 hover:bg-[#F59E0B]/20 border border-[#F59E0B]/40 text-[#F59E0B] text-[10px] font-bold uppercase rounded-sm transition-colors cursor-pointer"
            >
              Drain Queue
            </button>
          ) : (
            <div className="w-8 h-8 rounded-sm bg-[#0A0A0B] border border-[#262629] text-[#64748B] flex items-center justify-center">
              <HardDrive className="w-4 h-4" />
            </div>
          )}
        </div>

        {/* Emergency Channel Alerts */}
        <div className="bg-[#141416] border border-[#262629] rounded-sm p-4 flex items-center justify-between">
          <div>
            <div className="text-[10px] text-[#64748B] uppercase tracking-wider font-bold">Emergency Priority Traffic</div>
            <div className={`text-2xl font-bold mt-0.5 ${emergencyCount > 0 ? 'text-[#EF4444]' : 'text-white'}`}>
              {emergencyCount} alert(s)
            </div>
          </div>
          <div className="w-8 h-8 rounded-sm bg-[#EF4444]/10 border border-[#EF4444]/30 text-[#EF4444] flex items-center justify-center">
            <AlertTriangle className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Main Bento Grid: Send Message Form + Message Log List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        {/* Left Column: Message Dispatch Form */}
        <div className="space-y-4">
          <div className="bg-[#141416] border border-[#262629] rounded-sm p-4">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#262629]/70">
              <div className="flex items-center gap-2">
                <Send className="w-3.5 h-3.5 text-[#10B981]" />
                <span className="text-[11px] font-mono font-bold tracking-widest text-[#94A3B8] uppercase">
                  Transmit Field Packet
                </span>
              </div>
              <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-sm bg-[#0A0A0B] border border-[#262629] text-[#10B981]">
                AES-256-GCM
              </span>
            </div>

            <form onSubmit={handleSendMessage} className="space-y-3 font-mono text-xs">
              <div>
                <label className="block text-[10px] text-[#64748B] uppercase mb-1">
                  Sender Node
                </label>
                <select
                  value={senderId}
                  onChange={(e) => setSenderId(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#0A0A0B] border border-[#262629] rounded-sm text-xs text-[#E2E8F0] focus:outline-none focus:border-[#10B981]"
                >
                  {nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.id} ({n.node_name.split(" ")[0]} - {n.status})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-[#64748B] uppercase mb-1">
                  Destination
                </label>
                <input
                  type="text"
                  value={receiverId}
                  onChange={(e) => setReceiverId(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#0A0A0B] border border-[#262629] rounded-sm text-xs text-[#E2E8F0] focus:outline-none focus:border-[#10B981]"
                />
              </div>

              <div>
                <label className="block text-[10px] text-[#64748B] uppercase mb-1">
                  Transmission Priority
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(["LOW", "NORMAL", "HIGH", "EMERGENCY"] as MessagePriority[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriority(p)}
                      className={`py-1 px-2 rounded-sm border text-[10px] font-mono font-bold transition-all cursor-pointer ${
                        priority === p
                          ? p === "EMERGENCY" ? "bg-[#EF4444]/10 border-[#EF4444]/40 text-[#EF4444]" :
                            p === "HIGH" ? "bg-[#F59E0B]/10 border-[#F59E0B]/40 text-[#F59E0B]" :
                            "bg-[#10B981]/10 border-[#10B981]/40 text-[#10B981]"
                          : "bg-[#0A0A0B] border-[#262629] text-[#64748B] hover:text-[#94A3B8]"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-[#64748B] uppercase mb-1">
                  Payload / Message Body
                </label>
                <textarea
                  rows={3}
                  required
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder="Enter telemetry note or field report..."
                  className="w-full px-2.5 py-1.5 bg-[#0A0A0B] border border-[#262629] rounded-sm text-xs text-[#E2E8F0] placeholder-[#64748B] focus:outline-none focus:border-[#10B981] font-mono"
                />
              </div>

              <button
                type="submit"
                disabled={sending || !messageText.trim()}
                className="w-full py-2 bg-[#10B981]/10 hover:bg-[#10B981]/20 border border-[#10B981]/40 text-[#10B981] rounded-sm text-xs font-mono font-bold uppercase transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{sending ? "Routing..." : "Dispatch Packet"}</span>
              </button>
            </form>
          </div>

          {/* Store-and-Forward Explanation Card */}
          <div className="bg-[#141416] border border-[#262629] rounded-sm p-4 text-xs text-[#94A3B8] space-y-1.5 font-mono">
            <div className="font-bold text-white flex items-center gap-1.5 text-[11px] uppercase tracking-wide">
              <Shield className="w-3.5 h-3.5 text-[#10B981]" />
              <span>Store-and-Forward Logic</span>
            </div>
            <p className="text-[10px] text-[#64748B] leading-relaxed">
              If a field node loses direct connectivity, packets are buffered locally in <span className="text-[#F59E0B] font-bold">QUEUED</span> status.
            </p>
            <p className="text-[10px] text-[#64748B] leading-relaxed">
              Upon heartbeat re-establishment, buffered messages flush automatically by priority order (<span className="text-[#EF4444] font-bold">EMERGENCY</span> first).
            </p>
          </div>
        </div>

        {/* Center & Right Column: Messages Stream */}
        <div className="lg:col-span-2 space-y-4">
          
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[#141416] border border-[#262629] rounded-sm p-3">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                placeholder="Search messages by keyword, node, or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-[#0A0A0B] border border-[#262629] rounded-sm text-xs font-mono text-[#E2E8F0] placeholder-[#64748B] focus:outline-none focus:border-[#10B981]"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="px-2.5 py-1.5 bg-[#0A0A0B] border border-[#262629] rounded-sm text-xs font-mono text-[#E2E8F0] focus:outline-none focus:border-[#10B981] uppercase"
              >
                <option value="ALL">ALL PRIORITIES</option>
                <option value="EMERGENCY">EMERGENCY ONLY</option>
                <option value="HIGH">HIGH ONLY</option>
                <option value="NORMAL">NORMAL ONLY</option>
                <option value="LOW">LOW ONLY</option>
              </select>

              <button
                onClick={onRefresh}
                className="p-2 bg-[#0A0A0B] hover:bg-[#262629] border border-[#262629] rounded-sm text-[#94A3B8] hover:text-[#10B981] transition-colors cursor-pointer"
                title="Refresh Messages"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Message List */}
          <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1 font-mono">
            {filteredMessages.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#64748B] bg-[#141416] border border-[#262629] rounded-sm">
                No messages match current filter criteria.
              </div>
            ) : (
              filteredMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`bg-[#141416] border rounded-sm p-3.5 transition-all ${
                    msg.priority === "EMERGENCY" ? "border-l-2 border-l-[#EF4444] border-[#262629]" :
                    msg.priority === "HIGH" ? "border-l-2 border-l-[#F59E0B] border-[#262629]" :
                    "border-[#262629] hover:border-[#3F3F46]"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 mb-2 border-b border-[#262629]/70">
                    <div className="flex items-center gap-2 text-xs">
                      <span className={`px-1.5 py-0.2 rounded-sm text-[9px] font-bold ${
                        msg.priority === "EMERGENCY" ? "bg-[#EF4444]/20 text-[#EF4444]" :
                        msg.priority === "HIGH" ? "bg-[#F59E0B]/20 text-[#F59E0B]" :
                        msg.priority === "LOW" ? "bg-[#64748B]/20 text-[#64748B]" :
                        "bg-[#3B82F6]/20 text-[#3B82F6]"
                      }`}>
                        {msg.priority}
                      </span>
                      <span className="font-bold text-white">{msg.sender_id}</span>
                      <span className="text-[#64748B]">&rarr;</span>
                      <span className="text-[#94A3B8]">{msg.receiver_id}</span>
                      <span className="text-[10px] text-[#64748B]">({msg.id})</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm text-[9px] font-bold border ${
                        msg.delivery_status === "DELIVERED"
                          ? "bg-[#10B981]/10 text-[#10B981] border-[#10B981]/30"
                          : "bg-[#F59E0B]/10 text-[#F59E0B] border-[#F59E0B]/30"
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          msg.delivery_status === "DELIVERED" ? "bg-[#10B981]" : "bg-[#F59E0B]"
                        }`} />
                        {msg.delivery_status}
                      </span>

                      <button
                        onClick={() => setSelectedMsgForCrypto(msg)}
                        className="p-1 text-[#94A3B8] hover:text-[#10B981] bg-[#0A0A0B] hover:bg-[#262629] border border-[#262629] rounded-sm transition-colors cursor-pointer"
                        title="Inspect Encryption & Integrity Signature"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Body */}
                  <p className="text-[#E2E8F0] text-xs font-sans mb-2.5 leading-relaxed">
                    {msg.message}
                  </p>

                  {/* Routing Hops Trail */}
                  <div className="bg-[#0A0A0B] p-2 rounded-sm border border-[#262629] text-[10px] flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[#94A3B8]">
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="text-[#64748B]">Route:</span>
                      <span className="text-[#3B82F6] font-semibold truncate">
                        {msg.path_taken || (
                          <span className="text-[#F59E0B]">
                            Buffered in {msg.stored_locally_by || msg.sender_id} flash queue (Offline)
                          </span>
                        )}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 text-[#64748B]">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(msg.timestamp).toLocaleTimeString()}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

        </div>
      </div>

      {/* Cryptography & Signature Inspection Modal */}
      {selectedMsgForCrypto && (
        <div className="fixed inset-0 z-50 bg-[#0A0A0B]/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#141416] border border-[#262629] rounded-sm max-w-xl w-full p-5 shadow-2xl space-y-3 font-mono">
            <div className="flex items-start justify-between pb-3 border-b border-[#262629]">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#10B981]" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wide">
                  Cryptographic Payload & HMAC Audit
                </h3>
              </div>
              <button
                onClick={() => setSelectedMsgForCrypto(null)}
                className="p-1 text-[#94A3B8] hover:text-white rounded-sm hover:bg-[#262629] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <label className="text-[#64748B] text-[9px] uppercase">Message ID</label>
                <div className="p-2 bg-[#0A0A0B] rounded-sm border border-[#262629] text-[#E2E8F0]">
                  {selectedMsgForCrypto.id}
                </div>
              </div>

              <div>
                <label className="text-[#64748B] text-[9px] uppercase">Plaintext Payload</label>
                <div className="p-2 bg-[#0A0A0B] rounded-sm border border-[#262629] text-[#10B981] font-sans text-xs">
                  {selectedMsgForCrypto.message}
                </div>
              </div>

              <div>
                <label className="text-[#64748B] text-[9px] uppercase">
                  AES-256-GCM AEAD Encrypted Payload (Base-64)
                </label>
                <div className="p-2 bg-[#0A0A0B] rounded-sm border border-[#262629] text-[#3B82F6] break-all text-[10px]">
                  {selectedMsgForCrypto.encrypted_payload || "U2FsdGVkX1+..."}
                </div>
              </div>

              <div>
                <label className="text-[#64748B] text-[9px] uppercase">
                  HMAC-SHA256 Integrity Signature (Anti-Tamper)
                </label>
                <div className="p-2 bg-[#0A0A0B] rounded-sm border border-[#262629] text-[#E2E8F0] break-all text-[10px]">
                  {selectedMsgForCrypto.hmac_signature || "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"}
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setSelectedMsgForCrypto(null)}
                className="px-3 py-1.5 bg-[#262629] hover:bg-[#3F3F46] text-white rounded-sm text-xs font-mono cursor-pointer uppercase font-bold text-[10px]"
              >
                Close Audit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
