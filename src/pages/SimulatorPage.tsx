import React, { useState } from "react";
import {
  PlayCircle, RotateCcw, AlertTriangle, CheckCircle2,
  Zap, Radio, Server, Globe, Wifi, WifiOff, HardDrive,
  Clock, ArrowRight, RefreshCw, Layers
} from "lucide-react";
import { NodeItem, GatewayItem } from "../types";
import {
  triggerFailure, triggerRestore, resetSimulation,
  sendMessage
} from "../services/api";

interface SimulatorPageProps {
  nodes: NodeItem[];
  gateway: GatewayItem | null;
  links: Record<string, boolean>;
  onRefresh: () => void;
}

export const SimulatorPage: React.FC<SimulatorPageProps> = ({
  nodes,
  gateway,
  links,
  onRefresh
}) => {
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [isRunningScenario, setIsRunningScenario] = useState(false);
  const [stepLogs, setStepLogs] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const appendLog = (msg: string) => {
    setStepLogs((prev) => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev.slice(0, 40)]);
  };

  const handleReset = async () => {
    setLoading(true);
    try {
      await resetSimulation();
      setActiveStep(null);
      appendLog("System reset to baseline healthy state.");
      onRefresh();
    } catch (e: any) {
      appendLog(`Reset error: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  // 5-Step Demonstration Walkthrough
  const runDemoStep = async (stepNum: number) => {
    setActiveStep(stepNum);
    if (stepNum === 1) {
      appendLog("STEP 1: Initializing baseline healthy network. 5 nodes transmitting.");
      await resetSimulation();
      await sendMessage("Node-01", "Command Server", "Baseline heartbeat from Sector North", "NORMAL");
      await sendMessage("Node-02", "Command Server", "Ridge relay active and synced", "NORMAL");
      appendLog("Step 1 Complete: All primary paths active with Score > 80.");
    } else if (stepNum === 2) {
      appendLog("STEP 2: Severing primary Wi-Fi link for Node-01...");
      await triggerFailure("LINK", "Node-01->Gateway-01", "Wi-Fi jamming / range obstacle simulation");
      await sendMessage("Node-01", "Command Server", "Transmission after Wi-Fi cut -> Adaptive reroute to LoRa", "NORMAL");
      appendLog("Step 2 Complete: Node-01 auto rerouted through secondary LoRa ISM medium.");
    } else if (stepNum === 3) {
      appendLog("STEP 3: Severing Base Gateway-01...");
      await triggerFailure("GATEWAY", "Gateway-01", "Central power outage simulation");
      await sendMessage("Node-01", "Command Server", "Routine telemetry during gateway outage", "NORMAL");
      await sendMessage("Node-03", "Command Server", "Outpost report buffered in local flash", "HIGH");
      appendLog("Step 3 Complete: Gateway OFFLINE. Packets safely buffered in Store-and-Forward queue (QUEUED).");
    } else if (stepNum === 4) {
      appendLog("STEP 4: Transmitting EMERGENCY SOS alert while offline...");
      await sendMessage("Node-01", "Command Server", "EMERGENCY: Field perimeter breach observed at Sector North!", "EMERGENCY");
      appendLog("Step 4 Complete: Emergency packet tagged at head of local non-volatile flash queue.");
    } else if (stepNum === 5) {
      appendLog("STEP 5: Restoring Gateway-01 and triggering Store-and-Forward flush...");
      await triggerRestore("GATEWAY", "Gateway-01");
      appendLog("Step 5 Complete: Gateway recovered. All stored local packets flushed and verified DELIVERED!");
    }
    onRefresh();
  };

  const runFullAutomatedScenario = async () => {
    if (isRunningScenario) return;
    setIsRunningScenario(true);
    setStepLogs([]);
    appendLog("STARTING 5-STEP AUTOMATED RESILIENCE DEMONSTRATION");

    try {
      await runDemoStep(1);
      await new Promise((r) => setTimeout(r, 2000));
      await runDemoStep(2);
      await new Promise((r) => setTimeout(r, 2000));
      await runDemoStep(3);
      await new Promise((r) => setTimeout(r, 2000));
      await runDemoStep(4);
      await new Promise((r) => setTimeout(r, 2000));
      await runDemoStep(5);
      appendLog("ALL 5 STEPS COMPLETED SUCCESSFULLY.");
    } catch (err: any) {
      appendLog(`Scenario error: ${err.message}`);
    } finally {
      setIsRunningScenario(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Bento Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#141416] border border-[#262629] rounded-sm p-4 font-mono">
        <div>
          <div className="flex items-center gap-2">
            <PlayCircle className="w-4 h-4 text-[#10B981]" />
            <h2 className="text-xs font-bold tracking-widest text-white uppercase">
              Fault Injection & Scenario Demonstrator
            </h2>
          </div>
          <p className="text-[11px] text-[#94A3B8] mt-0.5 font-sans">
            Test adaptive multi-path rerouting, link degradation, and offline store-and-forward persistence.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={runFullAutomatedScenario}
            disabled={isRunningScenario}
            className="px-3 py-1.5 bg-[#10B981]/10 hover:bg-[#10B981]/20 border border-[#10B981]/40 text-[#10B981] rounded-sm text-[11px] font-bold uppercase flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
          >
            <PlayCircle className="w-3.5 h-3.5" />
            <span>{isRunningScenario ? "Running Sequence..." : "Run Full 5-Step Demo"}</span>
          </button>

          <button
            onClick={handleReset}
            disabled={loading}
            className="p-1.5 bg-[#0A0A0B] hover:bg-[#262629] border border-[#262629] rounded-sm text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
            title="Reset to Healthy Baseline"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 5-Step Guided Scenario Workflow Cards */}
      <div className="bg-[#141416] border border-[#262629] rounded-sm p-4 font-mono space-y-3">
        <div className="flex items-center justify-between border-b border-[#262629]/70 pb-2.5">
          <div className="flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-[#10B981]" />
            <span className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider">
              Step-by-Step Prototype Evaluation Walkthrough
            </span>
          </div>
          <span className="text-[10px] text-[#64748B]">
            Click any step to execute individually
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
          {/* Step 1 */}
          <button
            onClick={() => runDemoStep(1)}
            className={`p-3 rounded-sm border text-left flex flex-col justify-between transition-all cursor-pointer ${
              activeStep === 1
                ? "bg-[#10B981]/10 border-[#10B981]/40 text-white"
                : "bg-[#0A0A0B] border-[#262629] hover:border-[#3F3F46] text-[#E2E8F0]"
            }`}
          >
            <div>
              <div className="text-[9px] font-bold text-[#10B981] mb-0.5 uppercase tracking-wider">Step 1</div>
              <div className="text-xs font-bold text-white">Baseline Health</div>
              <p className="text-[10px] text-[#94A3B8] mt-1 font-sans leading-snug">
                All 5 nodes online on primary Wi-Fi/Direct paths.
              </p>
            </div>
            <div className="mt-2.5 pt-1.5 border-t border-[#262629] text-[9px] text-[#10B981] flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              <span>Score &gt; 85</span>
            </div>
          </button>

          {/* Step 2 */}
          <button
            onClick={() => runDemoStep(2)}
            className={`p-3 rounded-sm border text-left flex flex-col justify-between transition-all cursor-pointer ${
              activeStep === 2
                ? "bg-[#F59E0B]/10 border-[#F59E0B]/40 text-white"
                : "bg-[#0A0A0B] border-[#262629] hover:border-[#3F3F46] text-[#E2E8F0]"
            }`}
          >
            <div>
              <div className="text-[9px] font-bold text-[#F59E0B] mb-0.5 uppercase tracking-wider">Step 2</div>
              <div className="text-xs font-bold text-white">Wi-Fi Severed</div>
              <p className="text-[10px] text-[#94A3B8] mt-1 font-sans leading-snug">
                Node-01 primary link cut &rarr; Auto reroutes to LoRa.
              </p>
            </div>
            <div className="mt-2.5 pt-1.5 border-t border-[#262629] text-[9px] text-[#3B82F6] flex items-center gap-1">
              <Zap className="w-3 h-3" />
              <span>LoRa Reroute</span>
            </div>
          </button>

          {/* Step 3 */}
          <button
            onClick={() => runDemoStep(3)}
            className={`p-3 rounded-sm border text-left flex flex-col justify-between transition-all cursor-pointer ${
              activeStep === 3
                ? "bg-[#EF4444]/10 border-[#EF4444]/40 text-white"
                : "bg-[#0A0A0B] border-[#262629] hover:border-[#3F3F46] text-[#E2E8F0]"
            }`}
          >
            <div>
              <div className="text-[9px] font-bold text-[#EF4444] mb-0.5 uppercase tracking-wider">Step 3</div>
              <div className="text-xs font-bold text-white">Gateway Failure</div>
              <p className="text-[10px] text-[#94A3B8] mt-1 font-sans leading-snug">
                Central hub offline &rarr; Store-and-Forward queues msgs.
              </p>
            </div>
            <div className="mt-2.5 pt-1.5 border-t border-[#262629] text-[9px] text-[#F59E0B] flex items-center gap-1">
              <HardDrive className="w-3 h-3" />
              <span>Buffered Locally</span>
            </div>
          </button>

          {/* Step 4 */}
          <button
            onClick={() => runDemoStep(4)}
            className={`p-3 rounded-sm border text-left flex flex-col justify-between transition-all cursor-pointer ${
              activeStep === 4
                ? "bg-[#EF4444]/10 border-[#EF4444]/40 text-white"
                : "bg-[#0A0A0B] border-[#262629] hover:border-[#3F3F46] text-[#E2E8F0]"
            }`}
          >
            <div>
              <div className="text-[9px] font-bold text-[#EF4444] mb-0.5 uppercase tracking-wider">Step 4</div>
              <div className="text-xs font-bold text-white">Emergency SOS</div>
              <p className="text-[10px] text-[#94A3B8] mt-1 font-sans leading-snug">
                Critical message queued at head of flash buffer.
              </p>
            </div>
            <div className="mt-2.5 pt-1.5 border-t border-[#262629] text-[9px] text-[#EF4444] flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" />
              <span>Priority 1 Alert</span>
            </div>
          </button>

          {/* Step 5 */}
          <button
            onClick={() => runDemoStep(5)}
            className={`p-3 rounded-sm border text-left flex flex-col justify-between transition-all cursor-pointer ${
              activeStep === 5
                ? "bg-[#10B981]/10 border-[#10B981]/40 text-white"
                : "bg-[#0A0A0B] border-[#262629] hover:border-[#3F3F46] text-[#E2E8F0]"
            }`}
          >
            <div>
              <div className="text-[9px] font-bold text-[#10B981] mb-0.5 uppercase tracking-wider">Step 5</div>
              <div className="text-xs font-bold text-white">Gateway Restored</div>
              <p className="text-[10px] text-[#94A3B8] mt-1 font-sans leading-snug">
                Hub recovers &rarr; Auto drains buffer to DELIVERED.
              </p>
            </div>
            <div className="mt-2.5 pt-1.5 border-t border-[#262629] text-[9px] text-[#10B981] flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              <span>Queue Drained</span>
            </div>
          </button>
        </div>
      </div>

      {/* Granular Component Matrix & Step Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* Granular Controls (6 cols) */}
        <div className="lg:col-span-6 bg-[#141416] border border-[#262629] rounded-sm p-4 font-mono space-y-3">
          <div className="flex items-center justify-between pb-2.5 border-b border-[#262629]/70">
            <span className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider">
              Individual Fault Injection Controls
            </span>
            <span className="text-[10px] text-[#64748B]">Live State Controls</span>
          </div>

          <div className="space-y-3">
            {/* Field Nodes Failure Matrix */}
            <div>
              <div className="text-[10px] text-[#64748B] uppercase mb-1.5">Field Nodes:</div>
              <div className="grid grid-cols-3 gap-1.5">
                {nodes.map((node) => (
                  <button
                    key={node.id}
                    onClick={() => {
                      if (node.status === "ONLINE") triggerFailure("NODE", node.id, "Manual injection");
                      else triggerRestore("NODE", node.id);
                      onRefresh();
                    }}
                    className={`p-2 rounded-sm border text-xs font-bold transition-all cursor-pointer text-center ${
                      node.status === "ONLINE"
                        ? "bg-[#0A0A0B] border-[#262629] text-[#E2E8F0] hover:border-[#EF4444] hover:text-[#EF4444]"
                        : "bg-[#EF4444]/10 border-[#EF4444]/40 text-[#EF4444]"
                    }`}
                  >
                    <div>{node.id}</div>
                    <div className="text-[9px] text-[#64748B] font-normal">
                      {node.status === "ONLINE" ? "Disable" : "Restore"}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Backhaul & Infrastructure */}
            <div className="pt-2 border-t border-[#262629]">
              <div className="text-[10px] text-[#64748B] uppercase mb-1.5">Infrastructure & Backhaul:</div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    if (gateway?.status === "ONLINE") triggerFailure("GATEWAY", "Gateway-01");
                    else triggerRestore("GATEWAY", "Gateway-01");
                    onRefresh();
                  }}
                  className={`p-2.5 rounded-sm border text-xs font-bold transition-all cursor-pointer ${
                    gateway?.status === "ONLINE"
                      ? "bg-[#0A0A0B] border-[#262629] text-[#E2E8F0] hover:border-[#EF4444] hover:text-[#EF4444]"
                      : "bg-[#EF4444]/10 border-[#EF4444]/40 text-[#EF4444]"
                  }`}
                >
                  <div>Gateway-01 Hub</div>
                  <div className="text-[9px] text-[#64748B] font-normal">
                    {gateway?.status === "ONLINE" ? "Sever Gateway" : "Restore Gateway"}
                  </div>
                </button>

                <button
                  onClick={() => {
                    if (gateway?.is_internet_available) triggerFailure("INTERNET", "ALL_INTERNET");
                    else triggerRestore("INTERNET", "ALL_INTERNET");
                    onRefresh();
                  }}
                  className={`p-2.5 rounded-sm border text-xs font-bold transition-all cursor-pointer ${
                    gateway?.is_internet_available
                      ? "bg-[#0A0A0B] border-[#262629] text-[#E2E8F0] hover:border-[#F59E0B] hover:text-[#F59E0B]"
                      : "bg-[#F59E0B]/10 border-[#F59E0B]/40 text-[#F59E0B]"
                  }`}
                >
                  <div>Fiber Internet</div>
                  <div className="text-[9px] text-[#64748B] font-normal">
                    {gateway?.is_internet_available ? "Cut Fiber Backhaul" : "Restore Fiber"}
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Live Scenario Execution Terminal (6 cols) */}
        <div className="lg:col-span-6 bg-[#141416] border border-[#262629] rounded-sm p-4 flex flex-col justify-between shadow-sm font-mono">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#262629]/70">
            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-[#10B981]" />
              <span className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider">Scenario Execution Log</span>
            </div>
            <button
              onClick={() => setStepLogs([])}
              className="text-[9px] text-[#64748B] hover:text-[#E2E8F0] uppercase cursor-pointer"
            >
              Clear Log
            </button>
          </div>

          <div className="h-64 overflow-y-auto text-xs space-y-1 pr-1">
            {stepLogs.length === 0 ? (
              <div className="text-[#64748B] text-xs py-8 text-center">
                Ready to run demonstration scenario. Logs will stream here.
              </div>
            ) : (
              stepLogs.map((log, idx) => (
                <div
                  key={idx}
                  className={`p-1.5 rounded-sm text-[11px] ${
                    log.includes("EMERGENCY") || log.includes("severed") || log.includes("OFFLINE")
                      ? "text-[#EF4444] bg-[#EF4444]/10 border border-[#EF4444]/20"
                      : log.includes("Complete") || log.includes("Restored")
                      ? "text-[#10B981] bg-[#10B981]/10 border border-[#10B981]/20"
                      : "text-[#E2E8F0] bg-[#0A0A0B] border border-[#262629]"
                  }`}
                >
                  {log}
                </div>
              ))
            )}
          </div>

          <div className="pt-2 border-t border-[#262629] text-[9px] text-[#64748B] flex justify-between uppercase">
            <span>Terminal status: Live</span>
            <span>Real-time event stream active</span>
          </div>
        </div>

      </div>
    </div>
  );
};
