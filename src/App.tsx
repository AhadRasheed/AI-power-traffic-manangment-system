import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MousePointerClick, Siren } from 'lucide-react';
import { AgentInspectorPanel } from './components/AgentInspectorPanel';
import { ControlCenterSection } from './components/ControlCenterSection';
import { EmergencyPanel } from './components/EmergencyPanel';
import { NetworkArchitectureSection } from './components/NetworkArchitectureSection';
import { PerformanceAnalyticsSection } from './components/PerformanceAnalyticsSection';
import { ProjectReportSection } from './components/ProjectReportSection';
import { PublicTrafficMap } from './components/PublicTrafficMap';
import { SimulationDock } from './components/SimulationDock';
import { TopHeader } from './components/TopHeader';
import { CityViewport } from './scene/CityViewport';
import { CITY_AGENTS } from './simulation/cityConfig';
import { TrafficSimulationEngine } from './simulation/trafficEngine';
import { CameraPreset, SimMode, SimSnapshot } from './types/traffic';

export default function App() {
  const engine = useMemo(() => new TrafficSimulationEngine(), []);
  const [snapshot, setSnapshot] = useState<SimSnapshot>(() => engine.getSnapshot());
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>(CameraPreset.OVERVIEW);
  const [zoomTrigger, setZoomTrigger] = useState<{ dir: 'in' | 'out'; seq: number } | null>(null);
  const [showCommNetwork, setShowCommNetwork] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [activeSection, setActiveSection] = useState('live-city');
  const zoomSeqRef = useRef(0);

  // Sync React HUD snapshots at ~3.3Hz (keeps Three.js animation loop smooth at 60fps)
  useEffect(() => {
    const id = window.setInterval(() => {
      setSnapshot(engine.getSnapshot());
    }, 300);
    return () => window.clearInterval(id);
  }, [engine]);

  // Track active nav section on scroll
  useEffect(() => {
    const sectionIds = ['live-city', 'ai-agents', 'emergency', 'network', 'analytics', 'report'];
    const onScroll = () => {
      const scrollPos = window.scrollY + 180;
      for (let i = sectionIds.length - 1; i >= 0; i--) {
        const el = document.getElementById(sectionIds[i]);
        if (el && el.offsetTop <= scrollPos) {
          setActiveSection(sectionIds[i]);
          break;
        }
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNavigate = useCallback((sectionId: string) => {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleStart = useCallback(() => {
    engine.setRunning(true);
    setSnapshot(engine.getSnapshot());
  }, [engine]);

  const handlePause = useCallback(() => {
    engine.setRunning(false);
    setSnapshot(engine.getSnapshot());
  }, [engine]);

  const handleReset = useCallback(() => {
    engine.reset();
    setCameraPreset(CameraPreset.OVERVIEW);
    setSnapshot(engine.getSnapshot());
  }, [engine]);

  const handleSetMode = useCallback(
    (mode: SimMode) => {
      engine.setMode(mode);
      setSnapshot(engine.getSnapshot());
    },
    [engine]
  );

  const handleTriggerEmergency = useCallback(() => {
    engine.triggerEmergency();
    setCameraPreset(CameraPreset.OVERVIEW);
    setSnapshot(engine.getSnapshot());
  }, [engine]);

  const handleClearEmergency = useCallback(() => {
    engine.clearEmergencyState();
    if (cameraPreset === CameraPreset.FOLLOW_AMBULANCE) {
      setCameraPreset(CameraPreset.OVERVIEW);
    }
    setSnapshot(engine.getSnapshot());
  }, [engine, cameraPreset]);

  const handleZoom = useCallback((dir: 'in' | 'out') => {
    zoomSeqRef.current += 1;
    setZoomTrigger({ dir, seq: zoomSeqRef.current });
  }, []);

  const handleSelectAgent = useCallback(
    (agentId: string, focusCam = false) => {
      setSelectedAgentId(agentId);
      if (focusCam) {
        setCameraPreset(CameraPreset.FOCUS_AGENT);
        const hero = document.getElementById('live-city');
        if (hero && window.scrollY > 360) {
          hero.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    },
    []
  );

  const handleCycleAgent = useCallback(
    (delta: number) => {
      const currIdx = selectedAgentId
        ? CITY_AGENTS.findIndex((a) => a.id === selectedAgentId)
        : 0;
      const nextIdx = (currIdx + delta + CITY_AGENTS.length) % CITY_AGENTS.length;
      setSelectedAgentId(CITY_AGENTS[nextIdx].id);
      setCameraPreset(CameraPreset.FOCUS_AGENT);
    },
    [selectedAgentId]
  );

  const selectedAgent = useMemo(
    () => (selectedAgentId ? snapshot.agents.find((a) => a.id === selectedAgentId) ?? null : null),
    [selectedAgentId, snapshot.agents]
  );

  return (
    <div className="min-h-screen bg-[#040812] text-slate-100 flex flex-col">
      <TopHeader
        activeSection={activeSection}
        onNavigate={handleNavigate}
        hasEmergency={snapshot.ambulance.active}
      />

      {/* MAIN HERO: 3D Smart City Digital Twin (~74vh) */}
      <main id="live-city" className="relative w-full h-[74vh] min-h-[540px] max-h-[820px] border-b border-sky-500/20">
        <CityViewport
          engine={engine}
          selectedAgentId={selectedAgentId}
          onSelectAgent={(id) => handleSelectAgent(id, false)}
          cameraPreset={cameraPreset}
          zoomTrigger={zoomTrigger}
          showCommNetwork={showCommNetwork}
          onAmbulanceDetectedClick={() => handleNavigate('emergency')}
        />

        {/* Minimal Top-Left Viewport Identity & Live Mode Readout */}
        <div className="pointer-events-none absolute top-4 left-4 z-20 max-w-sm">
          <div className="surface-hud rounded-lg px-3.5 py-2.5 pointer-events-auto">
            <div className="flex items-center gap-2 text-[11px] font-mono-tabular">
              <span className="text-cyan-300 font-semibold">
                {snapshot.metrics.simMode === SimMode.DQN_ADAPTIVE
                  ? 'DQN ADAPTIVE MODE'
                  : 'FIXED-TIME BASELINE'}
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-300">{snapshot.metrics.totalVehicles} vehicles</span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-300">25 agents</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1.5">
              <MousePointerClick className="w-3 h-3 text-cyan-400 shrink-0" />
              Click any intersection node to inspect AI decisions. Drag to orbit.
            </p>
          </div>
        </div>

        {/* Emergency Detected Toast Banner (Top-Center when Ambulance Active) */}
        {snapshot.ambulance.active && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 max-w-[90vw]">
            <button
              type="button"
              onClick={() => handleNavigate('emergency')}
              className="surface-hud-emergency animate-emergency-border rounded-lg px-4 py-2 flex items-center gap-3 shadow-2xl cursor-pointer text-left"
            >
              <Siren className="w-4 h-4 text-red-400 shrink-0" />
              <div>
                <p className="font-display text-xs font-bold tracking-wider text-red-300">
                  AMBULANCE DETECTED · CNN {(snapshot.ambulance.confidence * 100).toFixed(1)}%
                </p>
                <p className="text-[11px] text-slate-200 whitespace-nowrap">
                  {snapshot.ambulance.directionLabel} → Preparing{' '}
                  <span className="font-mono-tabular font-semibold text-white">
                    {snapshot.ambulance.nextAgentId ?? 'Exit'}
                  </span>
                </p>
              </div>
            </button>
          </div>
        )}

        {/* Selected Intersection AI Decision Inspector (Only appears when user selects an intersection) */}
        {selectedAgent && (
          <div className="absolute top-4 right-4 z-30 max-w-[92vw]">
            <AgentInspectorPanel
              agent={selectedAgent}
              onClose={() => setSelectedAgentId(null)}
              onFocusCamera={() => setCameraPreset(CameraPreset.FOCUS_AGENT)}
              onPrev={() => handleCycleAgent(-1)}
              onNext={() => handleCycleAgent(1)}
            />
          </div>
        )}

        {/* Unified Collapsible Bottom Control Dock */}
        <SimulationDock
          running={snapshot.metrics.running}
          simMode={snapshot.metrics.simMode}
          emergencyActive={snapshot.ambulance.active}
          cameraPreset={cameraPreset}
          showCommNetwork={showCommNetwork}
          collapsed={dockCollapsed}
          onToggleCollapse={() => setDockCollapsed((c) => !c)}
          onStart={handleStart}
          onPause={handlePause}
          onReset={handleReset}
          onSetMode={handleSetMode}
          onTriggerEmergency={handleTriggerEmergency}
          onClearEmergency={handleClearEmergency}
          onSetCameraPreset={(p) => setCameraPreset(p)}
          onZoom={handleZoom}
          onToggleCommNetwork={() => setShowCommNetwork((v) => !v)}
        />
      </main>

      {/* Central Traffic Management Control Centre */}
      <ControlCenterSection
        metrics={snapshot.metrics}
        agents={snapshot.agents}
        commLog={snapshot.commLog}
        selectedAgentId={selectedAgentId}
        onSelectAgent={handleSelectAgent}
      />

      {/* AI Ambulance Detection & Emergency Priority Section */}
      <EmergencyPanel
        ambulance={snapshot.ambulance}
        onTrigger={handleTriggerEmergency}
        onClear={handleClearEmergency}
        onFollowCamera={() => {
          setCameraPreset(CameraPreset.FOLLOW_AMBULANCE);
          handleNavigate('live-city');
        }}
      />

      {/* Multi-Agent City-Wide Network Visualization */}
      <NetworkArchitectureSection metrics={snapshot.metrics} />

      {/* Public Traffic Information Platform (Citizen Map) */}
      <PublicTrafficMap roadSegments={snapshot.roadSegments} />

      {/* Performance Analytics (Recharts + Illustrative Warning + Experimental Input) */}
      <PerformanceAnalyticsSection />

      {/* Complete Technical Project Report */}
      <ProjectReportSection />

      {/* Clean Minimal Footer */}
      <footer className="border-t border-slate-800/80 bg-[#03060f] py-8 px-4 lg:px-8">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p className="font-display tracking-wider text-slate-400">
            URBANMIND <span className="text-cyan-400">AI</span> — Smart Multi-Agent Traffic Management Prototype
          </p>
          <p>
            Interactive 3D simulation prototype · Simulated data labeled separately from future experimental measurements
          </p>
        </div>
      </footer>
    </div>
  );
}
