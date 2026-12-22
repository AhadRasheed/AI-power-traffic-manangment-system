import React, { useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { AgentState, CityMetricsSnapshot, CommMessage, CommMessageType } from '../types/traffic';

interface ControlCenterSectionProps {
  metrics: CityMetricsSnapshot;
  agents: AgentState[];
  commLog: CommMessage[];
  selectedAgentId: string | null;
  onSelectAgent: (agentId: string, focusCam?: boolean) => void;
}

const LOG_FILTERS: { id: 'all' | CommMessageType; label: string }[] = [
  { id: 'all', label: 'All Events' },
  { id: 'decision', label: 'DQN Decisions' },
  { id: 'congestion', label: 'Congestion' },
  { id: 'emergency', label: 'Emergency' },
  { id: 'density', label: 'Telemetry' },
];

export const ControlCenterSection: React.FC<ControlCenterSectionProps> = ({
  metrics,
  agents,
  commLog,
  selectedAgentId,
  onSelectAgent,
}) => {
  const [logFilter, setLogFilter] = useState<'all' | CommMessageType>('all');

  const filteredLog = useMemo(() => {
    if (logFilter === 'all') return commLog.slice(0, 16);
    return commLog.filter((m) => m.type === logFilter).slice(0, 16);
  }, [commLog, logFilter]);

  return (
    <section
      id="ai-agents"
      className="max-w-[1440px] mx-auto px-4 lg:px-8 py-14"
    >
      {/* City Status Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="font-mono-tabular text-xs tracking-[0.16em] text-cyan-400 uppercase mb-1.5">
            Central Traffic Management Control Centre
          </p>
          <h2 className="font-display text-2xl lg:text-3xl font-bold text-white tracking-tight">
            City Status & Multi-Agent Operations
          </h2>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400 font-mono-tabular">
          <Lock className="w-3.5 h-3.5 text-sky-400" />
          Department-Level Monitoring · Sim Time {metrics.simTimeFormatted}
        </div>
      </div>

      {/* 6 City Status Metrics (Full width horizontal strip) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
        <div className="surface-panel rounded-lg p-4">
          <p className="text-[11px] text-slate-400">Connected Intersections</p>
          <p className="font-mono-tabular text-2xl font-bold text-white mt-1">
            {metrics.connectedIntersections}
          </p>
        </div>
        <div className="surface-panel rounded-lg p-4">
          <p className="text-[11px] text-slate-400">Active AI Agents</p>
          <p className="font-mono-tabular text-2xl font-bold text-cyan-300 mt-1">
            {metrics.activeAgents}
          </p>
        </div>
        <div className="surface-panel rounded-lg p-4">
          <p className="text-[11px] text-slate-400">Detected Vehicles</p>
          <p className="font-mono-tabular text-2xl font-bold text-white mt-1">
            {metrics.totalVehicles}
          </p>
        </div>
        <div className="surface-panel rounded-lg p-4">
          <p className="text-[11px] text-slate-400">Avg Traffic Density</p>
          <p className="font-mono-tabular text-2xl font-bold text-amber-300 mt-1">
            {metrics.avgDensityPercent}%
          </p>
        </div>
        <div className="surface-panel rounded-lg p-4">
          <p className="text-[11px] text-slate-400">Congested Roads</p>
          <p className="font-mono-tabular text-2xl font-bold text-orange-400 mt-1">
            {metrics.congestedRoads}
          </p>
        </div>
        <div className="surface-panel rounded-lg p-4">
          <p className="text-[11px] text-slate-400">Active Emergencies</p>
          <p
            className={`font-mono-tabular text-2xl font-bold mt-1 ${
              metrics.activeEmergencies > 0 ? 'text-red-400' : 'text-emerald-400'
            }`}
          >
            {metrics.activeEmergencies}
          </p>
        </div>
      </div>

      {/* Main Split: 25 AI Agent Matrix (Left) + Machine-to-Machine Comm Log (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Interactive 5x5 Agent Controller Grid */}
        <div className="lg:col-span-7 surface-panel rounded-lg p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-800">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Intersection AI Agent Matrix (AGENT_01 – AGENT_25)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Select any agent to open its live decision inspector and focus the 3D camera.
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-sm bg-cyan-400" /> Active
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-sm bg-amber-400" /> Congested
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-sm bg-red-500" /> Emergency
              </span>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2.5 pt-4 flex-1">
            {agents.map((ag) => {
              const isSelected = selectedAgentId === ag.id;
              const borderStyle = ag.emergencyLocked
                ? 'border-red-500/80 bg-red-950/50'
                : ag.densityPercent >= 65
                ? 'border-amber-500/50 bg-amber-950/30'
                : isSelected
                ? 'border-cyan-400 bg-cyan-950/50'
                : 'border-slate-700/70 bg-slate-900/60 hover:border-sky-400/60';
              return (
                <button
                  key={ag.id}
                  type="button"
                  onClick={() => onSelectAgent(ag.id, true)}
                  className={`rounded p-2.5 text-left border transition-colors cursor-pointer ${borderStyle}`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono-tabular text-[10px] font-semibold text-white truncate">
                      {ag.id.replace('AGENT_', 'A')}
                    </span>
                    <span
                      className={`font-mono-tabular text-[10px] ${
                        ag.emergencyLocked
                          ? 'text-red-300'
                          : ag.densityPercent >= 65
                          ? 'text-amber-300'
                          : 'text-cyan-300'
                      }`}
                    >
                      {ag.totalVehicles}v
                    </span>
                  </div>
                  <p className="font-mono-tabular text-[11px] text-slate-300 mt-1">
                    {ag.targetAxis === 'NS' ? 'NS' : 'EW'} · {ag.greenDuration}s
                  </p>
                  <p className="text-[10px] text-slate-400 truncate mt-0.5">{ag.densityPercent}% load</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* AI Network Telemetry & M2M Communication Log */}
        <div className="lg:col-span-5 surface-panel rounded-lg p-5 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              {/* Animated voice/comm wave icon representing M2M communication */}
              <div className="flex items-center gap-0.5 h-4 px-1.5 rounded bg-cyan-950/70 border border-cyan-500/30" aria-hidden="true">
                {[0, 1, 2, 3].map((b) => (
                  <span
                    key={b}
                    className="w-0.5 h-3 bg-cyan-400 rounded-full animate-wave-bar"
                    style={{ animationDelay: `${b * 0.16}s` }}
                  />
                ))}
              </div>
              <div>
                <h3 className="font-display text-base font-semibold text-white">
                  AI Communication Log
                </h3>
                <p className="text-[11px] text-slate-400">
                  Machine-to-machine packets · {metrics.activeCommPackets} in flight · {metrics.agentsDecidingCount} deciding
                </p>
              </div>
            </div>
          </div>

          {/* Filter controls */}
          <div className="flex flex-wrap items-center gap-1 py-3 border-b border-slate-800/80">
            {LOG_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setLogFilter(f.id)}
                className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  logFilter === f.id
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Structured Log Stream */}
          <div className="mt-3 space-y-2 max-h-[340px] overflow-y-auto pr-1 flex-1">
            {filteredLog.map((msg) => {
              const accent =
                msg.type === 'emergency'
                  ? 'text-red-400'
                  : msg.type === 'congestion'
                  ? 'text-amber-400'
                  : msg.type === 'clear'
                  ? 'text-emerald-400'
                  : msg.type === 'decision'
                  ? 'text-cyan-300'
                  : 'text-sky-400';
              return (
                <div
                  key={msg.id}
                  className="rounded bg-slate-900/75 border border-slate-800/90 px-3 py-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className={`font-mono-tabular font-semibold ${accent}`}>
                      {msg.from} → {msg.to}
                    </span>
                    <span className="font-mono-tabular text-[10px] text-slate-500">
                      {msg.timestamp}
                    </span>
                  </div>
                  <p className="text-slate-300 leading-snug">{msg.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
