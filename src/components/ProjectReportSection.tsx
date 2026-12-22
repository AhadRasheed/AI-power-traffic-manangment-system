import React from 'react';
import { ArrowDown } from 'lucide-react';

const OBJECTIVES = [
  'Develop intelligent traffic signals using DQN reinforcement learning.',
  'Dynamically optimize green-light timing based on vehicle counts and queues.',
  'Detect ambulances through CNN-based computer vision.',
  'Track ambulance movement and direction across adjacent cameras.',
  'Provide coordinated emergency signal priority with safe clearance phases.',
  'Connect multiple intersection agents through a cooperative communication network.',
  'Develop a central city traffic management monitoring platform.',
  'Publish accessible real-time traffic information for citizens.',
];

const METHODOLOGY_STEPS = [
  {
    num: '01',
    title: 'Traffic Simulation & Environment Observation',
    body: 'A 25-intersection smart-city digital twin models four-way junctions, multi-class vehicles (cars, buses, trucks, motorcycles, ambulances), lane queues, and stop-line compliance.',
  },
  {
    num: '02',
    title: 'Vehicle Counting & Traffic-State Extraction',
    body: 'Per-approach detectors extract directional vehicle counts (North, South, East, West), queue lengths, and road-segment density percentages continuously.',
  },
  {
    num: '03',
    title: 'DQN-Based Traffic Signal Decisions',
    body: 'Each intersection agent evaluates lane demand to assign adaptive green-light durations—prioritizing heavily queued corridors rather than running empty approaches on rigid schedules.',
  },
  {
    num: '04',
    title: 'CNN-Based Ambulance Detection',
    body: 'A separate convolutional neural network (CNN) computer vision model inspects traffic camera video frames to detect ambulances with bounding-box confidence scores.',
  },
  {
    num: '05',
    title: 'Ambulance Tracking & Route Identification',
    body: 'Sequential camera detections estimate direction, velocity, and upcoming intersections along the emergency vehicle’s active path.',
  },
  {
    num: '06',
    title: 'Emergency Priority Coordination',
    body: 'Downstream intersections receive advance priority alerts and transition conflicting approaches through mandatory Yellow and All-Red pedestrian safety phases before enabling Emergency Green.',
  },
  {
    num: '07',
    title: 'Inter-Agent Communication Network',
    body: 'Neighboring agents exchange compact machine-to-machine telemetry packets covering queue surges, phase changes, congestion warnings, and corridor clearance confirmations.',
  },
  {
    num: '08',
    title: 'Central Monitoring & Public Traffic Information',
    body: 'Traffic engineers monitor network logs in the Central Control Centre while anonymized Green/Yellow/Red congestion statuses publish automatically to the public citizen portal.',
  },
];

const ARCHITECTURE_STAGES = [
  { label: 'Traffic Cameras and Vehicle Data', sub: 'CCTV streams & lane loop observations' },
  { label: 'Computer Vision and Vehicle Counting', sub: 'Approach density & queue extraction' },
  { label: 'DQN Intersection Agents + CNN Ambulance Detection', sub: 'Adaptive signal RL & emergency vision' },
  { label: 'Ambulance Tracking and Emergency Priority Controller', sub: 'Corridor prediction & route alerting' },
  { label: 'Safe Traffic Signal Control', sub: 'Yellow clearance & All-Red pedestrian buffers' },
  { label: 'Inter-Agent Communication Network', sub: 'Cooperative peer-to-peer mesh packets' },
  { label: 'Central Management Platform', sub: 'Department logs, safety checks & analytics' },
  { label: 'Traffic Monitoring and Public Information', sub: 'Citizen road condition map & advisories' },
];

const PROTOTYPE_STATUS = [
  {
    component: '3D Smart City & 25-Intersection Digital Twin',
    status: 'Interactive Prototype',
    detail: 'Real-time Three.js simulation running in-browser with moving multi-class vehicles and dynamic lights.',
  },
  {
    component: 'Adaptive Signal Timing (DQN Logic)',
    status: 'Simulated Heuristic',
    detail: 'Demonstrates queue-weighted dynamic green duration ready to connect to a trained Python DQN API.',
  },
  {
    component: 'CNN Ambulance Detection & Bounding Box',
    status: 'Simulated Vision Overlay',
    detail: 'Live 3D-to-2D projected bounding box and mock camera frame ready for real PyTorch/ONNX CNN inference.',
  },
  {
    component: 'Multi-Agent Network & Emergency Preemption',
    status: 'Interactive Simulation',
    detail: 'Structured M2M logs, packet visualizations, and safe Yellow → All-Red → Emergency Green phase transitions.',
  },
  {
    component: 'Performance Comparison Charts',
    status: 'Illustrative Values',
    detail: 'Uses labeled illustrative baseline figures with an input table to load verified SUMO/real results later.',
  },
];

export const ProjectReportSection: React.FC = () => {
  return (
    <section
      id="report"
      className="max-w-[1440px] mx-auto px-4 lg:px-8 py-16 border-t border-slate-800/80"
    >
      <div className="mb-12">
        <p className="font-mono-tabular text-xs tracking-[0.16em] text-cyan-400 uppercase mb-1.5">
          Technical Documentation
        </p>
        <h2 className="font-display text-3xl lg:text-4xl font-bold text-white tracking-tight">
          Project Report — UrbanMind AI Architecture & Research Methodology
        </h2>
        <p className="text-base text-slate-300 mt-3 max-w-4xl leading-relaxed border-t border-slate-800 pt-4">
          Core Thesis: “Instead of managing traffic lights independently, UrbanMind AI connects intelligent intersection agents into one cooperative network that continuously optimizes traffic and coordinates emergency response across the entire city.”
        </p>
      </div>

      {/* A. Problem Statement & B. Objectives */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-14">
        <div className="lg:col-span-5 surface-panel rounded-lg p-6">
          <h3 className="font-display text-xl font-bold text-white mb-3">
            A. Problem Statement
          </h3>
          <p className="text-sm text-slate-300 leading-relaxed">
            Traditional traffic signal systems rely on fixed timing, which does not respond intelligently to real-time vehicle demand. During off-peak or asymmetric traffic conditions, one road frequently accumulates a long queue of waiting vehicles while an intersecting road remains nearly empty—yet the controller rigidly follows its static schedule. This wastes road capacity, increases unnecessary waiting, raises fuel consumption and emissions, and introduces critical delays for ambulances and emergency responders.
          </p>
        </div>

        <div className="lg:col-span-7 surface-panel rounded-lg p-6">
          <h3 className="font-display text-xl font-bold text-white mb-3">
            B. Main Project Objectives
          </h3>
          <ol className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm text-slate-300">
            {OBJECTIVES.map((obj, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="font-mono-tabular text-xs font-semibold text-cyan-400 mt-0.5 shrink-0">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <span className="leading-snug">{obj}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* C. Working Methodology */}
      <div className="mb-14">
        <h3 className="font-display text-xl font-bold text-white mb-5">
          C. Working Methodology
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {METHODOLOGY_STEPS.map((step) => (
            <div key={step.num} className="surface-panel rounded-lg p-5">
              <span className="font-mono-tabular text-xs font-semibold text-cyan-400">
                Step {step.num}
              </span>
              <h4 className="font-display text-sm font-bold text-white mt-1.5 mb-2">
                {step.title}
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>
      </div>

      {/* D. AI Architecture Pipeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-14 items-start">
        <div className="lg:col-span-6 surface-panel rounded-lg p-6">
          <h3 className="font-display text-xl font-bold text-white mb-5">
            D. AI Architecture Pipeline
          </h3>
          <div className="flex flex-col items-center">
            {ARCHITECTURE_STAGES.map((stage, idx) => (
              <React.Fragment key={stage.label}>
                <div className="w-full rounded bg-slate-900/90 border border-sky-500/25 px-4 py-3 text-center">
                  <p className="font-display text-sm font-semibold text-white">{stage.label}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{stage.sub}</p>
                </div>
                {idx < ARCHITECTURE_STAGES.length - 1 && (
                  <ArrowDown className="w-4 h-4 text-cyan-400 my-1.5" aria-hidden="true" />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* E. Prototype vs Production Integration Matrix */}
        <div className="lg:col-span-6 space-y-6">
          <div className="surface-panel rounded-lg p-6">
            <h3 className="font-display text-xl font-bold text-white mb-2">
              E. Simulation Scope & Integration Readiness
            </h3>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              This modular web prototype demonstrates the full operational workflow using simulated data. Its decoupled engine architecture allows drop-in replacement with trained Python DQN models, CNN inference APIs, and SUMO traffic simulators.
            </p>
            <div className="divide-y divide-slate-800/80 text-xs">
              {PROTOTYPE_STATUS.map((item) => (
                <div key={item.component} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="font-medium text-white">{item.component}</p>
                    <p className="text-slate-400 mt-0.5">{item.detail}</p>
                  </div>
                  <span className="font-mono-tabular text-[10px] text-amber-300 shrink-0">
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* F. Future Vision */}
          <div className="surface-panel rounded-lg p-6">
            <h3 className="font-display text-xl font-bold text-white mb-2.5">
              F. Future Vision
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Scale from the 25-intersection digital twin to a complete municipal network comprising hundreds of connected intersections, approximately 1,000 grouped traffic camera feeds, edge-deployed computer vision pipelines, verified Python/SUMO reinforcement-learning controllers, and a resilient city-wide public mobility advisory API.
            </p>
          </div>
        </div>
      </div>

      {/* G. Societal Impact */}
      <div className="surface-panel rounded-lg p-6">
        <h3 className="font-display text-xl font-bold text-white mb-4">
          G. Societal Impact
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-sm">
          <div>
            <h4 className="font-semibold text-cyan-300 mb-1">Reduced Commuter Delays</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Eliminates unnecessary red-light idling on empty cross streets and balances fluctuating demand across adjacent corridors.
            </p>
          </div>
          <div>
            <h4 className="font-semibold text-emerald-300 mb-1">Lower Fuel Waste & Emissions</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Smoother stop-and-go patterns reduce idle fuel burn and lower localized urban exhaust emissions near dense intersections.
            </p>
          </div>
          <div>
            <h4 className="font-semibold text-red-300 mb-1">Faster Emergency Response</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Safe coordinated ambulance corridors clear congestion ahead of arrival while protecting cross-traffic and pedestrians.
            </p>
          </div>
          <div>
            <h4 className="font-semibold text-sky-300 mb-1">Smart-City Readiness</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Provides transparent public road updates and a modular architecture ready for future autonomous and connected vehicles.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
