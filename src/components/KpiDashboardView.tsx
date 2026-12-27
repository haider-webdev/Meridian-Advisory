import React, { useEffect, useRef, useState } from 'react';
import {
  Chart,
  LineController,
  LineElement,
  BarController,
  BarElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import {
  IconAlertTriangle,
  IconCheckCircle,
  IconClose,
  IconEdit,
  IconPlus,
  IconRefreshCw,
  IconTrash,
} from './Icons';
import {
  loadAnomalyAlerts,
  loadKpiConfig,
  saveKpiConfig,
  type KpiMonthlyPoint,
  type KpiSummaryConfig,
} from '../lib/phase2Data';
import type { ThemeId } from '../lib/diagnosticData';

Chart.register(
  LineController,
  LineElement,
  BarController,
  BarElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  Tooltip,
  Legend
);

interface KpiDashboardViewProps {
  theme: ThemeId;
  onToast: (msg: string) => void;
  onOpenAI?: () => void;
}

export const KpiDashboardView: React.FC<KpiDashboardViewProps> = ({
  theme,
  onToast,
  onOpenAI,
}) => {
  const [config, setConfig] = useState<KpiSummaryConfig>(() => loadKpiConfig());
  const [syncing, setSyncing] = useState(false);
  const [editTargetsOpen, setEditTargetsOpen] = useState(false);
  const [rowModalOpen, setRowModalOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [rowDraft, setRowDraft] = useState<KpiMonthlyPoint>({
    month: 'Jun',
    cashRunway: 14.8,
    grossMargin: 41.8,
    dso: 38,
    ebitdaMargin: 15.6,
    operatingCash: 304,
  });

  const [openAlertsCount] = useState(
    () => loadAnomalyAlerts().filter((a) => !a.resolved).length
  );

  const marginCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const runwayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const marginChartRef = useRef<Chart | null>(null);
  const runwayChartRef = useRef<Chart | null>(null);

  const currentRunway =
    config.monthlyBurnK > 0
      ? Number((config.cashOnHandK / config.monthlyBurnK).toFixed(1))
      : 0;
  const latest = config.series[config.series.length - 1] || rowDraft;
  const prev = config.series[config.series.length - 2] || latest;

  useEffect(() => {
    const styles = getComputedStyle(document.documentElement);
    const accent = styles.getPropertyValue('--ma-accent').trim() || '#0d9488';
    const accentSoft = styles.getPropertyValue('--ma-accent-soft').trim() || 'rgba(13,148,136,0.1)';
    const navy = styles.getPropertyValue('--ma-navy-900').trim() || '#0b1322';
    const grid = styles.getPropertyValue('--ma-chart-grid').trim() || 'rgba(15,23,42,0.08)';
    const tick = styles.getPropertyValue('--ma-chart-tick').trim() || '#475569';

    if (marginCanvasRef.current && config.series.length > 0) {
      marginChartRef.current?.destroy();
      const ctx = marginCanvasRef.current.getContext('2d');
      if (ctx) {
        marginChartRef.current = new Chart(ctx, {
          type: 'line',
          data: {
            labels: config.series.map((p) => p.month),
            datasets: [
              { label: 'Gross Margin (%)', data: config.series.map((p) => p.grossMargin), borderColor: accent, backgroundColor: accentSoft, borderWidth: 2.5, fill: true, tension: 0.34, pointRadius: 4 },
              { label: 'EBITDA Margin (%)', data: config.series.map((p) => p.ebitdaMargin), borderColor: navy, backgroundColor: 'transparent', borderWidth: 2, borderDash: [4, 4], tension: 0.34, pointRadius: 3.5 },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              x: { grid: { display: false }, ticks: { color: tick } },
              y: { ticks: { color: tick, callback: (v) => `${v}%` }, grid: { color: grid } },
            },
            plugins: { legend: { position: 'bottom', labels: { color: tick, boxWidth: 11 } } },
          },
        });
      }
    }

    if (runwayCanvasRef.current && config.series.length > 0) {
      runwayChartRef.current?.destroy();
      const ctx = runwayCanvasRef.current.getContext('2d');
      if (ctx) {
        runwayChartRef.current = new Chart(ctx, {
          type: 'bar',
          data: {
            labels: config.series.map((p) => p.month),
            datasets: [
              { label: 'Cash Runway (Months)', data: config.series.map((p) => p.cashRunway), backgroundColor: accent, borderRadius: 6, maxBarThickness: 36 },
              { label: 'DSO (Scaled /3)', data: config.series.map((p) => Number((p.dso / 3).toFixed(1))), backgroundColor: '#94a3b8', borderRadius: 6, maxBarThickness: 36 },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              x: { grid: { display: false }, ticks: { color: tick } },
              y: { beginAtZero: true, ticks: { color: tick }, grid: { color: grid } },
            },
            plugins: {
              legend: { position: 'bottom', labels: { color: tick, boxWidth: 11 } },
              tooltip: {
                callbacks: {
                  label: (ci) =>
                    ci.datasetIndex === 1
                      ? `DSO: ${config.series[ci.dataIndex].dso} days`
                      : `Runway: ${config.series[ci.dataIndex].cashRunway} months`,
                },
              },
            },
          },
        });
      }
    }

    return () => {
      marginChartRef.current?.destroy();
      runwayChartRef.current?.destroy();
    };
  }, [config, theme]);

  const handleSync = (source: KpiSummaryConfig['sourceSystem']) => {
    setSyncing(true);
    window.setTimeout(() => {
      const updatedSeries = [...config.series];
      if (updatedSeries.length > 0) {
        const lastIdx = updatedSeries.length - 1;
        updatedSeries[lastIdx] = {
          ...updatedSeries[lastIdx],
          cashRunway: currentRunway || updatedSeries[lastIdx].cashRunway,
        };
      }
      const next: KpiSummaryConfig = {
        ...config,
        sourceSystem: source,
        lastSyncedAt: new Date().toISOString(),
        series: updatedSeries,
      };
      setConfig(next);
      saveKpiConfig(next);
      setSyncing(false);
      onToast(`Synced latest actuals from ${source}.`);
    }, 550);
  };

  const openAddRow = () => {
    setEditingIndex(null);
    setRowDraft({
      month: 'Jun',
      cashRunway: currentRunway || 14.5,
      grossMargin: Number((latest.grossMargin + 0.5).toFixed(1)),
      dso: Math.max(20, latest.dso - 1),
      ebitdaMargin: Number((latest.ebitdaMargin + 0.4).toFixed(1)),
      operatingCash: latest.operatingCash + 18,
    });
    setRowModalOpen(true);
  };

  const openEditRow = (idx: number) => {
    setEditingIndex(idx);
    setRowDraft({ ...config.series[idx] });
    setRowModalOpen(true);
  };

  const handleSaveRow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rowDraft.month.trim()) return;
    const nextSeries = [...config.series];
    if (editingIndex !== null) {
      nextSeries[editingIndex] = { ...rowDraft, month: rowDraft.month.trim() };
      onToast(`Updated KPI entry for ${rowDraft.month.trim()}.`);
    } else {
      nextSeries.push({ ...rowDraft, month: rowDraft.month.trim() });
      onToast(`Added KPI snapshot for ${rowDraft.month.trim()}.`);
    }
    const next = { ...config, series: nextSeries };
    setConfig(next);
    saveKpiConfig(next);
    setRowModalOpen(false);
  };

  const handleDeleteRow = (idx: number) => {
    if (config.series.length <= 1) {
      onToast('At least one monthly entry must remain.');
      return;
    }
    const label = config.series[idx].month;
    const next = { ...config, series: config.series.filter((_, i) => i !== idx) };
    setConfig(next);
    saveKpiConfig(next);
    onToast(`Deleted ${label} KPI record.`);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <section className="ma-card flex flex-col lg:flex-row lg:items-center justify-between gap-3" style={{ padding: '16px 20px' }}>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="ma-badge ma-badge-teal inline-flex items-center gap-1">
            <IconCheckCircle size={12} />
            <span>{config.sourceSystem}</span>
          </span>
          {openAlertsCount > 0 && onOpenAI && (
            <button type="button" onClick={onOpenAI} className="ma-badge ma-badge-amber cursor-pointer">
              <IconAlertTriangle size={11} />
              <span>{openAlertsCount} Alerts</span>
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={syncing} onClick={() => handleSync('QuickBooks Online')} className="ma-btn ma-btn-secondary ma-btn-sm">
            <IconRefreshCw size={13} /><span>{syncing ? 'Syncing…' : 'Sync QB'}</span>
          </button>
          <button type="button" disabled={syncing} onClick={() => handleSync('Xero')} className="ma-btn ma-btn-secondary ma-btn-sm">
            <IconRefreshCw size={13} /><span>Sync Xero</span>
          </button>
          <button type="button" onClick={() => setEditTargetsOpen((p) => !p)} className={`ma-btn ma-btn-sm ${editTargetsOpen ? 'ma-btn-navy' : 'ma-btn-secondary'}`}>
            {editTargetsOpen ? 'Done' : 'Edit Targets'}
          </button>
          <button type="button" onClick={openAddRow} className="ma-btn ma-btn-primary ma-btn-sm">
            <IconPlus size={14} /><span>Add Month</span>
          </button>
        </div>
      </section>

      {editTargetsOpen && (
        <section className="ma-card ma-fade-in">
          <h3 className="text-[14.5px] font-bold m-0 mb-3">Adjust Balance Sheet &amp; Targets</h3>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {([
              ['cashOnHandK', 'Cash ($k)'],
              ['monthlyBurnK', 'Monthly Burn ($k)'],
              ['arBalanceK', 'AR Balance ($k)'],
              ['targetGrossMargin', 'Target GM (%)'],
            ] as const).map(([key, label]) => (
              <div key={key} className="ma-field">
                <label className="ma-label" htmlFor={`kpi-${key}`}>{label}</label>
                <input
                  id={`kpi-${key}`}
                  type="number"
                  className="ma-input ma-tabular"
                  value={config[key]}
                  onChange={(e) => {
                    const next = { ...config, [key]: Number(e.target.value) || 0 };
                    setConfig(next);
                    saveKpiConfig(next);
                  }}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Cash Runway', value: `${currentRunway} mo`, delta: `${(currentRunway - prev.cashRunway).toFixed(1)} vs prev`, ok: currentRunway >= config.targetCashRunway },
          { label: 'Gross Margin', value: `${latest.grossMargin}%`, delta: `Target ${config.targetGrossMargin}%`, ok: latest.grossMargin >= config.targetGrossMargin - 1.5 },
          { label: 'DSO', value: `${latest.dso} d`, delta: `Target <= ${config.targetDso}d`, ok: latest.dso <= config.targetDso + 2 },
          { label: 'EBITDA Margin', value: `${latest.ebitdaMargin}%`, delta: `Target ${config.targetEbitdaMargin}%`, ok: latest.ebitdaMargin >= config.targetEbitdaMargin - 1.5 },
        ].map((card) => (
          <div key={card.label} className="ma-card ma-card-hover flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[12px] font-medium" style={{ color: 'var(--ma-ink-muted)' }}>{card.label}</span>
              <span className={`ma-badge ${card.ok ? 'ma-badge-teal' : 'ma-badge-amber'}`} style={{ fontSize: '10px', padding: '1px 6px' }}>
                {card.ok ? 'Good' : 'Watch'}
              </span>
            </div>
            <div className="ma-tabular font-bold" style={{ fontSize: 'clamp(1.35rem, 2.5vw, 1.8rem)', color: 'var(--ma-ink-primary)' }}>{card.value}</div>
            <div className="text-[11.5px]" style={{ color: 'var(--ma-ink-muted)' }}>{card.delta}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="ma-card">
          <h3 className="text-[15px] font-bold m-0 mb-3">Gross &amp; EBITDA Margin Trend</h3>
          <div className="relative w-full" style={{ height: '240px' }}><canvas ref={marginCanvasRef} /></div>
        </section>
        <section className="ma-card">
          <h3 className="text-[15px] font-bold m-0 mb-3">Cash Runway &amp; DSO Efficiency</h3>
          <div className="relative w-full" style={{ height: '240px' }}><canvas ref={runwayCanvasRef} /></div>
        </section>
      </div>

      {/* Monthly Scorecard CRUD — Desktop Table & Mobile Cards */}
      <section className="ma-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="px-5 py-4 border-b flex flex-wrap items-center justify-between gap-2" style={{ borderColor: 'var(--ma-border-light)' }}>
          <h3 className="text-[15px] font-bold m-0">Monthly Scorecard Records (CRUD)</h3>
          <button type="button" onClick={openAddRow} className="ma-btn ma-btn-primary ma-btn-sm">
            <IconPlus size={13} /><span>Add Entry</span>
          </button>
        </div>

        {/* Desktop */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr style={{ backgroundColor: 'var(--ma-bg-subtle)', borderBottom: '1px solid var(--ma-border-light)', fontSize: '11px', fontWeight: 700, color: 'var(--ma-ink-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                <th className="py-3 px-5">Month</th>
                <th className="py-3 px-4">Runway</th>
                <th className="py-3 px-4">Gross Margin</th>
                <th className="py-3 px-4">DSO</th>
                <th className="py-3 px-4">EBITDA</th>
                <th className="py-3 px-4">Op Cash</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {config.series.map((row, idx) => (
                <tr key={`${row.month}-${idx}`} style={{ borderBottom: '1px solid var(--ma-border-light)', fontSize: '13.5px' }}>
                  <td className="py-3 px-5 font-semibold">{row.month}</td>
                  <td className="py-3 px-4 ma-tabular">{row.cashRunway} mo</td>
                  <td className="py-3 px-4 ma-tabular">{row.grossMargin}%</td>
                  <td className="py-3 px-4 ma-tabular">{row.dso}d</td>
                  <td className="py-3 px-4 ma-tabular">{row.ebitdaMargin}%</td>
                  <td className="py-3 px-4 ma-tabular font-semibold" style={{ color: 'var(--ma-accent)' }}>+${row.operatingCash}k</td>
                  <td className="py-3 px-5 text-right">
                    <div className="inline-flex gap-1.5">
                      <button type="button" onClick={() => openEditRow(idx)} className="ma-btn ma-btn-secondary ma-btn-sm" aria-label={`Edit ${row.month}`}><IconEdit size={12} /></button>
                      <button type="button" onClick={() => handleDeleteRow(idx)} className="ma-btn ma-btn-danger ma-btn-sm" aria-label={`Delete ${row.month}`}><IconTrash size={12} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden divide-y" style={{ borderColor: 'var(--ma-border-light)' }}>
          {config.series.map((row, idx) => (
            <div key={`${row.month}-${idx}`} className="p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <strong className="text-[14.5px]">{row.month}</strong>
                <span className="ma-badge ma-badge-teal ma-tabular">+${row.operatingCash}k</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[12.5px] ma-tabular" style={{ color: 'var(--ma-ink-secondary)' }}>
                <span>Runway: <strong>{row.cashRunway} mo</strong></span>
                <span>GM: <strong>{row.grossMargin}%</strong></span>
                <span>DSO: <strong>{row.dso}d</strong></span>
                <span>EBITDA: <strong>{row.ebitdaMargin}%</strong></span>
              </div>
              <div className="flex justify-end gap-1.5 pt-1">
                <button type="button" onClick={() => openEditRow(idx)} className="ma-btn ma-btn-secondary ma-btn-sm"><IconEdit size={12} /><span>Edit</span></button>
                <button type="button" onClick={() => handleDeleteRow(idx)} className="ma-btn ma-btn-danger ma-btn-sm"><IconTrash size={12} /></button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Add / Edit Month Modal */}
      {rowModalOpen && (
        <div className="ma-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setRowModalOpen(false)}>
          <form onSubmit={handleSaveRow} className="ma-modal-dialog flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-bold m-0">{editingIndex !== null ? 'Edit Monthly Snapshot' : 'Add Monthly Snapshot'}</h2>
              <button type="button" onClick={() => setRowModalOpen(false)} className="ma-btn ma-btn-ghost ma-btn-sm" style={{ padding: '6px' }}><IconClose size={18} /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="ma-field col-span-2">
                <label className="ma-label" htmlFor="kr-month">Month Label</label>
                <input id="kr-month" className="ma-input" required placeholder="Jun" value={rowDraft.month} onChange={(e) => setRowDraft((r) => ({ ...r, month: e.target.value }))} />
              </div>
              <div className="ma-field"><label className="ma-label" htmlFor="kr-runway">Cash Runway (mo)</label><input id="kr-runway" type="number" step="0.1" className="ma-input ma-tabular" value={rowDraft.cashRunway} onChange={(e) => setRowDraft((r) => ({ ...r, cashRunway: Number(e.target.value) }))} /></div>
              <div className="ma-field"><label className="ma-label" htmlFor="kr-gm">Gross Margin (%)</label><input id="kr-gm" type="number" step="0.1" className="ma-input ma-tabular" value={rowDraft.grossMargin} onChange={(e) => setRowDraft((r) => ({ ...r, grossMargin: Number(e.target.value) }))} /></div>
              <div className="ma-field"><label className="ma-label" htmlFor="kr-dso">DSO (days)</label><input id="kr-dso" type="number" className="ma-input ma-tabular" value={rowDraft.dso} onChange={(e) => setRowDraft((r) => ({ ...r, dso: Number(e.target.value) }))} /></div>
              <div className="ma-field"><label className="ma-label" htmlFor="kr-eb">EBITDA Margin (%)</label><input id="kr-eb" type="number" step="0.1" className="ma-input ma-tabular" value={rowDraft.ebitdaMargin} onChange={(e) => setRowDraft((r) => ({ ...r, ebitdaMargin: Number(e.target.value) }))} /></div>
              <div className="ma-field col-span-2"><label className="ma-label" htmlFor="kr-oc">Operating Cash ($k)</label><input id="kr-oc" type="number" className="ma-input ma-tabular" value={rowDraft.operatingCash} onChange={(e) => setRowDraft((r) => ({ ...r, operatingCash: Number(e.target.value) }))} /></div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setRowModalOpen(false)} className="ma-btn ma-btn-secondary">Cancel</button>
              <button type="submit" className="ma-btn ma-btn-primary">Save Snapshot</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
