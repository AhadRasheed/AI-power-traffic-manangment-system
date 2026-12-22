import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, BarChart3, RotateCcw } from 'lucide-react';
import { ExperimentalMetricRow } from '../types/traffic';

const DEFAULT_ROWS: ExperimentalMetricRow[] = [
  { metric: 'Avg Waiting Time', unit: 'sec', fixedBaseline: 44.5, dqnDemo: 21.8, lowerIsBetter: true },
  { metric: 'Avg Queue Length', unit: 'vehicles', fixedBaseline: 12.4, dqnDemo: 5.7, lowerIsBetter: true },
  { metric: 'Avg Travel Time', unit: 'sec', fixedBaseline: 118.0, dqnDemo: 79.5, lowerIsBetter: true },
  { metric: 'Ambulance Travel Time', unit: 'sec', fixedBaseline: 96.0, dqnDemo: 46.2, lowerIsBetter: true },
  { metric: 'Vehicles Served / Hr', unit: 'veh/h', fixedBaseline: 820, dqnDemo: 1140, lowerIsBetter: false },
  { metric: 'Emergency Response Latency', unit: 'sec', fixedBaseline: 28.0, dqnDemo: 4.5, lowerIsBetter: true },
];

export const PerformanceAnalyticsSection: React.FC = () => {
  const [rows, setRows] = useState<ExperimentalMetricRow[]>(DEFAULT_ROWS);
  const [showInputTable, setShowInputTable] = useState(false);

  const hasMeasuredData = useMemo(
    () => rows.some((r) => r.measuredFixed !== undefined || r.measuredDqn !== undefined),
    [rows]
  );

  // Normalize metrics for comparative bar chart view (time/queue vs throughput)
  const delayChartData = useMemo(
    () =>
      rows
        .filter((r) => r.metric !== 'Vehicles Served / Hr')
        .map((r) => ({
          name: r.metric.replace('Emergency ', 'Emerg. ').replace('Ambulance ', 'Amb. '),
          'Fixed-Time (Illustrative)': r.measuredFixed ?? r.fixedBaseline,
          'DQN Multi-Agent (Illustrative)': r.measuredDqn ?? r.dqnDemo,
          unit: r.unit,
        })),
    [rows]
  );

  const throughputData = useMemo(() => {
    const r = rows.find((item) => item.metric === 'Vehicles Served / Hr')!;
    return [
      {
        name: 'Vehicles Served / Hr',
        'Fixed-Time (Illustrative)': r.measuredFixed ?? r.fixedBaseline,
        'DQN Multi-Agent (Illustrative)': r.measuredDqn ?? r.dqnDemo,
      },
    ];
  }, [rows]);

  const updateMeasured = (idx: number, field: 'measuredFixed' | 'measuredDqn', val: string) => {
    const num = val.trim() === '' ? undefined : Number(val);
    setRows((prev) =>
      prev.map((row, i) =>
        i === idx
          ? { ...row, [field]: num !== undefined && !Number.isNaN(num) ? num : undefined }
          : row
      )
    );
  };

  return (
    <section
      id="analytics"
      className="max-w-[1440px] mx-auto px-4 lg:px-8 py-14 border-t border-slate-800/80"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="font-mono-tabular text-xs tracking-[0.16em] text-cyan-400 uppercase mb-1.5">
            Comparative Evaluation Framework
          </p>
          <h2 className="font-display text-2xl lg:text-3xl font-bold text-white tracking-tight">
            Performance Analytics: Fixed-Time vs DQN Multi-Agent AI
          </h2>
          <p className="text-sm text-slate-400 mt-1.5 max-w-2xl">
            Interactive benchmark view designed to evaluate waiting times, queues, throughput, and emergency corridor response.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowInputTable((v) => !v)}
          className="flex items-center gap-2 px-3.5 py-2 rounded bg-slate-900 border border-cyan-500/40 text-xs font-medium text-cyan-200 hover:bg-cyan-950/50 transition-colors self-start md:self-auto whitespace-nowrap cursor-pointer"
        >
          <BarChart3 className="w-3.5 h-3.5" />
          {showInputTable ? 'Hide Experimental Input' : 'Enter Actual Experimental Results'}
        </button>
      </div>

      {/* Explicit Illustrative Data Notice */}
      <div className="rounded-lg bg-amber-950/35 border border-amber-500/35 px-4 py-3 mb-6 flex items-start gap-3 text-xs text-amber-200">
        <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="font-semibold text-amber-100">
            {hasMeasuredData
              ? 'Mixed Mode — Custom Experimental Values Active:'
              : 'Illustrative Demonstration Data:'}
          </strong>{' '}
          The default figures shown below are simulated illustrative values intended only to demonstrate the evaluation framework — they are <strong>not</strong> measured real-world experimental results. Replace them using the experimental results table to plot verified SUMO, Python DQN, or field measurements.
        </p>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 surface-panel rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-semibold text-white">
              Delay, Queue & Emergency Latency Comparison (Lower is Better)
            </h3>
            <span className="text-[11px] font-mono-tabular text-slate-400">
              {hasMeasuredData ? 'Updated with custom data' : 'Illustrative baseline'}
            </span>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={delayChartData} margin={{ top: 10, right: 16, left: -6, bottom: 18 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="name"
                  stroke="#94a3b8"
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  angle={-12}
                  textAnchor="end"
                  height={48}
                />
                <YAxis stroke="#94a3b8" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#071122',
                    border: '1px solid rgba(56, 189, 248, 0.35)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                <Bar dataKey="Fixed-Time (Illustrative)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="DQN Multi-Agent (Illustrative)" fill="#22d3ee" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 surface-panel rounded-lg p-5 flex flex-col">
          <h3 className="font-display text-base font-semibold text-white mb-1">
            Throughput (Vehicles Served / Hr)
          </h3>
          <p className="text-xs text-slate-400 mb-4">Higher throughput indicates better green-time utilization.</p>
          <div className="h-[270px] w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={throughputData} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#94a3b8" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis stroke="#94a3b8" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#071122',
                    border: '1px solid rgba(56, 189, 248, 0.35)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Fixed-Time (Illustrative)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="DQN Multi-Agent (Illustrative)" fill="#22c55e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Expandable Experimental Results Input Area */}
      {showInputTable && (
        <div className="mt-6 surface-panel rounded-lg p-5 overflow-x-auto">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Plug In Verified Experimental Measurements
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Leave cells blank to keep illustrative demonstration values. Enter real measurements from SUMO or Python experiments to update the charts above live.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRows(DEFAULT_ROWS)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 text-xs text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Defaults
            </button>
          </div>

          <table className="w-full text-left text-xs min-w-[640px]">
            <thead className="border-b border-slate-800 text-slate-400">
              <tr>
                <th className="py-2.5 pr-4 font-medium">Metric</th>
                <th className="py-2.5 px-3 font-medium">Unit</th>
                <th className="py-2.5 px-3 font-medium">Illustrative Fixed</th>
                <th className="py-2.5 px-3 font-medium">Illustrative DQN</th>
                <th className="py-2.5 px-3 font-medium text-cyan-300">Measured Fixed</th>
                <th className="py-2.5 pl-3 font-medium text-cyan-300">Measured DQN</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {rows.map((r, idx) => (
                <tr key={r.metric}>
                  <td className="py-2.5 pr-4 font-medium text-white">{r.metric}</td>
                  <td className="py-2.5 px-3 font-mono-tabular text-slate-400">{r.unit}</td>
                  <td className="py-2.5 px-3 font-mono-tabular text-slate-300">{r.fixedBaseline}</td>
                  <td className="py-2.5 px-3 font-mono-tabular text-slate-300">{r.dqnDemo}</td>
                  <td className="py-2.5 px-3">
                    <input
                      type="number"
                      step="any"
                      placeholder="—"
                      value={r.measuredFixed ?? ''}
                      onChange={(e) => updateMeasured(idx, 'measuredFixed', e.target.value)}
                      className="w-24 bg-slate-900 border border-slate-700 rounded px-2 py-1 font-mono-tabular text-white focus:outline-none focus:border-cyan-400"
                    />
                  </td>
                  <td className="py-2.5 pl-3">
                    <input
                      type="number"
                      step="any"
                      placeholder="—"
                      value={r.measuredDqn ?? ''}
                      onChange={(e) => updateMeasured(idx, 'measuredDqn', e.target.value)}
                      className="w-24 bg-slate-900 border border-slate-700 rounded px-2 py-1 font-mono-tabular text-white focus:outline-none focus:border-cyan-400"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
