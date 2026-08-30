import React, { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, Circle, Polyline } from "react-leaflet";
import L from "leaflet";
import { MapPin, Navigation as NavIcon, Radio, Server, Battery, Wifi, Shield } from "lucide-react";
import { NodeItem, GatewayItem } from "../types";

// Custom Leaflet Markers using DivIcons
const createNodeIcon = (nodeId: string, status: string) => {
  const isOnline = status === "ONLINE";
  const color = isOnline ? "#06b6d4" : "#f43f5e";
  const bg = isOnline ? "#083344" : "#4c0519";

  return L.divIcon({
    className: "custom-leaflet-node",
    html: `
      <div style="
        width: 32px;
        height: 32px;
        background: ${bg};
        border: 2px solid ${color};
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-family: monospace;
        font-size: 10px;
        font-weight: bold;
        box-shadow: 0 0 10px ${color}80;
      ">
        ${nodeId.replace("Node-", "N")}
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16]
  });
};

const createGatewayIcon = (status: string) => {
  const isOnline = status === "ONLINE";
  const color = isOnline ? "#10b981" : "#f43f5e";
  const bg = isOnline ? "#064e3b" : "#4c0519";

  return L.divIcon({
    className: "custom-leaflet-gw",
    html: `
      <div style="
        width: 36px;
        height: 36px;
        background: ${bg};
        border: 2px solid ${color};
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-family: monospace;
        font-size: 11px;
        font-weight: bold;
        box-shadow: 0 0 14px ${color}90;
      ">
        GW1
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 18]
  });
};

interface MapPageProps {
  nodes: NodeItem[];
  gateway: GatewayItem | null;
}

export const MapPage: React.FC<MapPageProps> = ({ nodes, gateway }) => {
  const [selectedNode, setSelectedNode] = useState<NodeItem | null>(null);

  // Gateway Base Coordinate
  const gwCoords: [number, number] = [37.7740, -122.4180];

  return (
    <div className="space-y-4">
      {/* Bento Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#141416] border border-[#262629] rounded-sm p-4">
        <div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#10B981]" />
            <h2 className="text-xs font-mono font-bold tracking-widest text-white uppercase">
              Tactical Geospatial Node Deployment Map
            </h2>
          </div>
          <p className="text-[11px] text-[#94A3B8] font-mono mt-0.5">
            Real-time GPS tracking of field nodes, mesh relays, and central gateway coverage radiuses.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono text-[#94A3B8]">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#10B981]" /> Field Node
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#3B82F6]" /> Gateway Hub
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#EF4444]" /> Offline Node
          </span>
        </div>
      </div>

      {/* Main Grid: Map Container (8 cols) + Node GPS Inspector (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* Leaflet Map (8 cols) */}
        <div className="lg:col-span-8 bg-[#141416] border border-[#262629] rounded-sm overflow-hidden h-[540px] relative shadow-lg">
          <MapContainer
            center={gwCoords}
            zoom={14}
            scrollWheelZoom={true}
            className="w-full h-full z-10"
          >
            {/* OpenStreetMap Tile Layer (Dark styled via CSS filter) */}
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              className="map-tiles"
            />

            {/* Gateway Marker & LoRa / Wi-Fi Coverage Radiuses */}
            <Marker position={gwCoords} icon={createGatewayIcon(gateway?.status || "ONLINE")}>
              <Popup>
                <div className="font-mono text-xs text-slate-900">
                  <div className="font-bold text-sm text-cyan-900">{gateway?.gateway_name || "Gateway-01"}</div>
                  <div>IP: {gateway?.ip_address}</div>
                  <div>Status: {gateway?.status}</div>
                  <div>Internet Backhaul: {gateway?.is_internet_available ? "Active (Fiber)" : "Backup (Satellite)"}</div>
                </div>
              </Popup>
            </Marker>

            {/* Gateway 1.2km LoRa Coverage Circle */}
            <Circle
              center={gwCoords}
              radius={1200}
              pathOptions={{ color: "#3B82F6", fillColor: "#3B82F6", fillOpacity: 0.08, weight: 1.5, dashArray: "5, 5" }}
            />

            {/* Gateway 400m Wi-Fi Coverage Circle */}
            <Circle
              center={gwCoords}
              radius={400}
              pathOptions={{ color: "#10B981", fillColor: "#10B981", fillOpacity: 0.15, weight: 1.5 }}
            />

            {/* Node Markers & Connection Polylines to Gateway */}
            {nodes.map((node) => {
              const nodePos: [number, number] = [node.latitude, node.longitude];
              const isOnline = node.status === "ONLINE";

              return (
                <React.Fragment key={node.id}>
                  {/* Visual RF link line from node to gateway */}
                  <Polyline
                    positions={[nodePos, gwCoords]}
                    pathOptions={{
                      color: isOnline ? (node.connection_type === "WIFI" ? "#3B82F6" : "#10B981") : "#EF4444",
                      weight: isOnline ? 2 : 1,
                      dashArray: node.connection_type === "LORA_MESH" || !isOnline ? "6, 4" : undefined,
                      opacity: isOnline ? 0.7 : 0.3
                    }}
                  />

                  <Marker
                    position={nodePos}
                    icon={createNodeIcon(node.id, node.status)}
                    eventHandlers={{
                      click: () => setSelectedNode(node)
                    }}
                  >
                    <Popup>
                      <div className="font-mono text-xs text-slate-900 p-1">
                        <div className="font-bold text-sm text-cyan-800">{node.id} ({node.node_name})</div>
                        <div className="mt-1">Status: <span className="font-bold">{node.status}</span></div>
                        <div>Medium: {node.connection_type}</div>
                        <div>Battery: {node.battery}% ({node.battery_voltage}V)</div>
                        <div>Signal: {node.signal_strength} dBm</div>
                        <div>Queue Depth: {node.local_queue?.length || 0} msgs</div>
                        <div>Altitude: {node.altitude}m AMSL</div>
                      </div>
                    </Popup>
                  </Marker>
                </React.Fragment>
              );
            })}
          </MapContainer>

          {/* Map Overlay Badge */}
          <div className="absolute bottom-3 left-3 z-20 bg-[#0A0A0B]/90 border border-[#262629] px-2.5 py-1 rounded-sm text-[10px] font-mono text-[#94A3B8] backdrop-blur-xs">
            Coordinates: WGS84 GPS • Map tiles: OpenStreetMap
          </div>
        </div>

        {/* Node Geospatial Coordinate List (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          
          <div className="bg-[#141416] border border-[#262629] rounded-sm p-4">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#262629]/70">
              <div className="flex items-center gap-2">
                <NavIcon className="w-3.5 h-3.5 text-[#10B981]" />
                <span className="text-[11px] font-mono font-bold tracking-widest text-[#94A3B8] uppercase">
                  Deployed Node Positions
                </span>
              </div>
              <span className="text-[10px] font-mono text-[#64748B]">{nodes.length} Nodes</span>
            </div>

            <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
              {nodes.map((node) => (
                <div
                  key={node.id}
                  onClick={() => setSelectedNode(node)}
                  className={`p-2.5 rounded-sm border text-xs font-mono transition-all cursor-pointer ${
                    selectedNode?.id === node.id
                      ? "bg-[#10B981]/10 border-[#10B981]/40 text-white"
                      : "bg-[#0A0A0B] border-[#262629] text-[#E2E8F0] hover:border-[#3F3F46]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">{node.id}</span>
                    <span className={`text-[9px] px-1.5 py-0.2 rounded-sm border font-bold ${
                      node.status === "ONLINE"
                        ? "bg-[#10B981]/10 border-[#10B981]/30 text-[#10B981]"
                        : "bg-[#EF4444]/10 border-[#EF4444]/30 text-[#EF4444]"
                    }`}>
                      {node.status}
                    </span>
                  </div>

                  <div className="text-[11px] text-[#94A3B8] mt-1.5 flex items-center justify-between">
                    <span>Lat: {node.latitude.toFixed(4)}</span>
                    <span>Lon: {node.longitude.toFixed(4)}</span>
                  </div>

                  <div className="text-[10px] text-[#64748B] mt-1 flex items-center justify-between border-t border-[#262629]/50 pt-1">
                    <span>Alt: {node.altitude}m</span>
                    <span>RSSI: {node.signal_strength} dBm</span>
                    <span>Bat: {node.battery}%</span>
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
