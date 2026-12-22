import React, { useState } from 'react';
import { CityMetricsSnapshot } from '../types/traffic';

interface NetworkArchitectureSectionProps {
  metrics: CityMetricsSnapshot;
}

const LAYERS = [
  {
    id: 'cameras',
    title: 'City Traffic Cameras',
    scale: '~1,000 Feeds (City Vision)',
    summary:
      'Multiple CCTV and intersection cameras monitor lane approaches. Cameras do not each receive an independent agent; instead, feeds are grouped by traffic-control zone to optimize compute and avoid redundant decisions.',
  },
  {
    id: 'zones',
    title: 'Zone Perception & CNN Layer',
    scale: '250 Traffic-Control Zones',
    summary:
      'Aggregated camera streams extract real-time vehicle counts, lane occupancy, queue lengths, and CNN-based ambulance detections with direction and velocity vectors.',
  },
  {
    id: 'agents',
    title: 'Cooperative DQN Agents',
    scale: '25 Simulated / 250+ Citywide',
    summary:
      'Each intersection or control zone runs an independent DQN reinforcement learning controller connected to neighboring agents via a low-latency mesh for inflow balancing and green-wave coordination.',
  },
  {
    id: 'central',
    title: 'Central Management Platform',
    scale: 'Department Operations',
    summary:
      'Receives structured machine-to-machine logs, emergency alerts, and city-wide health metrics for traffic engineers while preserving safe signal transition interlocks.',
  },
  {
    id: 'public',
    title: 'Public Traffic Information',
    scale: 'Citizen Portal',
    summary:
      'Publishes anonymized road congestion statuses (Low, Moderate, Heavy), travel conditions, and corridor advisories to citizens before they travel.',
  },
];

export const NetworkArchitectureSection: React.FC<NetworkArchitectureSectionProps> = ({
  metrics,
}) => {
  const [selectedLayer, setSelectedLayer] = useState<string>('agents');
  const active = LAYERS.find((l) => l.id === selectedLayer) ?? LAYERS[2];

  return (
    <section
      id="network"
      className="max-w-[1440px] mx-auto px-4 lg:px-8 py-14 border-t border-slate-800/80"
    >
      <div className="mb-8">
        <p className="font-mono-tabular text-xs tracking-[0.16em] text-cyan-400 uppercase mb-1.5">
          City-Wide Multi-Agent Scalability
        </p>
        <h2 className="font-display text-2xl lg:text-3xl font-bold text-white tracking-tight">
          Communication Network & Zone-Grouped Architecture
        </h2>
        <p className="text-sm text-slate-400 mt-1.5 max-w-3xl">
          Rather than assigning one AI agent per camera, UrbanMind AI groups multiple camera feeds into logical traffic-control zones. Each intersection agent communicates across a single cooperative network to synchronize signals and share emergency alerts city-wide.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Interactive SVG Topology Schematic */}
        <div className="lg:col-span-8 surface-panel rounded-lg p-5 flex items-center justify-center overflow-x-auto">
          <svg
            viewBox="0 0 760 280"
            className="w-full min-w-[600px] h-auto"
            role="img"
            aria-label="UrbanMind AI city-wide network hierarchy diagram"
          >
            <defs>
              <linearGradient id="edgeGlow" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.25" />
                <stop offset="50%" stopColor="#22d3ee" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.25" />
              </linearGradient>
            </defs>

            {/* Connecting flow links */}
            <g stroke="url(#edgeGlow)" strokeWidth="2" fill="none">
              <path d="M 135 55 L 205 90" />
              <path d="M 135 140 L 205 140" />
              <path d="M 135 225 L 205 190" />

              <path d="M 335 90 L 395 110" />
              <path d="M 335 190 L 395 170" />

              <path d="M 525 140 L 585 92" />
              <path d="M 525 140 L 585 188" />
            </g>

            {/* Animated pulse dots representing live M2M telemetry */}
            <circle r="3.5" fill="#22d3ee">
              <animateMotion dur="2.8s" repeatCount="indefinite" path="M 135 55 L 205 90" />
            </circle>
            <circle r="3.5" fill="#22d3ee">
              <animateMotion dur="2.4s" repeatCount="indefinite" path="M 135 140 L 205 140" />
            </circle>
            <circle r="3.5" fill="#ef4444">
              <animateMotion dur="2.1s" repeatCount="indefinite" path="M 335 90 L 395 110" />
            </circle>
            <circle r="3.5" fill="#22c55e">
              <animateMotion dur="2.6s" repeatCount="indefinite" path="M 525 140 L 585 188" />
            </circle>

            {/* Node 1: Cameras */}
            <g
              onClick={() => setSelectedLayer('cameras')}
              className="cursor-pointer"
            >
              <rect
                x="15"
                y="28"
                width="120"
                height="224"
                rx="8"
                fill={selectedLayer === 'cameras' ? '#0f2947' : '#091529'}
                stroke={selectedLayer === 'cameras' ? '#22d3ee' : '#1e3a5f'}
                strokeWidth="1.5"
              />
              <text x="75" y="64" textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="600">
                CAMERA LAYER
              </text>
              <text x="75" y="88" textAnchor="middle" fill="#f8fafc" fontSize="15" fontWeight="700" fontFamily="Oxanium, sans-serif">
                ~1,000
              </text>
              <text x="75" y="106" textAnchor="middle" fill="#94a3b8" fontSize="10">
                Traffic Cameras
              </text>
              {[132, 160, 188, 216].map((y, idx) => (
                <g key={y}>
                  <rect x="30" y={y} width="90" height="20" rx="4" fill="#0d1e36" stroke="#22d3ee" strokeOpacity="0.3" />
                  <text x="75" y={y + 13} textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                    Zone Cluster {idx + 1}
                  </text>
                </g>
              ))}
            </g>

            {/* Node 2: Zone Perception */}
            <g onClick={() => setSelectedLayer('zones')} className="cursor-pointer">
              <rect
                x="205"
                y="54"
                width="130"
                height="172"
                rx="8"
                fill={selectedLayer === 'zones' ? '#0f2947' : '#091529'}
                stroke={selectedLayer === 'zones' ? '#22d3ee' : '#1e3a5f'}
                strokeWidth="1.5"
              />
              <text x="270" y="84" textAnchor="middle" fill="#38bdf8" fontSize="10.5" fontWeight="600">
                PERCEPTION
              </text>
              <text x="270" y="108" textAnchor="middle" fill="#f8fafc" fontSize="13" fontWeight="700" fontFamily="Oxanium, sans-serif">
                CV + CNN
              </text>
              <text x="270" y="132" textAnchor="middle" fill="#cbd5e1" fontSize="10">
                Vehicle Counting
              </text>
              <text x="270" y="150" textAnchor="middle" fill="#cbd5e1" fontSize="10">
                Queue Estimation
              </text>
              <text x="270" y="176" textAnchor="middle" fill="#f87171" fontSize="10" fontWeight="600">
                Ambulance Detector
              </text>
              <text x="270" y="198" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
                Grouped 3–4 cams / zone
              </text>
            </g>

            {/* Node 3: Multi-Agent DQN Mesh */}
            <g onClick={() => setSelectedLayer('agents')} className="cursor-pointer">
              <rect
                x="395"
                y="40"
                width="130"
                height="200"
                rx="8"
                fill={selectedLayer === 'agents' ? '#0f2947' : '#091529'}
                stroke={selectedLayer === 'agents' ? '#22d3ee' : '#1e3a5f'}
                strokeWidth="1.5"
              />
              <text x="460" y="68" textAnchor="middle" fill="#38bdf8" fontSize="10.5" fontWeight="600">
                AI AGENT MESH
              </text>
              <text x="460" y="92" textAnchor="middle" fill="#f8fafc" fontSize="15" fontWeight="700" fontFamily="Oxanium, sans-serif">
                {metrics.activeAgents} Active
              </text>
              <text x="460" y="108" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
                (Prototype 5×5 Grid)
              </text>
              {/* Small 3x3 cooperative mesh glyph */}
              <g stroke="#22d3ee" strokeOpacity="0.65" strokeWidth="1.2">
                <line x1="430" y1="138" x2="490" y2="138" />
                <line x1="430" y1="168" x2="490" y2="168" />
                <line x1="430" y1="198" x2="490" y2="198" />
                <line x1="430" y1="138" x2="430" y2="198" />
                <line x1="460" y1="138" x2="460" y2="198" />
                <line x1="490" y1="138" x2="490" y2="198" />
              </g>
              {[138, 168, 198].map((ny) =>
                [430, 460, 490].map((nx) => (
                  <circle
                    key={`${nx}-${ny}`}
                    cx={nx}
                    cy={ny}
                    r="5"
                    fill={nx === 460 && ny === 168 ? '#ef4444' : '#22d3ee'}
                  />
                ))
              )}
              <text x="460" y="224" textAnchor="middle" fill="#cbd5e1" fontSize="9.5">
                Peer-to-Peer Signals
              </text>
            </g>

            {/* Node 4: Central Platform */}
            <g onClick={() => setSelectedLayer('central')} className="cursor-pointer">
              <rect
                x="585"
                y="34"
                width="160"
                height="94"
                rx="8"
                fill={selectedLayer === 'central' ? '#0f2947' : '#091529'}
                stroke={selectedLayer === 'central' ? '#22d3ee' : '#1e3a5f'}
                strokeWidth="1.5"
              />
              <text x="665" y="62" textAnchor="middle" fill="#38bdf8" fontSize="10" fontWeight="600">
                CENTRAL PLATFORM
              </text>
              <text x="665" y="84" textAnchor="middle" fill="#f8fafc" fontSize="12.5" fontWeight="700">
                Traffic Control Dept.
              </text>
              <text x="665" y="106" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
                M2M Logs · Safety Alerts
              </text>
            </g>

            {/* Node 5: Public Portal */}
            <g onClick={() => setSelectedLayer('public')} className="cursor-pointer">
              <rect
                x="585"
                y="152"
                width="160"
                height="94"
                rx="8"
                fill={selectedLayer === 'public' ? '#0f2947' : '#091529'}
                stroke={selectedLayer === 'public' ? '#22d3ee' : '#1e3a5f'}
                strokeWidth="1.5"
              />
              <text x="665" y="180" textAnchor="middle" fill="#34d399" fontSize="10" fontWeight="600">
                PUBLIC PORTAL
              </text>
              <text x="665" y="202" textAnchor="middle" fill="#f8fafc" fontSize="12.5" fontWeight="700">
                Citizen Traffic Map
              </text>
              <text x="665" y="224" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
                Live Road Flow Advisories
              </text>
            </g>
          </svg>
        </div>

        {/* Selected Layer Explanation */}
        <div className="lg:col-span-4 surface-panel rounded-lg p-5 flex flex-col justify-between">
          <div>
            <p className="font-mono-tabular text-[11px] text-cyan-400 uppercase tracking-wider">
              {active.scale}
            </p>
            <h3 className="font-display text-xl font-bold text-white mt-1.5">{active.title}</h3>
            <p className="text-sm text-slate-300 leading-relaxed mt-3">{active.summary}</p>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-5 mt-5 border-t border-slate-800">
            {LAYERS.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setSelectedLayer(l.id)}
                className={`px-2.5 py-1.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                  selectedLayer === l.id
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-700/70'
                }`}
              >
                {l.title.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
