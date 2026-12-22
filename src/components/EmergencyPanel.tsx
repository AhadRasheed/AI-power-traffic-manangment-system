import React from 'react';
import { Camera, Navigation, ShieldCheck, Siren } from 'lucide-react';
import { AmbulanceState } from '../types/traffic';

interface EmergencyPanelProps {
  ambulance: AmbulanceState;
  onTrigger: () => void;
  onClear: () => void;
  onFollowCamera: () => void;
}

export const EmergencyPanel: React.FC<EmergencyPanelProps> = ({
  ambulance,
  onTrigger,
  onClear,
  onFollowCamera,
}) => {
  return (
    <section
      id="emergency"
      className="max-w-[1440px] mx-auto px-4 lg:px-8 py-14 border-t border-slate-800/80"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="font-mono-tabular text-xs tracking-[0.16em] text-red-400 uppercase mb-1.5">
            Simulated CNN Vision & Corridor Preemption
          </p>
          <h2 className="font-display text-2xl lg:text-3xl font-bold text-white tracking-tight">
            AI Ambulance Detection & Emergency Priority
          </h2>
          <p className="text-sm text-slate-400 mt-1.5 max-w-2xl">
            Demonstrates how a separate CNN computer vision detector identifies an emergency vehicle on traffic camera feeds, broadcasts its tracking vector across neighboring agents, and applies safe yellow and all-red clearance transitions before enabling the priority corridor.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {ambulance.active && (
            <button
              type="button"
              onClick={onFollowCamera}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded bg-slate-800 border border-slate-600/70 text-xs font-medium text-white hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <Navigation className="w-3.5 h-3.5 text-cyan-400" />
              Follow Ambulance
            </button>
          )}
          <button
            type="button"
            onClick={ambulance.active ? onClear : onTrigger}
            className={`flex items-center gap-2 px-4 py-2 rounded text-xs font-semibold transition-colors cursor-pointer ${
              ambulance.active
                ? 'bg-slate-800 text-red-300 border border-red-500/50 hover:bg-red-950'
                : 'bg-red-600 text-white hover:bg-red-500'
            }`}
          >
            <Siren className="w-4 h-4" />
            {ambulance.active ? 'End Emergency Demo' : 'Launch Simulated Ambulance'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Simulated Traffic Camera CNN Feed */}
        <div
          className={`lg:col-span-5 rounded-lg p-5 flex flex-col justify-between ${
            ambulance.active ? 'surface-hud-emergency animate-emergency-border' : 'surface-panel'
          }`}
        >
          <div className="flex items-center justify-between text-xs mb-3">
            <span className="flex items-center gap-1.5 font-mono-tabular text-slate-200">
              <Camera className="w-3.5 h-3.5 text-cyan-400" />
              {ambulance.cameraId} · Traffic Camera Feed
            </span>
            <span
              className={`font-mono-tabular font-semibold ${
                ambulance.active ? 'text-red-400' : 'text-slate-400'
              }`}
            >
              {ambulance.active ? 'DETECTION LOCKED' : 'MONITORING'}
            </span>
          </div>

          {/* Crisp procedural SVG road-camera detection frame */}
          <div className="relative rounded overflow-hidden bg-[#060d1b] border border-slate-700/70 aspect-[16/10] w-full">
            <svg viewBox="0 0 400 250" className="w-full h-full" aria-label="Simulated CNN Ambulance Detection Feed">
              {/* Road perspective background */}
              <rect width="400" height="250" fill="#071021" />
              <polygon points="0,250 155,72 245,72 400,250" fill="#131c2e" />
              <line x1="200" y1="72" x2="200" y2="250" stroke="#fbbf24" strokeWidth="2.5" strokeDasharray="10 10" opacity="0.65" />
              <line x1="155" y1="72" x2="0" y2="250" stroke="#38bdf8" strokeWidth="1.5" opacity="0.4" />
              <line x1="245" y1="72" x2="400" y2="250" stroke="#38bdf8" strokeWidth="1.5" opacity="0.4" />
              {/* Distant skyline blocks */}
              <rect x="24" y="20" width="42" height="58" fill="#0f1e36" />
              <rect x="74" y="34" width="36" height="44" fill="#11223d" />
              <rect x="290" y="28" width="48" height="50" fill="#10203a" />
              <rect x="344" y="14" width="38" height="64" fill="#0d1a30" />

              {/* Subtle scanline grid */}
              <line x1="0" y1="125" x2="400" y2="125" stroke="#38bdf8" strokeWidth="0.5" opacity="0.18" />
              <line x1="200" y1="0" x2="200" y2="250" stroke="#38bdf8" strokeWidth="0.5" opacity="0.18" />

              {/* Regular background vehicle */}
              <g opacity="0.72">
                <rect x="148" y="96" width="24" height="16" rx="2" fill="#475569" />
                <rect x="151" y="98" width="18" height="7" rx="1" fill="#1e293b" />
              </g>

              {/* Ambulance silhouette + CNN bounding box when active */}
              {ambulance.active ? (
                <g>
                  <rect x="182" y="114" width="76" height="64" rx="4" fill="#f8fafc" />
                  <rect x="182" y="146" width="76" height="11" fill="#ef4444" />
                  <rect x="194" y="122" width="52" height="18" rx="2" fill="#0f172a" />
                  {/* Flashing lightbar */}
                  <rect x="196" y="106" width="22" height="7" rx="2" fill="#ef4444" />
                  <rect x="222" y="106" width="22" height="7" rx="2" fill="#38bdf8" />
                  {/* Red cross */}
                  <rect x="217" y="160" width="6" height="14" fill="#ef4444" />
                  <rect x="213" y="164" width="14" height="6" fill="#ef4444" />

                  {/* CNN Detection Bounding Box */}
                  <rect
                    x="170"
                    y="98"
                    width="100"
                    height="92"
                    fill="rgba(239, 68, 68, 0.08)"
                    stroke="#ef4444"
                    strokeWidth="2.5"
                  />
                  <rect x="170" y="78" width="136" height="20" fill="#ef4444" />
                  <text
                    x="176"
                    y="92"
                    fill="#ffffff"
                    fontSize="11"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="600"
                  >
                    AMBULANCE {(ambulance.confidence * 100).toFixed(1)}%
                  </text>
                  {/* Velocity vector arrow */}
                  <line x1="220" y1="190" x2="220" y2="218" stroke="#f87171" strokeWidth="2" strokeDasharray="4 3" />
                  <polygon points="215,216 225,216 220,224" fill="#f87171" />
                </g>
              ) : (
                <text
                  x="200"
                  y="148"
                  textAnchor="middle"
                  fill="#64748b"
                  fontSize="12"
                  fontFamily="JetBrains Mono, monospace"
                >
                  AWAITING EMERGENCY VEHICLE IN FRAME
                </text>
              )}
            </svg>
          </div>

          <p className="text-[11px] text-slate-400 mt-3 leading-relaxed">
            Prototype note: Bounding box coordinates and detection confidence are simulated in real time to demonstrate the planned CNN computer vision pipeline.
          </p>
        </div>

        {/* Right: Structured Emergency Information Panel & Corridor Progress */}
        <div className="lg:col-span-7 surface-panel rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-display text-base font-bold tracking-wider text-white">
                {ambulance.active ? 'EMERGENCY RESPONSE ACTIVE' : 'EMERGENCY RESPONSE STANDBY'}
              </h3>
              <span
                className={`text-xs font-mono-tabular font-medium ${
                  ambulance.active ? 'text-red-400' : 'text-emerald-400'
                }`}
              >
                {ambulance.priorityStatus}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-4 gap-x-4 py-5 text-sm border-b border-slate-800/80">
              <div>
                <p className="text-[11px] text-slate-400">Vehicle</p>
                <p className="font-medium text-white mt-0.5">Ambulance</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Detection</p>
                <p className="font-medium text-white mt-0.5">CNN Computer Vision</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Tracking</p>
                <p className="font-medium text-white mt-0.5">Camera-Based Tracking</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Priority Mode</p>
                <p className="font-medium text-white mt-0.5">Emergency Route</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Estimated Speed</p>
                <p className="font-mono-tabular font-medium text-white mt-0.5">
                  {ambulance.active ? `${ambulance.speedKmh} km/h` : '—'}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Next Intersection</p>
                <p className="font-mono-tabular font-medium text-cyan-300 mt-0.5">
                  {ambulance.nextAgentId ?? 'None'}
                </p>
              </div>
            </div>

            {/* Prioritized Intersection Route Nodes */}
            <div className="py-5">
              <p className="text-xs text-slate-400 mb-3">
                Coordinated Emergency Corridor Route ({ambulance.directionLabel})
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                {ambulance.route.map((node) => {
                  const style =
                    node.status === 'cleared'
                      ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-300'
                      : node.status === 'preparing'
                      ? 'bg-amber-950/70 border-amber-500/60 text-amber-300'
                      : node.status === 'passed'
                      ? 'bg-slate-900 border-sky-500/40 text-sky-300'
                      : 'bg-slate-900/70 border-slate-700/70 text-slate-400';
                  return (
                    <div key={node.agentId} className={`rounded border px-2.5 py-2 text-center ${style}`}>
                      <p className="font-mono-tabular text-[11px] font-semibold">{node.agentId}</p>
                      <p className="text-[10px] capitalize mt-0.5 opacity-90">{node.status}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Safety Transition Guarantee */}
          <div className="rounded bg-slate-900/80 border border-slate-700/70 p-3.5 flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed">
              <p className="font-medium text-slate-100">
                Safe Signal Sequencing Active: {ambulance.transitionNote}
              </p>
              <p className="text-slate-400 mt-0.5">
                Conflicting movements never snap straight to red. Every preempted intersection executes a controlled Yellow clearance followed by an All-Red pedestrian protection buffer before locking Emergency Green.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
