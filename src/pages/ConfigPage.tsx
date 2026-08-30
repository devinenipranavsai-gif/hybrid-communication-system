import React, { useState } from "react";
import {
  Settings, Cpu, Radio, Shield, Code, Sliders,
  Save, CheckCircle2, Download, Copy, Terminal
} from "lucide-react";

export const ConfigPage: React.FC = () => {
  const [wifiSsid, setWifiSsid] = useState("FieldNet_Mesh_Secure");
  const [loraFreq, setLoraFreq] = useState("915.0");
  const [loraBw, setLoraBw] = useState("125");
  const [loraSf, setLoraSf] = useState("7");
  const [txPower, setTxPower] = useState("14");
  const [savedNotice, setSavedNotice] = useState(false);
  const [activeCodeTab, setActiveCodeTab] = useState<"esp32" | "schema" | "algorithm">("esp32");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const esp32Sample = `// ESP32 Resilient Node Firmware (C++)
#include "esp_wifi.h"
#include "lora_hal.h"
#include "store_and_forward.h"

void setup() {
    Serial.begin(115200);
    init_sensors();
    init_hal_radio(); // LoRa 915MHz + Wi-Fi
    init_local_flash_queue();
}

void loop() {
    telemetry_packet_t pkt = sample_sensors();
    if (!hal_send_wifi(pkt)) {
        if (!hal_send_lora_mesh(pkt)) {
            store_and_forward_enqueue(pkt);
        }
    }
    delay(2500);
}`;

  const schemaSample = `-- SQLite Schema for Store-and-Forward & Node Audit
CREATE TABLE IF NOT EXISTS local_offline_queue (
    message_id TEXT PRIMARY KEY,
    sender_id TEXT NOT NULL,
    receiver_id TEXT NOT NULL,
    encrypted_payload TEXT NOT NULL,
    hmac_signature TEXT NOT NULL,
    priority TEXT CHECK(priority IN ('LOW','NORMAL','HIGH','EMERGENCY')),
    retry_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);`;

  return (
    <div className="space-y-4">
      {/* Bento Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#141416] border border-[#262629] rounded-sm p-4 font-mono">
        <div>
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-[#10B981]" />
            <h2 className="text-xs font-bold tracking-widest text-white uppercase">
              Hardware Abstraction Layer & Configuration
            </h2>
          </div>
          <p className="text-[11px] text-[#94A3B8] mt-0.5 font-sans">
            Configure civilian RF frequency bands, LoRa modulation parameters, and firmware parameters.
          </p>
        </div>

        {savedNotice && (
          <div className="px-2.5 py-1 bg-[#10B981]/10 border border-[#10B981]/40 text-[#10B981] rounded-sm text-[11px] font-bold flex items-center gap-1.5 uppercase">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Parameters Synced!</span>
          </div>
        )}
      </div>

      {/* Grid: HAL Settings + Embedded Code Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* Left Column: Radio Settings Form (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#141416] border border-[#262629] rounded-sm p-4 font-mono">
            <div className="flex items-center gap-2 pb-2.5 mb-3 border-b border-[#262629]/70">
              <Radio className="w-3.5 h-3.5 text-[#10B981]" />
              <span className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider">
                RF Modulation Parameters (ISM Bands)
              </span>
            </div>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] text-[#64748B] uppercase mb-1">Wi-Fi Mesh SSID</label>
                <input
                  type="text"
                  value={wifiSsid}
                  onChange={(e) => setWifiSsid(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#0A0A0B] border border-[#262629] rounded-sm text-[#E2E8F0] focus:outline-none focus:border-[#10B981]"
                />
              </div>

              <div>
                <label className="block text-[10px] text-[#64748B] uppercase mb-1">LoRa Carrier Frequency (MHz)</label>
                <select
                  value={loraFreq}
                  onChange={(e) => setLoraFreq(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#0A0A0B] border border-[#262629] rounded-sm text-[#E2E8F0] focus:outline-none focus:border-[#10B981]"
                >
                  <option value="915.0">915.0 MHz (US915 ISM Civilian)</option>
                  <option value="868.0">868.0 MHz (EU868 ISM Civilian)</option>
                  <option value="433.0">433.0 MHz (Civilian Amateur ISM)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-[#64748B] uppercase mb-1">Spreading Factor</label>
                  <select
                    value={loraSf}
                    onChange={(e) => setLoraSf(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-[#0A0A0B] border border-[#262629] rounded-sm text-[#E2E8F0] focus:outline-none focus:border-[#10B981]"
                  >
                    <option value="7">SF7 (High throughput)</option>
                    <option value="8">SF8</option>
                    <option value="9">SF9</option>
                    <option value="10">SF10 (Long range)</option>
                    <option value="12">SF12 (Ultra long range)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] text-[#64748B] uppercase mb-1">Bandwidth (kHz)</label>
                  <select
                    value={loraBw}
                    onChange={(e) => setLoraBw(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-[#0A0A0B] border border-[#262629] rounded-sm text-[#E2E8F0] focus:outline-none focus:border-[#10B981]"
                  >
                    <option value="125">125 kHz</option>
                    <option value="250">250 kHz</option>
                    <option value="500">500 kHz</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-[#64748B] uppercase mb-1">TX Output Power (dBm)</label>
                <select
                  value={txPower}
                  onChange={(e) => setTxPower(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#0A0A0B] border border-[#262629] rounded-sm text-[#E2E8F0] focus:outline-none focus:border-[#10B981]"
                >
                  <option value="14">+14 dBm (25 mW - Standard)</option>
                  <option value="17">+17 dBm (50 mW - Boost)</option>
                  <option value="20">+20 dBm (100 mW - Max Civilian)</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-[#10B981]/10 hover:bg-[#10B981]/20 border border-[#10B981]/40 text-[#10B981] rounded-sm font-bold uppercase flex items-center justify-center gap-1.5 transition-colors cursor-pointer text-xs"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save & Reconfigure HAL</span>
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Code Viewer & Documentation (7 cols) */}
        <div className="lg:col-span-7 bg-[#141416] border border-[#262629] rounded-sm p-4 font-mono shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-[#262629]/70 pb-2.5">
            <div className="flex items-center gap-2">
              <Code className="w-3.5 h-3.5 text-[#10B981]" />
              <span className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider">
                Prototype Firmware & Architecture Code
              </span>
            </div>

            <div className="flex items-center gap-1 bg-[#0A0A0B] p-0.5 rounded-sm border border-[#262629]">
              <button
                onClick={() => setActiveCodeTab("esp32")}
                className={`px-2 py-1 rounded-sm text-[10px] font-mono uppercase transition-colors cursor-pointer font-bold ${
                  activeCodeTab === "esp32" ? "bg-[#10B981]/20 text-[#10B981]" : "text-[#64748B]"
                }`}
              >
                ESP32 C++
              </button>
              <button
                onClick={() => setActiveCodeTab("schema")}
                className={`px-2 py-1 rounded-sm text-[10px] font-mono uppercase transition-colors cursor-pointer font-bold ${
                  activeCodeTab === "schema" ? "bg-[#10B981]/20 text-[#10B981]" : "text-[#64748B]"
                }`}
              >
                SQL Schema
              </button>
            </div>
          </div>

          <div className="bg-[#0A0A0B] border border-[#262629] rounded-sm p-3 font-mono text-[11px] text-[#CBD5E1] overflow-x-auto max-h-[380px]">
            <pre>
              {activeCodeTab === "esp32" ? esp32Sample : schemaSample}
            </pre>
          </div>

          <div className="text-[10px] font-mono text-[#64748B] flex items-center justify-between pt-2 border-t border-[#262629]">
            <span>Location: /firmware/esp32/main.cpp</span>
            <span className="text-[#10B981]">Legal civilian bands strictly enforced</span>
          </div>
        </div>

      </div>
    </div>
  );
};
