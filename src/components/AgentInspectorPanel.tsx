import React from 'react';
import { ChevronLeft, ChevronRight, Crosshair, X } from 'lucide-react';
import { AgentState, SignalPhase } from '../types/traffic';

interface AgentInspectorPanelProps {
  agent: AgentState;
  onClose: () => void;
  onFocusCamera: () => void;
  onPrev: () => void;
  onNext: () => void;
}

function phaseLabel(phase: SignalPhase): { label: string; colorClass: string } {
  switch (phase) {
    case SignalPhase.EMERGENCY_NS_GREEN:
      return { label: 'EMERGENCY NS GREEN', colorClass: 'text-red-300' };
    case SignalPhase.EMERGENCY_EW_GREEN:
      return { label: 'EMERGENCY EW GREEN', colorClass: 'text-red-300' };
    case SignalPhase.NS_GREEN:
      return { label: 'NORTH-SOUTH GREEN', colorClass: 'text-emerald-400' };
    case SignalPhase.EW_GREEN:
      return { label: 'EAST-WEST GREEN', colorClass: 'text-emerald-400' };
    case SignalPhase.NS_YELLOW:
    case SignalPhase.EW_YELLOW:
      return { label: 'YELLOW CLEARANCE', colorClass: 'text-amber-400' };
    default:
      return { label: 'ALL-RED SAFETY BUFFER', colorClass: 'text-orange-400' };
  }
}

export const AgentInspectorPanel: React.FC<AgentInspectorPanelProps> = ({
  agent,
  onClose,
  onFocusCamera,
  onPrev,
  onNext,
}) => {
  const sigInfo = phaseLabel(agent.phase);
  const statusColor =
    agent.status === 'Emergency Priority'
      ? 'text-red-400'
      : agent.status === 'Congested'
      ? 'text-amber-400'
      : agent.status === 'Coordinating'
      ? 'text-cyan-300'
      : 'text-emerald-400';

  return (
    <div
      className={`w-[300px] sm:w-[320px] rounded-lg p-4 shadow-2xl ${
        agent.emergencyLocked ? 'surface-hud-emergency animate-emergency-border' : 'surface-hud'
      }`}
    >
      <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-700/60">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-display text-sm font-bold tracking-wider text-white">
              {agent.id} — DECISION
            </h3>
          </div>
          <p className="text-[11px] text-slate-400 truncate mt-0.5">
            {agent.location} · {agent.zone}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors cursor-pointer"
          aria-label="Close Agent Inspector"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Approach Vehicle Counts */}
      <div className="grid grid-cols-2 gap-2 py-3 border-b border-slate-700/50 text-xs">
        <div className="flex items-center justify-between px-2.5 py-1.5 rounded bg-slate-900/70">
          <span className="text-slate-400">North</span>
          <span className="font-mono-tabular font-semibold text-white">
            {agent.counts.north} vehicles
          </span>
        </div>
        <div className="flex items-center justify-between px-2.5 py-1.5 rounded bg-slate-900/70">
          <span className="text-slate-400">South</span>
          <span className="font-mono-tabular font-semibold text-white">
            {agent.counts.south} vehicles
          </span>
        </div>
        <div className="flex items-center justify-between px-2.5 py-1.5 rounded bg-slate-900/70">
          <span className="text-slate-400">East</span>
          <span className="font-mono-tabular font-semibold text-white">
            {agent.counts.east} vehicles
          </span>
        </div>
        <div className="flex items-center justify-between px-2.5 py-1.5 rounded bg-slate-900/70">
          <span className="text-slate-400">West</span>
          <span className="font-mono-tabular font-semibold text-white">
            {agent.counts.west} vehicles
          </span>
        </div>
      </div>

      {/* Signal & DQN Decision Telemetry */}
      <div className="space-y-2 py-3 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Signal State</span>
          <span className={`font-mono-tabular font-semibold ${sigInfo.colorClass}`}>
            {sigInfo.label}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Operational Status</span>
          <span className={`font-medium ${statusColor}`}>{agent.status}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Traffic Density</span>
          <span className="font-mono-tabular text-white">{agent.densityPercent}%</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Queue Length</span>
          <span className="font-mono-tabular text-white">{agent.queueLength} stopped</span>
        </div>
        <div className="pt-2 mt-1 border-t border-slate-700/50 space-y-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-slate-400">Decision</span>
            <span className="text-cyan-200 font-medium text-right">{agent.decision}</span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-slate-400">Green Duration</span>
            <span className="font-mono-tabular text-white font-semibold">
              {agent.greenDuration} seconds
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-slate-400">Remaining</span>
            <span className="font-mono-tabular text-sky-300">
              {Math.max(0, agent.phaseTimer).toFixed(1)}s
            </span>
          </div>
          <p className="text-[11px] text-slate-400 pt-1 leading-relaxed">
            Reason: <span className="text-slate-200">{agent.decisionReason}</span>
          </p>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-700/60">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onPrev}
            className="p-1.5 rounded bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
            title="Previous Agent"
            aria-label="Previous Agent"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onNext}
            className="p-1.5 rounded bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
            title="Next Agent"
            aria-label="Next Agent"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <button
          type="button"
          onClick={onFocusCamera}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-xs font-medium text-cyan-200 hover:bg-cyan-500/30 transition-colors whitespace-nowrap cursor-pointer"
        >
          <Crosshair className="w-3.5 h-3.5" />
          Focus Camera
        </button>
      </div>
    </div>
  );
};
