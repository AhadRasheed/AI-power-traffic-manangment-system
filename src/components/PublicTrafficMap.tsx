import React, { useMemo, useState } from 'react';
import { Clock, MapPin } from 'lucide-react';
import { CITY_AGENTS, GRID_SIZE } from '../simulation/cityConfig';
import { RoadSegmentInfo } from '../types/traffic';

interface PublicTrafficMapProps {
  roadSegments: RoadSegmentInfo[];
}

function statusStroke(status: RoadSegmentInfo['status']): string {
  if (status === 'Heavy') return '#ef4444';
  if (status === 'Moderate') return '#f59e0b';
  return '#22c55e';
}

export const PublicTrafficMap: React.FC<PublicTrafficMapProps> = ({ roadSegments }) => {
  const [selectedId, setSelectedId] = useState<string>('H-2-1');

  const selected = useMemo(
    () => roadSegments.find((r) => r.id === selectedId) ?? roadSegments[0],
    [roadSegments, selectedId]
  );

  const pos = (idx: number) => 56 + idx * 96;

  return (
    <section
      id="public-map"
      className="max-w-[1440px] mx-auto px-4 lg:px-8 py-14 border-t border-slate-800/80"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="font-mono-tabular text-xs tracking-[0.16em] text-emerald-400 uppercase mb-1.5">
            Public Traffic Information Platform
          </p>
          <h2 className="font-display text-2xl lg:text-3xl font-bold text-white tracking-tight">
            Citizen Road Condition Map
          </h2>
          <p className="text-sm text-slate-400 mt-1.5 max-w-2xl">
            The central platform publishes real-time, anonymized congestion updates for public use so commuters can verify road conditions before travelling. Click any road segment below to inspect live conditions.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-300 shrink-0">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-1.5 rounded bg-emerald-500" /> Low Traffic
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-1.5 rounded bg-amber-500" /> Moderate
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-1.5 rounded bg-red-500" /> Heavy Congestion
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Live Interactive 2D Road Network SVG */}
        <div className="lg:col-span-7 surface-panel rounded-lg p-5 flex items-center justify-center">
          <svg
            viewBox="0 0 496 496"
            className="w-full max-w-[460px] h-auto"
            aria-label="Live public traffic congestion map"
          >
            <rect width="496" height="496" rx="10" fill="#060e1c" />

            {/* Background city blocks */}
            {Array.from({ length: GRID_SIZE - 1 }).map((_, r) =>
              Array.from({ length: GRID_SIZE - 1 }).map((__, c) => (
                <rect
                  key={`blk-${r}-${c}`}
                  x={pos(c) + 14}
                  y={pos(r) + 14}
                  width={68}
                  height={68}
                  rx="6"
                  fill="#0b172c"
                />
              ))
            )}

            {/* Color-coded live road segments */}
            {roadSegments.map((seg) => {
              const isSelected = selected?.id === seg.id;
              const stroke = statusStroke(seg.status);
              if (seg.orientation === 'H') {
                const x1 = pos(seg.col);
                const x2 = pos(seg.col + 1);
                const y = pos(seg.row);
                return (
                  <g
                    key={seg.id}
                    onClick={() => setSelectedId(seg.id)}
                    className="cursor-pointer"
                  >
                    <line
                      x1={x1}
                      y1={y}
                      x2={x2}
                      y2={y}
                      stroke="transparent"
                      strokeWidth="22"
                    />
                    <line
                      x1={x1 + 8}
                      y1={y}
                      x2={x2 - 8}
                      y2={y}
                      stroke={stroke}
                      strokeWidth={isSelected ? 11 : 7}
                      strokeLinecap="round"
                      opacity={isSelected ? 1 : 0.85}
                    />
                    {isSelected && (
                      <line
                        x1={x1 + 8}
                        y1={y}
                        x2={x2 - 8}
                        y2={y}
                        stroke="#ffffff"
                        strokeWidth="2"
                        strokeDasharray="6 6"
                      />
                    )}
                  </g>
                );
              }
              const x = pos(seg.col);
              const y1 = pos(seg.row);
              const y2 = pos(seg.row + 1);
              return (
                <g
                  key={seg.id}
                  onClick={() => setSelectedId(seg.id)}
                  className="cursor-pointer"
                >
                  <line
                    x1={x}
                    y1={y1}
                    x2={x}
                    y2={y2}
                    stroke="transparent"
                    strokeWidth="22"
                  />
                  <line
                    x1={x}
                    y1={y1 + 8}
                    x2={x}
                    y2={y2 - 8}
                    stroke={stroke}
                    strokeWidth={isSelected ? 11 : 7}
                    strokeLinecap="round"
                    opacity={isSelected ? 1 : 0.85}
                  />
                  {isSelected && (
                    <line
                      x1={x}
                      y1={y1 + 8}
                      x2={x}
                      y2={y2 - 8}
                      stroke="#ffffff"
                      strokeWidth="2"
                      strokeDasharray="6 6"
                    />
                  )}
                </g>
              );
            })}

            {/* Intersection dots */}
            {CITY_AGENTS.map((a) => (
              <g key={a.id}>
                <circle
                  cx={pos(a.col)}
                  cy={pos(a.row)}
                  r="7"
                  fill="#0f172a"
                  stroke="#38bdf8"
                  strokeWidth="1.8"
                />
                <text
                  x={pos(a.col)}
                  y={pos(a.row) + 3}
                  textAnchor="middle"
                  fill="#cbd5e1"
                  fontSize="6.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {a.index + 1}
                </text>
              </g>
            ))}
          </svg>
        </div>

        {/* Selected Road Condition Details */}
        <div className="lg:col-span-5 surface-panel rounded-lg p-6 flex flex-col justify-between">
          {selected && (
            <>
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
                  <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                  Selected Road Segment
                </div>
                <h3 className="font-display text-xl font-bold text-white">{selected.name}</h3>

                <div className="grid grid-cols-2 gap-4 my-6 py-5 border-y border-slate-800">
                  <div>
                    <p className="text-xs text-slate-400">Congestion Status</p>
                    <p
                      className={`font-display text-lg font-bold mt-0.5 ${
                        selected.status === 'Heavy'
                          ? 'text-red-400'
                          : selected.status === 'Moderate'
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                      }`}
                    >
                      {selected.status}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Estimated Vehicles</p>
                    <p className="font-mono-tabular text-lg font-bold text-white mt-0.5">
                      {selected.vehicleCount} vehicles
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Traffic Density</p>
                    <p className="font-mono-tabular text-lg font-bold text-cyan-300 mt-0.5">
                      {selected.densityPercent}%
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Avg Travel Speed</p>
                    <p className="font-mono-tabular text-lg font-bold text-white mt-0.5">
                      {selected.avgSpeedKmh} km/h
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-slate-400">Estimated Travel Conditions</p>
                  <p className="text-sm text-slate-200 mt-1 leading-relaxed">
                    {selected.travelCondition}
                  </p>
                </div>
              </div>

              <div className="pt-5 mt-5 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                <span className="flex items-center gap-1.5 font-mono-tabular">
                  <Clock className="w-3.5 h-3.5" />
                  Last updated {selected.lastUpdated}
                </span>
                <span>Published via Central Hub</span>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
};
