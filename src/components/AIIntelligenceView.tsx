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
import {
  IconAlertTriangle,
  IconArrowRight,
  IconCheck,
  IconCheckCircle,
  IconClose,
  IconCopy,
  IconDownload,
  IconEdit,
  IconPause,
  IconPlay,
  IconPlus,
  IconRefreshCw,
  IconSliders,
  IconSparkles,
  IconTrash,
  IconVolume2,
} from './Icons';
import {
  buildCompletedReport,
  loadCompletedReport,
  saveCompletedReport,
  type ThemeId,
} from '../lib/diagnosticData';
import {
  loadAiDrafts,
  loadAiScenarios,
  loadAnomalyAlerts,
  loadKpiConfig,
  saveAiDrafts,
  saveAiScenarios,
  saveAnomalyAlerts,
  type AnomalyAlert,
  type SavedAIDraft,
  type SavedScenario,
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

interface AIIntelligenceViewProps {
  theme: ThemeId;
  onNavigate: (route: AppRoute, label?: string) => void;
  onToast: (msg: string) => void;
}

type AITab = 'alerts' | 'forecast' | 'ingestion' | 'voice' | 'drafts';
type DraftTemplate = 'board-memo' | 'lender-update' | 'client-email' | 'kickoff-agenda';

export const AIIntelligenceView: React.FC<AIIntelligenceViewProps> = ({
  theme,
  onNavigate,
  onToast,
}) => {
  const [tab, setTab] = useState<AITab>('alerts');
  const [alerts, setAlerts] = useState<AnomalyAlert[]>(() => loadAnomalyAlerts());
  const [scenarios, setScenarios] = useState<SavedScenario[]>(() => loadAiScenarios());
  const [savedDrafts, setSavedDrafts] = useState<SavedAIDraft[]>(() => loadAiDrafts());
  const kpis = useMemo(() => loadKpiConfig(), []);
  const report = useMemo(() => loadCompletedReport(), []);

  // Alert CRUD Modal
  const [alertModal, setAlertModal] = useState(false);
  const [editingAlert, setEditingAlert] = useState<AnomalyAlert | null>(null);
  const [alertDraft, setAlertDraft] = useState({
    severity: 'High' as AnomalyAlert['severity'],
    category: 'AR Aging' as AnomalyAlert['category'],
    title: '',
    metricDelta: '',
    explanation: '',
    recommendedAction: '',
  });

  // Forecast Sliders + Save Scenario
  const [priceIncreasePct, setPriceIncreasePct] = useState(3);
  const [plannedHires, setPlannedHires] = useState(2);
  const [churnDeltaPct, setChurnDeltaPct] = useState(-1);
  const [dsoDaysSaved, setDsoDaysSaved] = useState(6);
  const [scenarioName, setScenarioName] = useState('');
  const forecastCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const forecastChartRef = useRef<Chart | null>(null);

  // Ingestion
  const [ledgerSource, setLedgerSource] = useState<'QuickBooks Online' | 'Xero'>('QuickBooks Online');
  const [ingesting, setIngesting] = useState(false);
  const [ingestStep, setIngestStep] = useState(0);
  const [ingestedScores, setIngestedScores] = useState<Record<string, number> | null>(null);

  // Voice Briefing with Visual Progress Fallback
  const [speaking, setSpeaking] = useState(false);
  const [voiceProgress, setVoiceProgress] = useState(0);
  const voiceTimerRef = useRef<number | null>(null);
  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  // Drafts CRUD
  const [draftType, setDraftType] = useState<DraftTemplate>('board-memo');
  const [draftTitle, setDraftTitle] = useState('Q2 Executive Board Memo');
  const [draftText, setDraftText] = useState('');

  const openAlerts = alerts.filter((a) => !a.resolved);
  const latestKpi = kpis.series[kpis.series.length - 1];
  const baseRunway =
    kpis.monthlyBurnK > 0
      ? Number((kpis.cashOnHandK / kpis.monthlyBurnK).toFixed(1))
      : 14.2;

  const scenario = useMemo(() => {
    const revBase = kpis.revenueMonthlyK;
    const revMultiplier = 1 + priceIncreasePct / 100 - churnDeltaPct / 100;
    const modeledRevMonthly = revBase * revMultiplier;
    const grossMarginDelta = priceIncreasePct * 0.72 - churnDeltaPct * 0.15;
    const modeledGrossMargin = Math.min(68, Math.max(15, latestKpi.grossMargin + grossMarginDelta));
    const hiringCostMonthlyK = plannedHires * 10.5;
    const modeledEbitdaDelta =
      grossMarginDelta * 0.9 - (hiringCostMonthlyK / Math.max(revBase, 1)) * 100;
    const modeledEbitdaMargin = Math.max(-5, latestKpi.ebitdaMargin + modeledEbitdaDelta);
    const arCashUnlockK = (revBase / 30) * dsoDaysSaved;
    const monthlyCashDeltaK =
      ((modeledEbitdaMargin - latestKpi.ebitdaMargin) / 100) * modeledRevMonthly;
    const effectiveCashStartK = kpis.cashOnHandK + arCashUnlockK;

    const months = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10', 'M11', 'M12'];
    const baselineCash = months.map((_, i) =>
      Math.round(kpis.cashOnHandK + i * (latestKpi.operatingCash * 0.25))
    );
    const modeledCash = months.map((_, i) =>
      Math.round(effectiveCashStartK + i * (latestKpi.operatingCash * 0.25 + monthlyCashDeltaK))
    );
    const modeledRunway = Number(
      (
        effectiveCashStartK /
        Math.max(40, kpis.monthlyBurnK + hiringCostMonthlyK - Math.max(0, monthlyCashDeltaK * 0.35))
      ).toFixed(1)
    );

    return {
      modeledGrossMargin: Number(modeledGrossMargin.toFixed(1)),
      modeledEbitdaMargin: Number(modeledEbitdaMargin.toFixed(1)),
      modeledRunway,
      arCashUnlockK: Math.round(arCashUnlockK),
      annualProfitLiftK: Math.round(monthlyCashDeltaK * 12),
      months,
      baselineCash,
      modeledCash,
    };
  }, [priceIncreasePct, plannedHires, churnDeltaPct, dsoDaysSaved, kpis, latestKpi]);

  useEffect(() => {
    if (tab !== 'forecast' || !forecastCanvasRef.current) return;
    const styles = getComputedStyle(document.documentElement);
    const accent = styles.getPropertyValue('--ma-accent').trim() || '#0d9488';
    const accentSoft = styles.getPropertyValue('--ma-accent-soft').trim() || 'rgba(13,148,136,0.12)';
    const grid = styles.getPropertyValue('--ma-chart-grid').trim() || 'rgba(15,23,42,0.08)';
    const tick = styles.getPropertyValue('--ma-chart-tick').trim() || '#475569';

    forecastChartRef.current?.destroy();
    const ctx = forecastCanvasRef.current.getContext('2d');
    if (!ctx) return;

    forecastChartRef.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels: scenario.months,
        datasets: [
          {
            label: 'AI Modeled Cash ($k)',
            data: scenario.modeledCash,
            borderColor: accent,
            backgroundColor: accentSoft,
            borderWidth: 2.5,
            fill: true,
            tension: 0.3,
            pointRadius: 3.5,
          },
          {
            label: 'Baseline Cash ($k)',
            data: scenario.baselineCash,
            borderColor: '#94a3b8',
            borderWidth: 1.8,
            borderDash: [5, 5],
            fill: false,
            tension: 0.3,
            pointRadius: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { grid: { display: false }, ticks: { color: tick } },
          y: { ticks: { color: tick, callback: (v) => `$${Number(v).toLocaleString()}k` }, grid: { color: grid } },
        },
        plugins: { legend: { position: 'bottom', labels: { color: tick } } },
      },
    });
    return () => { forecastChartRef.current?.destroy(); };
  }, [tab, scenario, theme]);

  // Voice Briefing Script
  const voiceScript = useMemo(() => {
    const score = report ? `${report.overallScore}/100 (${report.statusLabel})` : '71/100 baseline';
    return `Good morning. This is your Meridian Advisory executive briefing. Your overall Business Health Score stands at ${score}. Cash on hand is ${(kpis.cashOnHandK / 1000).toFixed(2)} million dollars with ${baseRunway} months of runway, gross margin at ${latestKpi.grossMargin} percent, and DSO at ${latestKpi.dso} days. Active AI monitoring tracks ${openAlerts.length} anomaly alerts. ${openAlerts[0] ? `Highest priority: ${openAlerts[0].title}. Recommended action: ${openAlerts[0].recommendedAction}` : 'No critical cash anomalies remain open.'} Modeling your target pricing and collections improvement unlocks ${scenario.arCashUnlockK} thousand dollars in working capital.`;
  }, [report, kpis, baseRunway, latestKpi, openAlerts, scenario.arCashUnlockK]);

  useEffect(() => {
    return () => {
      if (speechSupported) window.speechSynthesis.cancel();
      if (voiceTimerRef.current) window.clearInterval(voiceTimerRef.current);
    };
  }, [speechSupported]);

  const stopVoice = () => {
    if (speechSupported) window.speechSynthesis.cancel();
    if (voiceTimerRef.current) window.clearInterval(voiceTimerRef.current);
    setSpeaking(false);
    setVoiceProgress(0);
  };

  const playVoice = () => {
    stopVoice();
    setSpeaking(true);
    setVoiceProgress(5);
    voiceTimerRef.current = window.setInterval(() => {
      setVoiceProgress((p) => {
        if (p >= 100) {
          if (voiceTimerRef.current) window.clearInterval(voiceTimerRef.current);
          setSpeaking(false);
          return 100;
        }
        return p + 5;
      });
    }, 650);

    if (speechSupported) {
      const utter = new SpeechSynthesisUtterance(voiceScript);
      utter.rate = 1.0;
      utter.onend = () => stopVoice();
      window.speechSynthesis.speak(utter);
    }
    onToast('Playing AI Executive Briefing…');
  };

  // Generate & Refine Drafts
  const generateTemplateText = (kind: DraftTemplate, tone: 'standard' | 'concise' | 'urgent' = 'standard') => {
    const score = report ? `${report.overallScore}/100 (${report.statusLabel})` : '71/100';
    const topAlert = openAlerts[0];
    if (tone === 'concise') {
      return `EXECUTIVE SNAPSHOT (${kind.toUpperCase()})\n• Health Score: ${score} | Runway: ${baseRunway} mo | GM: ${latestKpi.grossMargin}% | DSO: ${latestKpi.dso}d\n• Key Priority: ${topAlert ? topAlert.title : 'Maintain 13-week rolling cash forecast'}\n• Modeled Upside: +$${scenario.arCashUnlockK}k cash unlock (-${dsoDaysSaved}d DSO) & +$${scenario.annualProfitLiftK}k/yr profit.`;
    }
    if (tone === 'urgent') {
      return `PRIORITY ACTION NOTICE — ${kind.toUpperCase()}\n\nImmediate Executive Attention Required:\n1. ${topAlert ? `${topAlert.title} (${topAlert.metricDelta})` : 'Review aging receivables >60 days immediately'}\n2. Target Cash Unlock: Execute ${dsoDaysSaved}-day DSO reduction (+$${scenario.arCashUnlockK}k liquidity)\n3. Enforce CFO approval on discounts & vendor renewals >$500/mo.\n\nCurrent Baseline: Score ${score}, Cash $${(kpis.cashOnHandK / 1000).toFixed(2)}M (${baseRunway} mo runway).`;
    }
    if (kind === 'board-memo') {
      return `BOARD BRIEFING MEMORANDUM\nTO: Board of Directors\nFROM: Margaret Vance, Managing Partner\nSUBJECT: Q2 Financial Health & Scenario Outlook\n\nSummary\nOur organization scores ${score} (vs. 68 industry avg). Cash stands at $${(kpis.cashOnHandK / 1000).toFixed(2)}M (${baseRunway} mo runway), gross margin is ${latestKpi.grossMargin}%, and DSO dropped to ${latestKpi.dso} days.\n\nRecommended Plan\n• Unlock +$${scenario.arCashUnlockK}k by tightening DSO by ${dsoDaysSaved} days.\n• Target ${scenario.modeledGrossMargin}% gross margin via ${priceIncreasePct}% pricing discipline.\n${topAlert ? `• Resolve Alert: ${topAlert.title} — ${topAlert.recommendedAction}` : ''}`;
    }
    if (kind === 'lender-update') {
      return `LENDER COVENANT & LIQUIDITY UPDATE\nCash: $${(kpis.cashOnHandK / 1000).toFixed(2)}M (${baseRunway} mo runway) | Monthly Rev: $${kpis.revenueMonthlyK}k\nGross Margin: ${latestKpi.grossMargin}% | EBITDA: ${latestKpi.ebitdaMargin}% | DSO: ${latestKpi.dso} days\nDiagnostic Rating: ${score} (13-week rolling forecast active).`;
    }
    if (kind === 'client-email') {
      return `Hi David,\n\nYour latest Business Health Score is ${score}. Gross margin reached ${latestKpi.grossMargin}% with ${baseRunway} months of runway.\n\nReducing DSO by ${dsoDaysSaved} days unlocks ~$${scenario.arCashUnlockK}k in cash. Ready to review inside our portal.\n\nBest,\nMargaret Vance`;
    }
    return `90-DAY KICKOFF AGENDA\n1. Benchmark Review (${score})\n2. Top Risk & AR Alert Triage\n3. Scenario Modeling (+$${scenario.annualProfitLiftK}k profit lift)\n4. Weekly CFO Coaching Schedule`;
  };

  useEffect(() => {
    setDraftText(generateTemplateText(draftType, 'standard'));
    setDraftTitle(
      draftType === 'board-memo'
        ? 'Q2 Executive Board Memo'
        : draftType === 'lender-update'
        ? 'Lender Covenant Update'
        : draftType === 'client-email'
        ? 'Client Follow-Up Email'
        : '90-Day Kickoff Agenda'
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftType]);

  // Anomaly Alert CRUD
  const openAddAlert = () => {
    setEditingAlert(null);
    setAlertDraft({
      severity: 'High',
      category: 'AR Aging',
      title: '',
      metricDelta: '',
      explanation: '',
      recommendedAction: '',
    });
    setAlertModal(true);
  };
  const openEditAlert = (a: AnomalyAlert) => {
    setEditingAlert(a);
    setAlertDraft({
      severity: a.severity,
      category: a.category,
      title: a.title,
      metricDelta: a.metricDelta,
      explanation: a.explanation,
      recommendedAction: a.recommendedAction,
    });
    setAlertModal(true);
  };
  const saveAlert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertDraft.title.trim()) return;
    if (editingAlert) {
      const next = alerts.map((a) => (a.id === editingAlert.id ? { ...a, ...alertDraft } : a));
      setAlerts(next);
      saveAnomalyAlerts(next);
      onToast('Anomaly alert updated.');
    } else {
      const created: AnomalyAlert = {
        id: `ALT-${Date.now().toString().slice(-4)}`,
        ...alertDraft,
        detectedAt: 'Just now',
        resolved: false,
      };
      const next = [created, ...alerts];
      setAlerts(next);
      saveAnomalyAlerts(next);
      onToast('New anomaly alert added.');
    }
    setAlertModal(false);
  };
  const deleteAlert = (id: string) => {
    const next = alerts.filter((a) => a.id !== id);
    setAlerts(next);
    saveAnomalyAlerts(next);
    onToast('Alert deleted.');
  };

  // Run Ingestion
  const runIngestion = () => {
    setIngesting(true);
    setIngestedScores(null);
    setIngestStep(0);
    window.setTimeout(() => setIngestStep(1), 450);
    window.setTimeout(() => setIngestStep(2), 950);
    window.setTimeout(() => {
      setIngestedScores(
        ledgerSource === 'QuickBooks Online'
          ? { q1: 8, q2: 8, q3: 7, q4: 7, q5: 6, q6: 7, q7: 7, q8: 8, q9: 6, q10: 8, q11: 7, q12: 7, q13: 5, q14: 6, q15: 6, q16: 7, q17: 7, q18: 6, q19: 8, q20: 8, q21: 7, q22: 7, q23: 6, q24: 7 }
          : { q1: 7, q2: 7, q3: 7, q4: 6, q5: 6, q6: 6, q7: 8, q8: 8, q9: 8, q10: 7, q11: 7, q12: 6, q13: 7, q14: 7, q15: 8, q16: 6, q17: 6, q18: 6, q19: 7, q20: 7, q21: 7, q22: 8, q23: 8, q24: 7 }
      );
      setIngesting(false);
      onToast(`Auto-ingested 12 months from ${ledgerSource}.`);
    }, 1400);
  };

  // Save Scenario CRUD
  const handleSaveScenario = () => {
    const label = scenarioName.trim() || `Scenario ${scenarios.length + 1}`;
    const created: SavedScenario = {
      id: `SCN-${Date.now().toString().slice(-4)}`,
      name: label,
      priceIncreasePct,
      plannedHires,
      churnDeltaPct,
      dsoDaysSaved,
      modeledRunway: scenario.modeledRunway,
      annualProfitLiftK: scenario.annualProfitLiftK,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const next = [created, ...scenarios];
    setScenarios(next);
    saveAiScenarios(next);
    setScenarioName('');
    onToast(`Saved scenario "${label}".`);
  };

  const handleSaveDraft = () => {
    const created: SavedAIDraft = {
      id: `DRF-${Date.now().toString().slice(-4)}`,
      title: draftTitle.trim() || 'Saved Executive Draft',
      template: draftType,
      body: draftText,
      updatedAt: new Date().toLocaleDateString(),
    };
    const next = [created, ...savedDrafts];
    setSavedDrafts(next);
    saveAiDrafts(next);
    onToast(`Saved draft "${created.title}".`);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Modern Hero Banner */}
      <section className="rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4" style={{ background: 'var(--ma-sidebar-bg)', color: '#fff' }}>
        <div className="max-w-2xl">
          <span className="ma-badge mb-2 inline-flex items-center gap-1" style={{ backgroundColor: 'var(--ma-accent-tint-dark)', color: 'var(--ma-accent-bright)', borderColor: 'rgba(255,255,255,0.14)' }}>
            <IconSparkles size={12} /><span>AI CFO Intelligence · Working Interactive Suite</span>
          </span>
          <h2 className="text-[19px] sm:text-[21px] font-bold m-0 mb-1">Proactive Financial Intelligence</h2>
          <p className="text-[13px] m-0" style={{ color: 'rgba(226,232,240,0.84)' }}>
            Live anomaly alerts (CRUD), predictive margin sliders, ledger pre-fill, spoken executive briefings, and AI memo drafts.
          </p>
        </div>
        <div className="flex gap-2.5 shrink-0">
          <div className="px-4 py-2 rounded-xl text-center ma-tabular" style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}>
            <div className="text-[18px] font-bold" style={{ color: 'var(--ma-accent-bright)' }}>{openAlerts.length}</div>
            <div className="text-[10px]" style={{ color: '#cbd5e1' }}>Open Alerts</div>
          </div>
          <div className="px-4 py-2 rounded-xl text-center ma-tabular" style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}>
            <div className="text-[18px] font-bold">{scenario.modeledRunway}m</div>
            <div className="text-[10px]" style={{ color: '#cbd5e1' }}>Runway</div>
          </div>
        </div>
      </section>

      {/* Scrollable Mobile-Friendly Tab Bar */}
      <div className="ma-ai-pill-bar no-scrollbar">
        {([
          ['alerts', 'Anomaly Alerts', <IconAlertTriangle key="a" size={14} />],
          ['forecast', 'Predictive Forecast', <IconSliders key="f" size={14} />],
          ['ingestion', 'Ledger Auto-Ingestion', <IconRefreshCw key="i" size={14} />],
          ['voice', 'Voice Briefing', <IconVolume2 key="v" size={14} />],
          ['drafts', 'AI Memos & Drafts', <IconSparkles key="d" size={14} />],
        ] as [AITab, string, React.ReactNode][]).map(([id, label, icon]) => (
          <button key={id} type="button" onClick={() => setTab(id)} className={`ma-btn ma-btn-sm shrink-0 ${tab === id ? 'ma-btn-primary' : 'ma-btn-secondary'}`}>
            {icon}<span>{label}</span>
          </button>
        ))}
      </div>

      {/* 1. ALERTS CRUD */}
      {tab === 'alerts' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px]" style={{ color: 'var(--ma-ink-secondary)' }}>Add, edit, resolve, or delete cash flow alerts.</span>
            <button type="button" onClick={openAddAlert} className="ma-btn ma-btn-primary ma-btn-sm"><IconPlus size={14} /><span>Add Alert</span></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {alerts.map((a) => (
              <article key={a.id} className="ma-card flex flex-col justify-between gap-3" style={{ opacity: a.resolved ? 0.72 : 1 }}>
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`ma-badge ${a.resolved ? 'ma-badge-teal' : a.severity === 'High' ? 'ma-badge-red' : a.severity === 'Medium' ? 'ma-badge-amber' : 'ma-badge-neutral'}`}>
                      {a.resolved ? 'Resolved' : a.severity}
                    </span>
                    <div className="flex gap-1">
                      <button type="button" onClick={() => openEditAlert(a)} className="ma-btn ma-btn-ghost ma-btn-sm" style={{ padding: '3px 6px' }} aria-label="Edit alert"><IconEdit size={12} /></button>
                      <button type="button" onClick={() => deleteAlert(a.id)} className="ma-btn ma-btn-ghost ma-btn-sm" style={{ padding: '3px 6px', color: 'var(--ma-danger-ink)' }} aria-label="Delete alert"><IconTrash size={12} /></button>
                    </div>
                  </div>
                  <div className="text-[11px] font-bold uppercase" style={{ color: 'var(--ma-accent)' }}>{a.category}</div>
                  <h3 className="text-[15px] font-bold m-0">{a.title}</h3>
                  <div className="ma-tabular text-[13.5px] font-bold">{a.metricDelta}</div>
                  <p className="text-[12.5px] m-0" style={{ color: 'var(--ma-ink-secondary)', lineHeight: 1.45 }}>{a.explanation}</p>
                  <div className="p-2.5 rounded-lg border text-[12px]" style={{ backgroundColor: 'var(--ma-bg-canvas)', borderColor: 'var(--ma-border-light)' }}>
                    <strong>Action:</strong> {a.recommendedAction}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = alerts.map((x) => (x.id === a.id ? { ...x, resolved: !x.resolved } : x));
                    setAlerts(next);
                    saveAnomalyAlerts(next);
                  }}
                  className={`ma-btn ma-btn-sm ma-btn-block ${a.resolved ? 'ma-btn-secondary' : 'ma-btn-primary'}`}
                >
                  <IconCheck size={13} /><span>{a.resolved ? 'Reopen' : 'Mark Resolved'}</span>
                </button>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* 2. PREDICTIVE FORECAST + SAVED SCENARIOS */}
      {tab === 'forecast' && (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <section className="lg:col-span-5 ma-card flex flex-col gap-4">
              <h3 className="text-[15.5px] font-bold m-0">Model Levers</h3>
              {([
                ['Pricing Adjustment (%)', priceIncreasePct, setPriceIncreasePct, -5, 12, 0.5, `${priceIncreasePct >= 0 ? '+' : ''}${priceIncreasePct}%`],
                ['Planned Hires', plannedHires, setPlannedHires, 0, 10, 1, `+${plannedHires} FTE`],
                ['Churn Delta (%)', churnDeltaPct, setChurnDeltaPct, -4, 6, 0.5, `${churnDeltaPct > 0 ? '+' : ''}${churnDeltaPct}%`],
                ['DSO Days Saved', dsoDaysSaved, setDsoDaysSaved, 0, 20, 1, `-${dsoDaysSaved}d`],
              ] as const).map(([label, val, setter, min, max, step, display]) => (
                <div key={label} className="ma-field">
                  <div className="flex justify-between ma-label"><span>{label}</span><span className="ma-tabular" style={{ color: 'var(--ma-accent)' }}>{display}</span></div>
                  <input type="range" min={min} max={max} step={step} value={val} onChange={(e) => setter(Number(e.target.value))} style={{ accentColor: 'var(--ma-accent)', width: '100%' }} />
                </div>
              ))}
              <div className="flex gap-2 pt-2 border-t" style={{ borderColor: 'var(--ma-border-light)' }}>
                <input className="ma-input" style={{ height: '38px' }} placeholder="Save scenario name…" value={scenarioName} onChange={(e) => setScenarioName(e.target.value)} />
                <button type="button" onClick={handleSaveScenario} className="ma-btn ma-btn-primary ma-btn-sm shrink-0">Save</button>
              </div>
            </section>

            <section className="lg:col-span-7 flex flex-col gap-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Gross Margin', val: `${scenario.modeledGrossMargin}%` },
                  { label: 'EBITDA', val: `${scenario.modeledEbitdaMargin}%` },
                  { label: 'Runway', val: `${scenario.modeledRunway}m` },
                  { label: 'Cash Unlock', val: `+$${scenario.arCashUnlockK}k` },
                ].map((m) => (
                  <div key={m.label} className="ma-card" style={{ padding: '14px' }}>
                    <div className="text-[11px]" style={{ color: 'var(--ma-ink-muted)' }}>{m.label}</div>
                    <div className="ma-tabular font-bold text-[19px] mt-0.5">{m.val}</div>
                  </div>
                ))}
              </div>
              <div className="ma-card flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <h3 className="text-[15px] font-bold m-0">12-Month Cash Projection</h3>
                  <span className={`ma-badge ${scenario.annualProfitLiftK >= 0 ? 'ma-badge-teal' : 'ma-badge-red'} ma-tabular`}>
                    {scenario.annualProfitLiftK >= 0 ? '+' : ''}${scenario.annualProfitLiftK}k / yr
                  </span>
                </div>
                <div className="relative w-full" style={{ height: '240px' }}><canvas ref={forecastCanvasRef} /></div>
              </div>
            </section>
          </div>

          {/* Saved Scenarios List (Load & Delete) */}
          <section className="ma-card">
            <h3 className="text-[15px] font-bold m-0 mb-3">Saved Forecast Scenarios</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {scenarios.map((s) => (
                <div key={s.id} className="p-3.5 rounded-xl border flex flex-col gap-2" style={{ backgroundColor: 'var(--ma-bg-canvas)', borderColor: 'var(--ma-border-light)' }}>
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-[13.5px] truncate">{s.name}</strong>
                    <button type="button" onClick={() => { const next = scenarios.filter((x) => x.id !== s.id); setScenarios(next); saveAiScenarios(next); onToast('Scenario deleted.'); }} className="ma-btn ma-btn-ghost ma-btn-sm" style={{ padding: '3px 6px', color: 'var(--ma-danger-ink)' }}><IconTrash size={12} /></button>
                  </div>
                  <div className="text-[12px] ma-tabular" style={{ color: 'var(--ma-ink-secondary)' }}>
                    Runway: <strong>{s.modeledRunway}m</strong> · +${s.annualProfitLiftK}k/yr
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPriceIncreasePct(s.priceIncreasePct);
                      setPlannedHires(s.plannedHires);
                      setChurnDeltaPct(s.churnDeltaPct);
                      setDsoDaysSaved(s.dsoDaysSaved);
                      onToast(`Loaded "${s.name}".`);
                    }}
                    className="ma-btn ma-btn-secondary ma-btn-sm"
                  >
                    Load Scenario
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* 3. LEDGER INGESTION */}
      {tab === 'ingestion' && (
        <section className="ma-card flex flex-col gap-4 max-w-4xl">
          <h3 className="text-[17px] font-bold m-0">QuickBooks &amp; Xero Auto-Ingestion</h3>
          <p className="text-[13px] m-0" style={{ color: 'var(--ma-ink-secondary)' }}>
            Extracts 12-month P&amp;L &amp; AR ratios to automatically pre-fill all 24 diagnostic scores.
          </p>
          <div className="flex flex-wrap gap-2.5">
            {(['QuickBooks Online', 'Xero'] as const).map((s) => (
              <button key={s} type="button" onClick={() => setLedgerSource(s)} className={`ma-btn ma-btn-sm ${ledgerSource === s ? 'ma-btn-navy' : 'ma-btn-secondary'}`}>{s}</button>
            ))}
            <button type="button" disabled={ingesting} onClick={runIngestion} className="ma-btn ma-btn-primary ma-btn-sm">
              <IconRefreshCw size={14} /><span>{ingesting ? 'Scanning…' : `Ingest from ${ledgerSource}`}</span>
            </button>
          </div>
          {ingesting && (
            <div className="ma-card-subtle flex flex-col gap-2">
              <span className="text-[13px] font-semibold">
                {ingestStep === 0 ? 'Connecting OAuth…' : ingestStep === 1 ? 'Reading P&L & AR Aging…' : 'Scoring 8 diagnostic pillars…'}
              </span>
              <div className="ma-progress-track"><div className="ma-progress-fill" style={{ width: `${(ingestStep + 1) * 33}%` }} /></div>
            </div>
          )}
          {ingestedScores && (
            <div className="ma-alert ma-alert-success flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2"><IconCheckCircle size={16} />24 scores mapped from {ledgerSource}!</span>
              <button
                type="button"
                onClick={() => {
                  const r = buildCompletedReport(ingestedScores);
                  saveCompletedReport(r);
                  onNavigate('report.html', 'Opening updated report…');
                }}
                className="ma-btn ma-btn-primary ma-btn-sm"
              >
                <span>Apply &amp; View Report</span><IconArrowRight size={13} />
              </button>
            </div>
          )}
        </section>
      )}

      {/* 4. VOICE BRIEFING */}
      {tab === 'voice' && (
        <section className="ma-card flex flex-col gap-4 max-w-4xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-[17px] font-bold m-0">2-Minute Voice Executive Briefing</h3>
            <span className="ma-badge ma-badge-teal">{speaking ? 'Playing' : 'Ready'}</span>
          </div>
          <div className="p-5 rounded-xl flex flex-col gap-3" style={{ background: 'var(--ma-sidebar-bg)', color: '#fff' }}>
            <div className="flex flex-wrap items-center gap-3">
              {!speaking ? (
                <button type="button" onClick={playVoice} className="ma-btn ma-btn-primary"><IconPlay size={14} /><span>Play Briefing</span></button>
              ) : (
                <button type="button" onClick={stopVoice} className="ma-btn ma-btn-secondary"><IconPause size={14} /><span>Stop</span></button>
              )}
              <span className="text-[12.5px]" style={{ color: '#cbd5e1' }}>{speechSupported ? 'Web Speech Audio + Live Visual Tracker' : 'Live Visual Briefing Mode'}</span>
            </div>
            <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.16)' }}>
              <div className="h-full transition-all duration-500" style={{ width: `${voiceProgress}%`, backgroundColor: 'var(--ma-accent-bright)' }} />
            </div>
          </div>
          <div className="ma-card-subtle text-[13.5px]" style={{ lineHeight: 1.7 }}>{voiceScript}</div>
        </section>
      )}

      {/* 5. AI DRAFTS CRUD */}
      {tab === 'drafts' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section className="lg:col-span-8 ma-card flex flex-col gap-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="ma-ai-pill-bar no-scrollbar">
                {([['board-memo', 'Board Memo'], ['lender-update', 'Lender'], ['client-email', 'Client Email'], ['kickoff-agenda', 'Agenda']] as [DraftTemplate, string][]).map(([k, l]) => (
                  <button key={k} type="button" onClick={() => setDraftType(k)} className={`ma-btn ma-btn-sm ${draftType === k ? 'ma-btn-navy' : 'ma-btn-secondary'}`}>{l}</button>
                ))}
              </div>
              <div className="flex gap-1.5">
                <button type="button" onClick={() => { setDraftText(generateTemplateText(draftType, 'concise')); onToast('AI condensed draft.'); }} className="ma-btn ma-btn-secondary ma-btn-sm">Concise</button>
                <button type="button" onClick={() => { setDraftText(generateTemplateText(draftType, 'urgent')); onToast('AI refined urgent tone.'); }} className="ma-btn ma-btn-secondary ma-btn-sm">Urgent</button>
              </div>
            </div>
            <input className="ma-input font-semibold" value={draftTitle} onChange={(e) => setDraftTitle(e.target.value)} aria-label="Draft title" />
            <textarea className="ma-textarea ma-tabular" style={{ minHeight: '240px', fontFamily: 'ui-monospace, monospace', fontSize: '12.5px' }} value={draftText} onChange={(e) => setDraftText(e.target.value)} />
            <div className="flex flex-wrap gap-2 justify-end">
              <button type="button" onClick={() => { navigator.clipboard?.writeText(draftText); onToast('Copied to clipboard.'); }} className="ma-btn ma-btn-secondary ma-btn-sm"><IconCopy size={13} /><span>Copy</span></button>
              <button
                type="button"
                onClick={() => {
                  const blob = new Blob([draftText], { type: 'text/plain' });
                  const u = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = u;
                  a.download = `${draftType}.txt`;
                  a.click();
                  URL.revokeObjectURL(u);
                }}
                className="ma-btn ma-btn-secondary ma-btn-sm"
              >
                <IconDownload size={13} /><span>Download</span>
              </button>
              <button type="button" onClick={handleSaveDraft} className="ma-btn ma-btn-primary ma-btn-sm"><IconPlus size={13} /><span>Save Draft</span></button>
            </div>
          </section>

          <aside className="lg:col-span-4 ma-card flex flex-col gap-3">
            <h3 className="text-[15px] font-bold m-0">Saved Drafts ({savedDrafts.length})</h3>
            {savedDrafts.length === 0 ? (
              <div className="ma-card-subtle text-[12.5px] text-center py-6" style={{ color: 'var(--ma-ink-muted)' }}>No saved drafts yet.</div>
            ) : (
              savedDrafts.map((d) => (
                <div key={d.id} className="p-3 rounded-xl border flex flex-col gap-2" style={{ backgroundColor: 'var(--ma-bg-canvas)', borderColor: 'var(--ma-border-light)' }}>
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-[13px] truncate">{d.title}</strong>
                    <button type="button" onClick={() => { const next = savedDrafts.filter((x) => x.id !== d.id); setSavedDrafts(next); saveAiDrafts(next); onToast('Draft deleted.'); }} className="ma-btn ma-btn-ghost ma-btn-sm" style={{ padding: '2px 5px', color: 'var(--ma-danger-ink)' }}><IconTrash size={12} /></button>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px]" style={{ color: 'var(--ma-ink-muted)' }}>{d.updatedAt}</span>
                    <button type="button" onClick={() => { setDraftTitle(d.title); setDraftText(d.body); onToast('Draft loaded.'); }} className="ma-btn ma-btn-secondary ma-btn-sm">Open</button>
                  </div>
                </div>
              ))
            )}
          </aside>
        </div>
      )}

      {/* Alert CRUD Modal */}
      {alertModal && (
        <div className="ma-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setAlertModal(false)}>
          <form onSubmit={saveAlert} className="ma-modal-dialog flex flex-col gap-3.5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-bold m-0">{editingAlert ? 'Edit Anomaly Alert' : 'Add Anomaly Alert'}</h2>
              <button type="button" onClick={() => setAlertModal(false)} className="ma-btn ma-btn-ghost ma-btn-sm" style={{ padding: '6px' }}><IconClose size={18} /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="ma-field"><label className="ma-label" htmlFor="al-sev">Severity</label><select id="al-sev" className="ma-select" value={alertDraft.severity} onChange={(e) => setAlertDraft((d) => ({ ...d, severity: e.target.value as AnomalyAlert['severity'] }))}><option value="High">High</option><option value="Medium">Medium</option><option value="Low">Low</option></select></div>
              <div className="ma-field"><label className="ma-label" htmlFor="al-cat">Category</label><select id="al-cat" className="ma-select" value={alertDraft.category} onChange={(e) => setAlertDraft((d) => ({ ...d, category: e.target.value as AnomalyAlert['category'] }))}><option value="AR Aging">AR Aging</option><option value="Vendor Creep">Vendor Creep</option><option value="Cash Runway">Cash Runway</option><option value="Margin Drift">Margin Drift</option></select></div>
            </div>
            <div className="ma-field"><label className="ma-label" htmlFor="al-t">Alert Title *</label><input id="al-t" className="ma-input" required value={alertDraft.title} onChange={(e) => setAlertDraft((d) => ({ ...d, title: e.target.value }))} /></div>
            <div className="ma-field"><label className="ma-label" htmlFor="al-m">Metric Delta</label><input id="al-m" className="ma-input" placeholder="+$85,000 vs baseline" value={alertDraft.metricDelta} onChange={(e) => setAlertDraft((d) => ({ ...d, metricDelta: e.target.value }))} /></div>
            <div className="ma-field"><label className="ma-label" htmlFor="al-e">Explanation</label><textarea id="al-e" className="ma-textarea" value={alertDraft.explanation} onChange={(e) => setAlertDraft((d) => ({ ...d, explanation: e.target.value }))} /></div>
            <div className="ma-field"><label className="ma-label" htmlFor="al-a">Recommended Action</label><input id="al-a" className="ma-input" value={alertDraft.recommendedAction} onChange={(e) => setAlertDraft((d) => ({ ...d, recommendedAction: e.target.value }))} /></div>
            <div className="flex justify-end gap-2 pt-1"><button type="button" onClick={() => setAlertModal(false)} className="ma-btn ma-btn-secondary">Cancel</button><button type="submit" className="ma-btn ma-btn-primary">Save Alert</button></div>
          </form>
        </div>
      )}
    </div>
  );
};
