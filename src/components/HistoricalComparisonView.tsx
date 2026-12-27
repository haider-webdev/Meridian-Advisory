import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { CategoryIcon } from './CategoryIcon';
import {
  IconArrowRight,
  IconBell,
  IconClose,
  IconEdit,
  IconPlus,
  IconTrash,
} from './Icons';
import {
  DIAGNOSTIC_CATEGORIES,
  type CategoryId,
  type ThemeId,
} from '../lib/diagnosticData';
import {
  loadHistorySnapshots,
  loadReminderConfig,
  saveHistorySnapshots,
  saveReminderConfig,
  type HistoricalSnapshot,
  type QuarterlyReminderConfig,
} from '../lib/phase2Data';
import type { AppRoute } from '../lib/meridian';

Chart.register(
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  Tooltip,
  Legend
);

interface HistoricalComparisonViewProps {
  theme: ThemeId;
  onNavigate: (route: AppRoute, label?: string) => void;
  onToast: (msg: string) => void;
}

const DEFAULT_SCORES: Record<CategoryId, number> = {
  strategy: 75,
  operations: 72,
  financial: 70,
  leadership: 78,
  risk: 65,
  sales: 74,
  customer: 80,
  technology: 68,
};

export const HistoricalComparisonView: React.FC<HistoricalComparisonViewProps> = ({
  theme,
  onNavigate,
  onToast,
}) => {
  const [snapshots, setSnapshots] = useState<HistoricalSnapshot[]>(() =>
    loadHistorySnapshots()
  );
  const [reminder, setReminder] = useState<QuarterlyReminderConfig>(() =>
    loadReminderConfig()
  );
  const [compareA, setCompareA] = useState(snapshots[0]?.id || '');
  const [compareB, setCompareB] = useState(
    snapshots[snapshots.length - 1]?.id || ''
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSnap, setEditingSnap] = useState<HistoricalSnapshot | null>(null);
  const [draft, setDraft] = useState({
    quarterLabel: 'Q2 2026',
    date: new Date().toISOString().slice(0, 10),
    notes: '',
    scores: { ...DEFAULT_SCORES },
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  const snapA = useMemo(
    () => snapshots.find((s) => s.id === compareA) || snapshots[0],
    [snapshots, compareA]
  );
  const snapB = useMemo(
    () =>
      snapshots.find((s) => s.id === compareB) ||
      snapshots[snapshots.length - 1],
    [snapshots, compareB]
  );

  useEffect(() => {
    if (!canvasRef.current || snapshots.length === 0) return;
    const styles = getComputedStyle(document.documentElement);
    const accent = styles.getPropertyValue('--ma-accent').trim() || '#0d9488';
    const accentSoft = styles.getPropertyValue('--ma-accent-soft').trim() || 'rgba(13,148,136,0.12)';
    const grid = styles.getPropertyValue('--ma-chart-grid').trim() || 'rgba(15,23,42,0.08)';
    const tick = styles.getPropertyValue('--ma-chart-tick').trim() || '#475569';

    chartRef.current?.destroy();
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    chartRef.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels: snapshots.map((s) => s.quarterLabel),
        datasets: [
          {
            label: 'Overall Health Score',
            data: snapshots.map((s) => s.overallScore),
            borderColor: accent,
            backgroundColor: accentSoft,
            borderWidth: 2.5,
            fill: true,
            tension: 0.3,
            pointRadius: 5,
            pointBackgroundColor: accent,
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { grid: { display: false }, ticks: { color: tick } },
          y: { min: 20, max: 100, ticks: { color: tick }, grid: { color: grid } },
        },
        plugins: { legend: { position: 'bottom', labels: { color: tick } } },
      },
    });
    return () => { chartRef.current?.destroy(); };
  }, [snapshots, theme]);

  const openAdd = () => {
    setEditingSnap(null);
    setDraft({
      quarterLabel: 'Q2 2026',
      date: new Date().toISOString().slice(0, 10),
      notes: '',
      scores: { ...DEFAULT_SCORES },
    });
    setModalOpen(true);
  };

  const openEdit = (s: HistoricalSnapshot) => {
    setEditingSnap(s);
    setDraft({
      quarterLabel: s.quarterLabel,
      date: s.date,
      notes: s.notes,
      scores: { ...s.scoresByCategory },
    });
    setModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (snapshots.length <= 1) {
      onToast('Keep at least one snapshot.');
      return;
    }
    const next = snapshots.filter((s) => s.id !== id);
    setSnapshots(next);
    saveHistorySnapshots(next);
    onToast('Historical snapshot deleted.');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const values = Object.values(draft.scores);
    const overall = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
    if (editingSnap) {
      const next = snapshots.map((s) =>
        s.id === editingSnap.id
          ? {
              ...s,
              quarterLabel: draft.quarterLabel.trim(),
              date: draft.date,
              notes: draft.notes.trim(),
              scoresByCategory: { ...draft.scores },
              overallScore: overall,
            }
          : s
      );
      setSnapshots(next);
      saveHistorySnapshots(next);
      onToast(`Updated ${draft.quarterLabel}.`);
    } else {
      const created: HistoricalSnapshot = {
        id: `HIST-${Date.now().toString().slice(-4)}`,
        quarterLabel: draft.quarterLabel.trim(),
        date: draft.date,
        overallScore: overall,
        notes: draft.notes.trim() || 'Quarterly reassessment snapshot.',
        scoresByCategory: { ...draft.scores },
      };
      const next = [...snapshots, created];
      setSnapshots(next);
      saveHistorySnapshots(next);
      setCompareB(created.id);
      onToast(`Added ${created.quarterLabel} (${overall}/100).`);
    }
    setModalOpen(false);
  };

  const totalDelta = snapB && snapA ? snapB.overallScore - snapA.overallScore : 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-8 ma-card">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h2 className="text-[16px] font-bold m-0">Quarterly Score Progression</h2>
            <div className="flex items-center gap-2">
              <span className={`ma-badge ${totalDelta >= 0 ? 'ma-badge-teal' : 'ma-badge-red'} ma-tabular`}>
                {totalDelta >= 0 ? `+${totalDelta}` : totalDelta} pts
              </span>
              <button type="button" onClick={openAdd} className="ma-btn ma-btn-primary ma-btn-sm">
                <IconPlus size={13} /><span>Add Quarter</span>
              </button>
            </div>
          </div>
          <div className="relative w-full" style={{ height: '240px' }}><canvas ref={canvasRef} /></div>
        </section>

        <section className="lg:col-span-4 ma-card flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="ma-badge ma-badge-navy inline-flex items-center gap-1"><IconBell size={11} />Auto Check-In</span>
              <button
                type="button"
                role="switch"
                aria-checked={reminder.enabled}
                onClick={() => {
                  const next = { ...reminder, enabled: !reminder.enabled };
                  setReminder(next);
                  saveReminderConfig(next);
                  onToast(next.enabled ? 'Quarterly reminder enabled.' : 'Paused.');
                }}
                className={`ma-switch ${reminder.enabled ? 'is-on' : ''}`}
              >
                <span className="ma-switch-thumb" />
              </button>
            </div>
            <h3 className="text-[15.5px] font-bold m-0 mb-1">Next Reassessment: {reminder.nextDueDate}</h3>
            <p className="text-[12.5px] m-0" style={{ color: 'var(--ma-ink-secondary)' }}>Every {reminder.cadenceDays} days to {reminder.recipientEmail}.</p>
          </div>
          <button type="button" onClick={() => onNavigate('quick-assessment.html', 'Launching Reassessment…')} className="ma-btn ma-btn-primary ma-btn-block">
            <span>Run Reassessment Now</span>
            <IconArrowRight size={14} />
          </button>
        </section>
      </div>

      {/* Saved Quarter Snapshots CRUD Strip */}
      <section className="ma-card">
        <h3 className="text-[15px] font-bold m-0 mb-3">Saved Quarterly Snapshots (CRUD)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {snapshots.map((s) => (
            <div key={s.id} className="p-3.5 rounded-xl border flex flex-col gap-2" style={{ backgroundColor: 'var(--ma-bg-canvas)', borderColor: 'var(--ma-border-light)' }}>
              <div className="flex items-center justify-between">
                <strong className="text-[14px]">{s.quarterLabel}</strong>
                <span className="ma-badge ma-badge-teal ma-tabular">{s.overallScore}/100</span>
              </div>
              <div className="text-[12px]" style={{ color: 'var(--ma-ink-muted)' }}>{s.date} · {s.notes}</div>
              <div className="flex justify-end gap-1.5 pt-1">
                <button type="button" onClick={() => openEdit(s)} className="ma-btn ma-btn-secondary ma-btn-sm"><IconEdit size={12} /><span>Edit</span></button>
                <button type="button" onClick={() => handleDelete(s.id)} className="ma-btn ma-btn-danger ma-btn-sm"><IconTrash size={12} /></button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Side-by-Side Comparison */}
      {snapA && snapB && (
        <section className="ma-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="px-5 py-4 border-b flex flex-wrap items-center justify-between gap-2.5" style={{ borderColor: 'var(--ma-border-light)' }}>
            <h3 className="text-[15px] font-bold m-0">Pillar Comparison</h3>
            <div className="flex items-center gap-2">
              <select className="ma-select w-32 sm:w-40" style={{ height: '34px', fontSize: '12px' }} value={snapA.id} onChange={(e) => setCompareA(e.target.value)}>
                {snapshots.map((s) => <option key={s.id} value={s.id}>{s.quarterLabel}</option>)}
              </select>
              <span className="text-[12px]" style={{ color: 'var(--ma-ink-muted)' }}>vs</span>
              <select className="ma-select w-32 sm:w-40" style={{ height: '34px', fontSize: '12px' }} value={snapB.id} onChange={(e) => setCompareB(e.target.value)}>
                {snapshots.map((s) => <option key={s.id} value={s.id}>{s.quarterLabel}</option>)}
              </select>
            </div>
          </div>

          <div className="divide-y" style={{ borderColor: 'var(--ma-border-light)' }}>
            {DIAGNOSTIC_CATEGORIES.map((cat) => {
              const a = snapA.scoresByCategory[cat.id];
              const b = snapB.scoresByCategory[cat.id];
              const diff = b - a;
              return (
                <div key={cat.id} className="px-5 py-3 flex items-center justify-between gap-3 text-[13px]">
                  <span className="inline-flex items-center gap-2 font-semibold min-w-0 truncate">
                    <CategoryIcon id={cat.id} size={14} />{cat.shortName}
                  </span>
                  <div className="flex items-center gap-3 ma-tabular shrink-0">
                    <span style={{ color: 'var(--ma-ink-muted)' }}>{a} → <strong>{b}</strong></span>
                    <span className={`ma-badge ${diff > 0 ? 'ma-badge-teal' : diff < 0 ? 'ma-badge-red' : 'ma-badge-neutral'}`}>
                      {diff > 0 ? `+${diff}` : diff}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {modalOpen && (
        <div className="ma-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setModalOpen(false)}>
          <form onSubmit={handleSave} className="ma-modal-dialog flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-bold m-0">{editingSnap ? 'Edit Quarter Snapshot' : 'Add Quarter Snapshot'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="ma-btn ma-btn-ghost ma-btn-sm" style={{ padding: '6px' }}><IconClose size={18} /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="ma-field"><label className="ma-label" htmlFor="hs-q">Quarter Label</label><input id="hs-q" className="ma-input" required value={draft.quarterLabel} onChange={(e) => setDraft((d) => ({ ...d, quarterLabel: e.target.value }))} /></div>
              <div className="ma-field"><label className="ma-label" htmlFor="hs-d">Date</label><input id="hs-d" type="date" className="ma-input ma-tabular" value={draft.date} onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {DIAGNOSTIC_CATEGORIES.map((cat) => (
                <div key={cat.id} className="ma-field">
                  <label className="ma-label" htmlFor={`hs-${cat.id}`}>{cat.shortName}</label>
                  <input
                    id={`hs-${cat.id}`}
                    type="number"
                    min={0}
                    max={100}
                    className="ma-input ma-tabular"
                    style={{ height: '38px' }}
                    value={draft.scores[cat.id]}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        scores: { ...d.scores, [cat.id]: Math.max(0, Math.min(100, Number(e.target.value) || 0)) },
                      }))
                    }
                  />
                </div>
              ))}
            </div>
            <div className="ma-field"><label className="ma-label" htmlFor="hs-n">Notes</label><textarea id="hs-n" className="ma-textarea" value={draft.notes} onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))} /></div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="ma-btn ma-btn-secondary">Cancel</button>
              <button type="submit" className="ma-btn ma-btn-primary">Save Snapshot</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
