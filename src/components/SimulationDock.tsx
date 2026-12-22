import React from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Network,
  Pause,
  Play,
  RotateCcw,
  Siren,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CameraPreset, SimMode } from '../types/traffic';

interface SimulationDockProps {
  running: boolean;
  simMode: SimMode;
  emergencyActive: boolean;
  cameraPreset: CameraPreset;
  showCommNetwork: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onSetMode: (mode: SimMode) => void;
  onTriggerEmergency: () => void;
  onClearEmergency: () => void;
  onSetCameraPreset: (preset: CameraPreset) => void;
  onZoom: (dir: 'in' | 'out') => void;
  onToggleCommNetwork: () => void;
}

const CAMERA_OPTIONS: { id: CameraPreset; label: string }[] = [
  { id: CameraPreset.OVERVIEW, label: 'Overview' },
  { id: CameraPreset.ISOMETRIC, label: 'Isometric' },
  { id: CameraPreset.TOP_DOWN, label: 'Top-Down' },
  { id: CameraPreset.STREET, label: 'Street' },
  { id: CameraPreset.FOLLOW_AMBULANCE, label: 'Ambulance Cam' },
];

export const SimulationDock: React.FC<SimulationDockProps> = ({
  running,
  simMode,
  emergencyActive,
  cameraPreset,
  showCommNetwork,
  collapsed,
  onToggleCollapse,
  onStart,
  onPause,
  onReset,
  onSetMode,
  onTriggerEmergency,
  onClearEmergency,
  onSetCameraPreset,
  onZoom,
  onToggleCommNetwork,
}) => {
  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center max-w-[96vw]">
      {/* Collapse / Expand toggle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="mb-1.5 flex items-center gap-1.5 px-3 py-1 rounded-t-md surface-hud text-[11px] font-medium text-slate-300 hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" />
            Show Controls
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" />
            Hide Controls
          </>
        )}
      </button>

      {!collapsed && (
        <div className="surface-hud rounded-lg px-2.5 py-2 flex flex-wrap lg:flex-nowrap items-center justify-center gap-2 shadow-2xl">
          {/* Transport controls */}
          <div className="flex items-center gap-1 pr-2 border-r border-slate-700/70">
            <button
              type="button"
              onClick={onStart}
              disabled={running}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                running
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-slate-800/80 text-slate-200 hover:bg-slate-700 border border-transparent'
              }`}
              title="Start Simulation"
            >
              <Play className="w-3.5 h-3.5" />
              Start
            </button>
            <button
              type="button"
              onClick={onPause}
              disabled={!running}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                !running
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'bg-slate-800/80 text-slate-200 hover:bg-slate-700 border border-transparent'
              }`}
              title="Pause Simulation"
            >
              <Pause className="w-3.5 h-3.5" />
              Pause
            </button>
            <button
              type="button"
              onClick={onReset}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium bg-slate-800/80 text-slate-200 hover:bg-slate-700 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              title="Reset Simulation"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>

          {/* Mode Toggle: DQN Adaptive vs Fixed-Time */}
          <div className="flex items-center gap-1 p-0.5 rounded bg-slate-900/90 border border-slate-700/60 shrink-0">
            <button
              type="button"
              onClick={() => onSetMode(SimMode.DQN_ADAPTIVE)}
              className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                simMode === SimMode.DQN_ADAPTIVE
                  ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              DQN Adaptive
            </button>
            <button
              type="button"
              onClick={() => onSetMode(SimMode.FIXED_TIME)}
              className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                simMode === SimMode.FIXED_TIME
                  ? 'bg-amber-500/25 text-amber-200 border border-amber-400/40'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              Fixed-Time
            </button>
          </div>

          {/* Emergency Simulation Button */}
          <button
            type="button"
            onClick={emergencyActive ? onClearEmergency : onTriggerEmergency}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              emergencyActive
                ? 'bg-red-600 text-white hover:bg-red-500 border border-red-400/80'
                : 'bg-red-950/80 text-red-200 hover:bg-red-900/90 border border-red-500/45'
            }`}
          >
            <Siren className="w-3.5 h-3.5" />
            {emergencyActive ? 'End Emergency' : 'Trigger Ambulance'}
          </button>

          {/* Camera view selector */}
          <div className="flex items-center gap-1 pl-2 border-l border-slate-700/70 shrink-0">
            <Camera className="w-3.5 h-3.5 text-slate-400 mr-0.5 hidden sm:block" />
            <select
              aria-label="Camera View"
              value={cameraPreset}
              onChange={(e) => onSetCameraPreset(e.target.value as CameraPreset)}
              className="bg-slate-900/90 border border-slate-700/70 rounded px-2 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-400 cursor-pointer"
            >
              {CAMERA_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-slate-950 text-slate-100">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Zoom + Comm network toggle */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onZoom('in')}
              className="p-1.5 rounded bg-slate-800/80 text-slate-200 hover:bg-slate-700 hover:text-cyan-300 transition-colors cursor-pointer"
              title="Zoom In"
              aria-label="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onZoom('out')}
              className="p-1.5 rounded bg-slate-800/80 text-slate-200 hover:bg-slate-700 hover:text-cyan-300 transition-colors cursor-pointer"
              title="Zoom Out"
              aria-label="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleCommNetwork}
              className={`flex items-center gap-1 px-2 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                showCommNetwork
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                  : 'bg-slate-800/80 text-slate-400 border border-transparent hover:text-slate-200'
              }`}
              title="Toggle AI Communication Network Lines"
            >
              <Network className="w-3.5 h-3.5" />
              Mesh
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
