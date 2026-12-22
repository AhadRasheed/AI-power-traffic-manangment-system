import React from 'react';
import { Radio } from 'lucide-react';

interface TopHeaderProps {
  activeSection: string;
  onNavigate: (sectionId: string) => void;
  hasEmergency: boolean;
}

const NAV_ITEMS = [
  { id: 'live-city', label: 'Live City Simulation' },
  { id: 'ai-agents', label: 'AI Agents' },
  { id: 'emergency', label: 'Emergency Response' },
  { id: 'network', label: 'Communication Network' },
  { id: 'analytics', label: 'Performance Analytics' },
  { id: 'report', label: 'Project Report' },
];

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeSection,
  onNavigate,
  hasEmergency,
}) => {
  return (
    <header className="sticky top-0 z-40 w-full bg-[#040812]/95 border-b border-sky-500/20">
      <div className="max-w-[1600px] mx-auto px-4 lg:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand title & requested subtitle */}
        <div className="flex flex-col justify-center min-w-0 shrink-0">
          <a
            href="#live-city"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('live-city');
            }}
            className="font-display text-lg lg:text-xl font-bold tracking-[0.06em] text-white whitespace-nowrap leading-tight"
          >
            URBANMIND <span className="text-cyan-400">AI</span>
          </a>
          <span className="text-[9px] lg:text-[10px] tracking-[0.14em] text-slate-400 whitespace-nowrap uppercase leading-tight mt-0.5 hidden sm:block">
            Smart AI-Powered Multi-Agent Traffic Management System
          </span>
        </div>

        {/* Navigation links */}
        <nav className="hidden xl:flex items-center gap-5 text-[13px] font-medium text-slate-300">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            const isEm = item.id === 'emergency' && hasEmergency;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.id);
                }}
                className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors ${
                  isEm
                    ? 'text-red-400 border-red-500'
                    : isActive
                    ? 'text-cyan-300 border-cyan-400'
                    : 'border-transparent hover:text-white hover:border-sky-400/50'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Live System Indicator */}
        <div className="flex items-center gap-2.5 shrink-0">
          {hasEmergency && (
            <button
              type="button"
              onClick={() => onNavigate('emergency')}
              className="hidden md:flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-red-200 bg-red-950/90 border border-red-500/60 rounded whitespace-nowrap shrink-0 hover:bg-red-900/90 transition-colors cursor-pointer"
            >
              <Radio className="w-3.5 h-3.5 text-red-400" />
              EMERGENCY ACTIVE
            </button>
          )}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded bg-emerald-950/50 border border-emerald-500/35 shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-live-dot" />
            <span className="font-mono-tabular text-[11px] font-medium tracking-wider text-emerald-300 whitespace-nowrap">
              LIVE SYSTEM
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
