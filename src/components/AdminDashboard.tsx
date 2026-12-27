import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  DoughnutController,
  ArcElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { Sidebar } from './Sidebar';
import { CategoryIcon } from './CategoryIcon';
import { ThemeSwitcher } from './ThemeSwitcher';
import { Wordmark } from './Wordmark';
import { AppFooter } from './AppFooter';
import { KpiDashboardView } from './KpiDashboardView';
import { TaskManagementView } from './TaskManagementView';
import { CoachingRecordsView } from './CoachingRecordsView';
import { AIIntelligenceView } from './AIIntelligenceView';
import { IntegrationsSecurityView } from './IntegrationsSecurityView';
import {
  IconArrowRight,
  IconArrowUpDown,
  IconCheckCircle,
  IconClose,
  IconDownload,
  IconEdit,
  IconFileText,
  IconLayers,
  IconMail,
  IconPlus,
  IconSearch,
  IconSparkles,
  IconTrash,
} from './Icons';
import {
  DIAGNOSTIC_CATEGORIES,
  type CategoryId,
  type ThemeId,
} from '../lib/diagnosticData';
import {
  EMPLOYEE_RANGES,
  INDUSTRIES,
  LEAD_SOURCES,
  REVENUE_RANGES,
  exportLeadsToCsv,
  loadLeads,
  loadLibraryRecommendations,
  resetLeadsToSeed,
  saveBrandSettings,
  saveLeads,
  saveLibraryRecommendations,
  setViewingLeadReportId,
  type AdminNavId,
  type AppRoute,
  type BrandSettings,
  type LeadRecord,
  type LeadSource,
  type LeadStatus,
  type LibraryRecommendation,
  type UserSession,
} from '../lib/meridian';

Chart.register(
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  DoughnutController,
  ArcElement,
  Filler,
  Tooltip,
  Legend
);

interface AdminDashboardProps {
  user: UserSession;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onOpenMobile: () => void;
  onCloseMobile: () => void;
  onLogout: () => void;
  onOpenPreview: () => void;
  onNavigate: (route: AppRoute, label?: string) => void;
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
  branding: BrandSettings;
  onBrandingChange: (next: BrandSettings) => void;
}

const STATUS_BADGE_MAP: Record<LeadStatus, string> = {
  New: 'ma-badge-navy',
  'In Progress': 'ma-badge-blue',
  Completed: 'ma-badge-teal',
  'Consultation Scheduled': 'ma-badge-amber',
};

const ALL_STATUSES: LeadStatus[] = [
  'New',
  'In Progress',
  'Completed',
  'Consultation Scheduled',
];

type SortKey =
  | 'name'
  | 'company'
  | 'industry'
  | 'revenueRange'
  | 'status'
  | 'source'
  | 'date';

const COLOR_PRESETS = [
  { label: 'Horizon Teal', hex: '#0d9488' },
  { label: 'Nordic Cobalt', hex: '#2563eb' },
  { label: 'Warm Amber', hex: '#b45309' },
  { label: 'Forest Pine', hex: '#15803d' },
  { label: 'Slate Plum', hex: '#6d28d9' },
];

const EMPTY_LEAD_DRAFT = {
  name: '',
  email: '',
  phone: '',
  company: '',
  industry: INDUSTRIES[0] as string,
  revenueRange: REVENUE_RANGES[1] as string,
  employees: EMPLOYEE_RANGES[2] as string,
  source: 'Referral' as LeadSource,
  status: 'New' as LeadStatus,
  score: '',
  notes: '',
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onOpenMobile,
  onCloseMobile,
  onLogout,
  onOpenPreview,
  onNavigate,
  theme,
  onThemeChange,
  branding,
  onBrandingChange,
}) => {
  const [activeNav, setActiveNav] = useState<AdminNavId>('dashboard');
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [library, setLibrary] = useState<LibraryRecommendation[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  // Leads Table & Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | LeadStatus>('All');
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [selectedLead, setSelectedLead] = useState<LeadRecord | null>(null);

  // Full Lead CRUD Modal State
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<LeadRecord | null>(null);
  const [leadDraft, setLeadDraft] = useState(EMPTY_LEAD_DRAFT);
  const [confirmDeleteLeadId, setConfirmDeleteLeadId] = useState<string | null>(null);

  // Recommendations Library CRUD Modal State
  const [recModalOpen, setRecModalOpen] = useState(false);
  const [editingRec, setEditingRec] = useState<LibraryRecommendation | null>(null);
  const [confirmDeleteRecId, setConfirmDeleteRecId] = useState<string | null>(null);
  const [recDraft, setRecDraft] = useState<{
    categoryId: CategoryId;
    phase: LibraryRecommendation['phase'];
    title: string;
    actionText: string;
    impact: 'High' | 'Medium';
  }>({
    categoryId: 'financial',
    phase: 'Days 1–30',
    title: '',
    actionText: '',
    impact: 'High',
  });

  // Chart Refs
  const trendCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const donutCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const trendChartRef = useRef<Chart | null>(null);
  const donutChartRef = useRef<Chart | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setLeads(loadLeads());
    setLibrary(loadLibraryRecommendations());
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  };

  // Overview KPI Stats
  const stats = useMemo(() => {
    const total = leads.length;
    const completed = leads.filter(
      (l) => l.status === 'Completed' || l.status === 'Consultation Scheduled'
    ).length;
    const inProgress = leads.filter((l) => l.status === 'In Progress').length;
    const consultations = leads.filter(
      (l) => l.status === 'Consultation Scheduled'
    ).length;
    const conversionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, inProgress, consultations, conversionRate };
  }, [leads]);

  const incompleteLeads = useMemo(
    () => leads.filter((l) => l.status === 'In Progress'),
    [leads]
  );

  const sourceCounts = useMemo(() => {
    const map: Record<string, number> = {};
    LEAD_SOURCES.forEach((s) => { map[s] = 0; });
    leads.forEach((l) => { map[l.source] = (map[l.source] || 0) + 1; });
    return map;
  }, [leads]);

  // Overview Charts
  useEffect(() => {
    if (activeNav !== 'dashboard') return;
    const styles = getComputedStyle(document.documentElement);
    const accent = styles.getPropertyValue('--ma-accent').trim() || '#0d9488';
    const accentFill = styles.getPropertyValue('--ma-accent-soft').trim() || 'rgba(13,148,136,0.1)';
    const gridColor = styles.getPropertyValue('--ma-chart-grid').trim() || 'rgba(15,23,42,0.08)';
    const tickColor = styles.getPropertyValue('--ma-chart-tick').trim() || '#475569';

    if (trendCanvasRef.current) {
      trendChartRef.current?.destroy();
      const ctx = trendCanvasRef.current.getContext('2d');
      if (ctx) {
        const cTotal = stats.completed;
        trendChartRef.current = new Chart(ctx, {
          type: 'line',
          data: {
            labels: ['May 1', 'May 5', 'May 10', 'May 15 (Today)'],
            datasets: [
              {
                label: 'Assessments Completed',
                data: [
                  Math.max(1, Math.floor(cTotal * 0.25)),
                  Math.max(1, Math.floor(cTotal * 0.45)),
                  Math.max(1, Math.floor(cTotal * 0.72)),
                  cTotal,
                ],
                borderColor: accent,
                backgroundColor: accentFill,
                borderWidth: 2.5,
                fill: true,
                tension: 0.36,
                pointBackgroundColor: accent,
                pointBorderColor: '#ffffff',
                pointBorderWidth: 2,
                pointRadius: 4.5,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              x: { grid: { display: false }, ticks: { color: tickColor } },
              y: { beginAtZero: true, ticks: { stepSize: 1, color: tickColor }, grid: { color: gridColor } },
            },
            plugins: {
              legend: { display: false },
              tooltip: { backgroundColor: '#0f172a', padding: 10 },
            },
          },
        });
      }
    }

    if (donutCanvasRef.current) {
      donutChartRef.current?.destroy();
      const ctx = donutCanvasRef.current.getContext('2d');
      if (ctx) {
        donutChartRef.current = new Chart(ctx, {
          type: 'doughnut',
          data: {
            labels: LEAD_SOURCES,
            datasets: [
              {
                data: LEAD_SOURCES.map((s) => sourceCounts[s] || 0),
                backgroundColor: ['#0f172a', accent, '#3b82f6', '#d97706', '#94a3b8'],
                borderWidth: 2,
                borderColor: '#ffffff',
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '66%',
            plugins: {
              legend: {
                position: 'bottom',
                labels: { color: tickColor, boxWidth: 10, padding: 12 },
              },
              tooltip: { backgroundColor: '#0f172a', padding: 10 },
            },
          },
        });
      }
    }

    return () => {
      trendChartRef.current?.destroy();
      donutChartRef.current?.destroy();
    };
  }, [activeNav, stats.completed, sourceCounts, theme, branding.primaryColor]);

  // Filtered & Sorted Leads
  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads
      .filter((l) => {
        if (statusFilter !== 'All' && l.status !== statusFilter) return false;
        if (!q) return true;
        return (
          l.name.toLowerCase().includes(q) ||
          l.company.toLowerCase().includes(q) ||
          l.industry.toLowerCase().includes(q) ||
          l.source.toLowerCase().includes(q) ||
          l.email.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const av = String(a[sortKey] ?? '').toLowerCase();
        const bv = String(b[sortKey] ?? '').toLowerCase();
        if (av < bv) return sortDir === 'asc' ? -1 : 1;
        if (av > bv) return sortDir === 'asc' ? 1 : -1;
        return 0;
      });
  }, [leads, searchQuery, statusFilter, sortKey, sortDir]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((p) => (p === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setSortDir('asc'); }
  };

  // ================= LEAD CRUD =================
  const openAddLeadModal = () => {
    setEditingLead(null);
    setLeadDraft(EMPTY_LEAD_DRAFT);
    setLeadModalOpen(true);
  };

  const openEditLeadModal = (lead: LeadRecord, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingLead(lead);
    setLeadDraft({
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      company: lead.company,
      industry: lead.industry,
      revenueRange: lead.revenueRange,
      employees: lead.employees,
      source: lead.source,
      status: lead.status,
      score: lead.score !== null ? String(lead.score) : '',
      notes: lead.notes || '',
    });
    setLeadModalOpen(true);
  };

  const handleSaveLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadDraft.name.trim() || !leadDraft.company.trim() || !leadDraft.email.trim()) {
      showToast('Please enter Name, Company, and Email.');
      return;
    }
    const parsedScore =
      leadDraft.score.trim() === ''
        ? null
        : Math.max(0, Math.min(100, Number(leadDraft.score)));

    if (editingLead) {
      const updated = leads.map((l) =>
        l.id === editingLead.id
          ? {
              ...l,
              name: leadDraft.name.trim(),
              email: leadDraft.email.trim(),
              phone: leadDraft.phone.trim() || '(000) 000-0000',
              company: leadDraft.company.trim(),
              industry: leadDraft.industry,
              revenueRange: leadDraft.revenueRange,
              employees: leadDraft.employees,
              source: leadDraft.source,
              status: leadDraft.status,
              score: Number.isNaN(parsedScore as number) ? null : parsedScore,
              questionsAnswered:
                parsedScore !== null
                  ? 24
                  : leadDraft.status === 'In Progress'
                  ? Math.max(l.questionsAnswered, 8)
                  : 0,
              notes: leadDraft.notes.trim(),
            }
          : l
      );
      setLeads(updated);
      saveLeads(updated);
      if (selectedLead?.id === editingLead.id) {
        setSelectedLead(updated.find((l) => l.id === editingLead.id) || null);
      }
      showToast(`Updated lead: ${leadDraft.name.trim()}.`);
    } else {
      const created: LeadRecord = {
        id: `LD-${Math.floor(4100 + Math.random() * 899)}`,
        name: leadDraft.name.trim(),
        email: leadDraft.email.trim(),
        phone: leadDraft.phone.trim() || '(312) 555-0199',
        company: leadDraft.company.trim(),
        industry: leadDraft.industry,
        revenueRange: leadDraft.revenueRange,
        employees: leadDraft.employees,
        source: leadDraft.source,
        status: leadDraft.status,
        date: new Date().toISOString().slice(0, 10),
        questionsAnswered:
          parsedScore !== null ? 24 : leadDraft.status === 'In Progress' ? 8 : 0,
        score: Number.isNaN(parsedScore as number) ? null : parsedScore,
        notes: leadDraft.notes.trim() || 'Added manually via Admin Dashboard.',
        isNew: true,
      };
      const updated = [created, ...leads];
      setLeads(updated);
      saveLeads(updated);
      showToast(`Added new lead: ${created.name} (${created.company}).`);
    }
    setLeadModalOpen(false);
  };

  const handleDeleteLead = (leadId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const target = leads.find((l) => l.id === leadId);
    const updated = leads.filter((l) => l.id !== leadId);
    setLeads(updated);
    saveLeads(updated);
    setConfirmDeleteLeadId(null);
    if (selectedLead?.id === leadId) setSelectedLead(null);
    showToast(`Deleted lead ${target?.name || leadId}.`);
  };

  const handleStatusUpdate = (leadId: string, nextStatus: LeadStatus) => {
    const updated = leads.map((l) =>
      l.id === leadId ? { ...l, status: nextStatus, isNew: false } : l
    );
    setLeads(updated);
    saveLeads(updated);
    if (selectedLead?.id === leadId) {
      setSelectedLead({ ...selectedLead, status: nextStatus, isNew: false });
    }
    showToast(`Status updated to ${nextStatus}.`);
  };

  const handleViewLeadReport = (lead: LeadRecord) => {
    setViewingLeadReportId(lead.id);
    setSelectedLead(null);
    onNavigate('report.html', `Loading report for ${lead.company}…`);
  };

  // ================= RECOMMENDATIONS CRUD =================
  const openEditRec = (rec: LibraryRecommendation) => {
    setEditingRec(rec);
    setRecDraft({
      categoryId: rec.categoryId,
      phase: rec.phase,
      title: rec.title,
      actionText: rec.actionText,
      impact: rec.impact,
    });
    setRecModalOpen(true);
  };

  const openAddRec = () => {
    setEditingRec(null);
    setRecDraft({
      categoryId: 'financial',
      phase: 'Days 1–30',
      title: '',
      actionText: '',
      impact: 'High',
    });
    setRecModalOpen(true);
  };

  const handleSaveRec = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recDraft.title.trim() || !recDraft.actionText.trim()) return;
    let updated: LibraryRecommendation[];
    if (editingRec) {
      updated = library.map((item) =>
        item.id === editingRec.id
          ? {
              ...item,
              categoryId: recDraft.categoryId,
              phase: recDraft.phase,
              title: recDraft.title.trim(),
              actionText: recDraft.actionText.trim(),
              impact: recDraft.impact,
            }
          : item
      );
      showToast(`Updated "${recDraft.title.trim()}".`);
    } else {
      const created: LibraryRecommendation = {
        id: `REC-${Date.now().toString().slice(-4)}`,
        categoryId: recDraft.categoryId,
        phase: recDraft.phase,
        title: recDraft.title.trim(),
        actionText: recDraft.actionText.trim(),
        impact: recDraft.impact,
      };
      updated = [created, ...library];
      showToast(`Added "${created.title}" to library.`);
    }
    setLibrary(updated);
    saveLibraryRecommendations(updated);
    setRecModalOpen(false);
  };

  const handleDeleteRec = (id: string) => {
    const updated = library.filter((item) => item.id !== id);
    setLibrary(updated);
    saveLibraryRecommendations(updated);
    setConfirmDeleteRecId(null);
    showToast('Recommendation deleted.');
  };

  const handleUpdateBranding = <K extends keyof BrandSettings>(
    key: K,
    val: BrandSettings[K]
  ) => {
    const next = { ...branding, [key]: val };
    onBrandingChange(next);
    saveBrandSettings(next);
  };

  return (
    <div className="ma-app-shell">
      {/* Floating Always-Visible Toast */}
      {toast && (
        <div className="ma-toast-floating" role="status" data-testid="admin-toast">
          <IconCheckCircle size={16} style={{ color: 'var(--ma-accent-bright)', flexShrink: 0 }} />
          <span>{toast}</span>
        </div>
      )}

      <Sidebar
        role="admin"
        activeId={activeNav}
        onSelect={(id) => setActiveNav(id as AdminNavId)}
        user={user}
        collapsed={collapsed}
        onToggleCollapse={onToggleCollapse}
        mobileOpen={mobileOpen}
        onOpenMobile={onOpenMobile}
        onCloseMobile={onCloseMobile}
        onLogout={onLogout}
        logoText={branding.logoText}
        logoStyle={branding.logoStyle}
      />

      <main className={`ma-main ${collapsed ? 'is-sidebar-collapsed' : ''}`}>
        {/* Modern Glassmorphic Sticky Header */}
        <header className="ma-page-header px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="ma-badge ma-badge-navy" style={{ fontSize: '10.5px' }}>
                Admin Console
              </span>
              <span className="hidden sm:inline" style={{ fontSize: '12px', color: 'var(--ma-ink-muted)' }}>
                {branding.companyName}
              </span>
            </div>
            <h1
              className="truncate"
              style={{
                fontSize: 'var(--ma-text-xl)',
                fontWeight: 700,
                color: 'var(--ma-ink-primary)',
                letterSpacing: '-0.025em',
                margin: 0,
              }}
            >
              {activeNav === 'dashboard' && 'Advisory Overview'}
              {activeNav === 'leads' && 'Leads Pipeline (CRUD)'}
              {activeNav === 'assessments' && 'Assessments & Incomplete'}
              {activeNav === 'recommendations' && 'Recommendations Library'}
              {activeNav === 'kpi-tracking' && 'KPI Tracking Dashboard'}
              {activeNav === 'action-tasks' && '90-Day Task Management'}
              {activeNav === 'coaching-logs' && 'Weekly Coaching Records'}
              {activeNav === 'ai-intelligence' && 'AI CFO Intelligence Suite'}
              {activeNav === 'integrations' && 'CRM, Automations & RBAC'}
              {activeNav === 'settings' && 'Settings & Branding'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ThemeSwitcher theme={theme} onChange={onThemeChange} />
            <button
              type="button"
              onClick={openAddLeadModal}
              className="ma-btn ma-btn-primary ma-btn-sm"
              data-testid="header-add-lead-btn"
            >
              <IconPlus size={14} />
              <span>Add Lead</span>
            </button>
            <button
              type="button"
              onClick={onOpenPreview}
              className="ma-btn ma-btn-secondary ma-btn-sm hidden md:inline-flex"
            >
              <IconLayers size={14} />
              <span>Design Lab</span>
            </button>
          </div>
        </header>

        <div className="ma-content-pad ma-fade-in">
          {/* ================= TAB 1: DASHBOARD OVERVIEW ================= */}
          {activeNav === 'dashboard' && (
            <div className="flex flex-col gap-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
                {[
                  { label: 'Total Leads', value: stats.total, badge: 'CRM', tone: 'ma-badge-navy' },
                  { label: 'Completed', value: stats.completed, badge: 'Scored', tone: 'ma-badge-teal' },
                  { label: 'In Progress', value: stats.inProgress, badge: 'Active', tone: 'ma-badge-blue' },
                  { label: 'Consultations', value: stats.consultations, badge: 'Booked', tone: 'ma-badge-amber' },
                  { label: 'Conversion', value: `${stats.conversionRate}%`, badge: 'Rate', tone: 'ma-badge-teal' },
                ].map((kpi) => (
                  <div key={kpi.label} className="ma-card ma-card-hover flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between gap-1">
                      <span style={{ fontSize: '12px', color: 'var(--ma-ink-muted)', fontWeight: 500 }}>
                        {kpi.label}
                      </span>
                      <span className={`ma-badge ${kpi.tone}`} style={{ fontSize: '10px', padding: '1px 7px' }}>
                        {kpi.badge}
                      </span>
                    </div>
                    <div
                      className="ma-tabular"
                      style={{ fontSize: 'clamp(1.4rem, 2.5vw, 1.85rem)', fontWeight: 700, color: 'var(--ma-ink-primary)', lineHeight: 1.1 }}
                    >
                      {kpi.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <section className="lg:col-span-7 ma-card flex flex-col">
                  <div className="flex items-center justify-between mb-1">
                    <h2 style={{ fontSize: '15px', fontWeight: 700, margin: 0 }}>
                      Assessments Completed This Month
                    </h2>
                    <span className="ma-badge ma-badge-neutral">May 2026</span>
                  </div>
                  <p style={{ fontSize: '12.5px', color: 'var(--ma-ink-muted)', margin: '0 0 14px' }}>
                    Synced live from localStorage lead records.
                  </p>
                  <div className="relative w-full" style={{ height: '240px' }}>
                    <canvas ref={trendCanvasRef} aria-label="Assessments completed trend chart" />
                  </div>
                </section>

                <section className="lg:col-span-5 ma-card flex flex-col">
                  <div className="flex items-center justify-between mb-1">
                    <h2 style={{ fontSize: '15px', fontWeight: 700, margin: 0 }}>
                      Lead Source Breakdown
                    </h2>
                    <span className="ma-badge ma-badge-navy">Attribution</span>
                  </div>
                  <p style={{ fontSize: '12.5px', color: 'var(--ma-ink-muted)', margin: '0 0 10px' }}>
                    Acquisition distribution across channels.
                  </p>
                  <div className="relative w-full mx-auto" style={{ height: '240px', maxWidth: '300px' }}>
                    <canvas ref={donutCanvasRef} aria-label="Lead source breakdown chart" />
                  </div>
                </section>
              </div>

              {/* Recent Leads + Quick CRUD */}
              <section className="ma-card" style={{ padding: 0, overflow: 'hidden' }}>
                <div
                  className="px-5 py-4 border-b flex flex-wrap items-center justify-between gap-2"
                  style={{ borderColor: 'var(--ma-border-light)' }}
                >
                  <div>
                    <h2 style={{ fontSize: '15px', fontWeight: 700, margin: 0 }}>
                      Recent Leads Activity
                    </h2>
                    <p style={{ fontSize: '12px', color: 'var(--ma-ink-muted)', margin: '2px 0 0' }}>
                      Tap any lead to view, edit, delete, or open their diagnostic report.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={openAddLeadModal} className="ma-btn ma-btn-primary ma-btn-sm">
                      <IconPlus size={13} />
                      <span>Add Lead</span>
                    </button>
                    <button type="button" onClick={() => setActiveNav('leads')} className="ma-btn ma-btn-secondary ma-btn-sm">
                      <span>Manage All</span>
                      <IconArrowRight size={13} />
                    </button>
                  </div>
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr style={{ backgroundColor: 'var(--ma-bg-subtle)', borderBottom: '1px solid var(--ma-border-light)', fontSize: '11px', fontWeight: 700, color: 'var(--ma-ink-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        <th className="py-3 px-5">Name</th>
                        <th className="py-3 px-4">Company</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Score</th>
                        <th className="py-3 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leads.slice(0, 5).map((lead) => (
                        <tr key={lead.id} onClick={() => setSelectedLead(lead)} className="ma-lead-row" style={{ fontSize: '13.5px' }}>
                          <td className="py-3 px-5 font-semibold">{lead.name}</td>
                          <td className="py-3 px-4" style={{ color: 'var(--ma-ink-secondary)' }}>{lead.company}</td>
                          <td className="py-3 px-4"><span className={`ma-badge ${STATUS_BADGE_MAP[lead.status]}`}>{lead.status}</span></td>
                          <td className="py-3 px-4 ma-tabular font-semibold">
                            {lead.score !== null ? `${lead.score}/100` : `${lead.questionsAnswered}/24`}
                          </td>
                          <td className="py-3 px-5 text-right">
                            <div className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                              <button type="button" onClick={(e) => openEditLeadModal(lead, e)} className="ma-btn ma-btn-secondary ma-btn-sm" aria-label={`Edit ${lead.name}`}>
                                <IconEdit size={13} />
                              </button>
                              <button type="button" onClick={(e) => handleDeleteLead(lead.id, e)} className="ma-btn ma-btn-danger ma-btn-sm" aria-label={`Delete ${lead.name}`}>
                                <IconTrash size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden divide-y" style={{ borderColor: 'var(--ma-border-light)' }}>
                  {leads.slice(0, 5).map((lead) => (
                    <div key={lead.id} onClick={() => setSelectedLead(lead)} className="p-4 flex flex-col gap-2.5 cursor-pointer">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-[14px] truncate">{lead.name}</div>
                          <div className="text-[12.5px] truncate" style={{ color: 'var(--ma-ink-secondary)' }}>{lead.company}</div>
                        </div>
                        <span className={`ma-badge ${STATUS_BADGE_MAP[lead.status]}`}>{lead.status}</span>
                      </div>
                      <div className="flex items-center justify-between pt-1" onClick={(e) => e.stopPropagation()}>
                        <span className="ma-tabular text-[12px] font-semibold" style={{ color: 'var(--ma-ink-muted)' }}>
                          {lead.score !== null ? `Score: ${lead.score}/100` : `${lead.questionsAnswered}/24 qs`}
                        </span>
                        <div className="flex gap-1.5">
                          <button type="button" onClick={(e) => openEditLeadModal(lead, e)} className="ma-btn ma-btn-secondary ma-btn-sm">
                            <IconEdit size={13} /><span>Edit</span>
                          </button>
                          <button type="button" onClick={(e) => handleDeleteLead(lead.id, e)} className="ma-btn ma-btn-danger ma-btn-sm" aria-label={`Delete ${lead.name}`}>
                            <IconTrash size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Phase 2–3 & AI Suite Quick Launcher */}
              <section className="ma-card">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'var(--ma-accent-soft)', color: 'var(--ma-accent)' }}>
                      <IconSparkles size={16} />
                    </span>
                    <div>
                      <h2 style={{ fontSize: '15.5px', fontWeight: 700, margin: 0 }}>
                        Phase 2, Phase 3 &amp; AI CFO Suite
                      </h2>
                      <p style={{ fontSize: '12px', color: 'var(--ma-ink-muted)', margin: 0 }}>
                        Every module supports Add, Edit &amp; Delete persisted locally.
                      </p>
                    </div>
                  </div>
                  <span className="ma-badge ma-badge-teal">Full CRUD Live</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[
                    { title: 'KPI Tracking', desc: 'Cash runway, gross margin, DSO & monthly ledger CRUD.', go: () => setActiveNav('kpi-tracking'), badge: 'Phase 2' },
                    { title: '90-Day Task Plan', desc: 'Owners, due dates, priorities & complete CRUD swimlanes.', go: () => setActiveNav('action-tasks'), badge: 'Phase 2' },
                    { title: 'Coaching Records', desc: 'Weekly check-in logs, commitments & quarterly reminders.', go: () => setActiveNav('coaching-logs'), badge: 'Phase 2' },
                    { title: 'AI CFO Intelligence', desc: 'Anomaly alerts, margin sliders, QuickBooks sync & voice.', go: () => setActiveNav('ai-intelligence'), badge: 'AI Live' },
                    { title: 'CRM & Automations', desc: 'Integrations, triggers, webhooks & RBAC access controls.', go: () => setActiveNav('integrations'), badge: 'Phase 3' },
                    { title: 'Client Portal', desc: 'Owner vault, PDF board packets & score history CRUD.', go: () => onNavigate('client-portal.html', 'Opening Client Portal…'), badge: 'Phase 2' },
                  ].map((item) => (
                    <button
                      key={item.title}
                      type="button"
                      onClick={item.go}
                      className="text-left p-4 rounded-xl border cursor-pointer transition-all hover:shadow-md"
                      style={{ backgroundColor: 'var(--ma-bg-canvas)', borderColor: 'var(--ma-border-light)' }}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-bold text-[13.5px]" style={{ color: 'var(--ma-ink-primary)' }}>{item.title}</span>
                        <span className="ma-badge ma-badge-navy" style={{ fontSize: '10px', padding: '1px 7px' }}>{item.badge}</span>
                      </div>
                      <p className="text-[12px] m-0" style={{ color: 'var(--ma-ink-secondary)', lineHeight: 1.45 }}>{item.desc}</p>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* ================= TAB 2: FULL LEADS PIPELINE (CRUD + Mobile Cards) ================= */}
          {activeNav === 'leads' && (
            <div className="flex flex-col gap-5">
              <div className="ma-card flex flex-col lg:flex-row lg:items-center justify-between gap-3" style={{ padding: '16px' }}>
                <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
                  <div className="relative flex-1 max-w-md">
                    <IconSearch size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--ma-ink-muted)' }} />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search name, company, industry…"
                      className="ma-input"
                      style={{ paddingLeft: '36px', height: '40px' }}
                    />
                  </div>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as 'All' | LeadStatus)}
                    className="ma-select sm:w-52"
                    style={{ height: '40px' }}
                  >
                    <option value="All">All Statuses ({leads.length})</option>
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={openAddLeadModal} className="ma-btn ma-btn-primary ma-btn-sm" data-testid="leads-add-btn">
                    <IconPlus size={14} />
                    <span>Add Lead</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { exportLeadsToCsv(filteredLeads); showToast(`Exported ${filteredLeads.length} leads to CSV.`); }}
                    className="ma-btn ma-btn-secondary ma-btn-sm"
                  >
                    <IconDownload size={14} />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              {/* Desktop Table */}
              <section className="hidden md:block ma-card" style={{ padding: 0, overflow: 'hidden' }}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse" style={{ minWidth: '880px' }}>
                    <thead>
                      <tr style={{ backgroundColor: 'var(--ma-bg-subtle)', borderBottom: '1px solid var(--ma-border-light)', fontSize: '11px', fontWeight: 700, color: 'var(--ma-ink-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        {(
                          [
                            ['name', 'Name'],
                            ['company', 'Company'],
                            ['industry', 'Industry'],
                            ['revenueRange', 'Revenue'],
                            ['status', 'Status'],
                            ['source', 'Source'],
                            ['date', 'Date'],
                          ] as [SortKey, string][]
                        ).map(([key, label]) => (
                          <th key={key} className="py-3.5 px-4 first:pl-5">
                            <button type="button" onClick={() => handleSort(key)} className="ma-th-sort">
                              <span>{label}</span>
                              <IconArrowUpDown size={11} style={{ opacity: sortKey === key ? 1 : 0.4, color: sortKey === key ? 'var(--ma-accent)' : 'inherit' }} />
                            </button>
                          </th>
                        ))}
                        <th className="py-3.5 px-5 text-right">CRUD</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredLeads.length === 0 ? (
                        <tr><td colSpan={8} className="py-10 text-center" style={{ color: 'var(--ma-ink-muted)' }}>No leads match your filter.</td></tr>
                      ) : (
                        filteredLeads.map((lead) => (
                          <tr key={lead.id} onClick={() => setSelectedLead(lead)} className="ma-lead-row" style={{ fontSize: '13px' }}>
                            <td className="py-3.5 px-4 pl-5 font-semibold">{lead.name}</td>
                            <td className="py-3.5 px-4" style={{ color: 'var(--ma-ink-secondary)' }}>{lead.company}</td>
                            <td className="py-3.5 px-4" style={{ color: 'var(--ma-ink-secondary)' }}>{lead.industry}</td>
                            <td className="py-3.5 px-4 ma-tabular">{lead.revenueRange}</td>
                            <td className="py-3.5 px-4"><span className={`ma-badge ${STATUS_BADGE_MAP[lead.status]}`}>{lead.status}</span></td>
                            <td className="py-3.5 px-4" style={{ color: 'var(--ma-ink-secondary)' }}>{lead.source}</td>
                            <td className="py-3.5 px-4 ma-tabular" style={{ color: 'var(--ma-ink-muted)' }}>{lead.date}</td>
                            <td className="py-3.5 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                              {confirmDeleteLeadId === lead.id ? (
                                <div className="inline-flex items-center gap-1">
                                  <button type="button" onClick={(e) => handleDeleteLead(lead.id, e)} className="ma-btn ma-btn-danger ma-btn-sm">Confirm</button>
                                  <button type="button" onClick={() => setConfirmDeleteLeadId(null)} className="ma-btn ma-btn-ghost ma-btn-sm">No</button>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-1.5">
                                  <button type="button" onClick={(e) => openEditLeadModal(lead, e)} className="ma-btn ma-btn-secondary ma-btn-sm" aria-label={`Edit ${lead.name}`}>
                                    <IconEdit size={13} />
                                  </button>
                                  <button type="button" onClick={() => setConfirmDeleteLeadId(lead.id)} className="ma-btn ma-btn-danger ma-btn-sm" aria-label={`Delete ${lead.name}`}>
                                    <IconTrash size={13} />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Mobile Leads Card List */}
              <div className="md:hidden flex flex-col gap-3">
                {filteredLeads.length === 0 ? (
                  <div className="ma-card text-center py-8" style={{ color: 'var(--ma-ink-muted)' }}>
                    No leads found. Tap "Add Lead" above to create one.
                  </div>
                ) : (
                  filteredLeads.map((lead) => (
                    <article key={lead.id} onClick={() => setSelectedLead(lead)} className="ma-card flex flex-col gap-2.5 cursor-pointer">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-[15px]">{lead.name}</div>
                          <div className="text-[13px]" style={{ color: 'var(--ma-ink-secondary)' }}>{lead.company}</div>
                        </div>
                        <span className={`ma-badge ${STATUS_BADGE_MAP[lead.status]}`}>{lead.status}</span>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px]" style={{ color: 'var(--ma-ink-muted)' }}>
                        <span>{lead.industry}</span>
                        <span className="ma-tabular">{lead.revenueRange}</span>
                        <span>{lead.source}</span>
                        <span className="ma-tabular">{lead.date}</span>
                      </div>
                      <div className="flex items-center justify-between pt-2.5 border-t" style={{ borderColor: 'var(--ma-border-light)' }} onClick={(e) => e.stopPropagation()}>
                        <span className="ma-tabular text-[12.5px] font-bold" style={{ color: 'var(--ma-accent)' }}>
                          {lead.score !== null ? `Score: ${lead.score}/100` : `${lead.questionsAnswered}/24 qs`}
                        </span>
                        <div className="flex gap-1.5">
                          <button type="button" onClick={(e) => openEditLeadModal(lead, e)} className="ma-btn ma-btn-secondary ma-btn-sm">
                            <IconEdit size={13} /><span>Edit</span>
                          </button>
                          {confirmDeleteLeadId === lead.id ? (
                            <button type="button" onClick={(e) => handleDeleteLead(lead.id, e)} className="ma-btn ma-btn-danger ma-btn-sm">Confirm</button>
                          ) : (
                            <button type="button" onClick={() => setConfirmDeleteLeadId(lead.id)} className="ma-btn ma-btn-danger ma-btn-sm" aria-label={`Delete ${lead.name}`}>
                              <IconTrash size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ================= TAB 3: ASSESSMENTS ================= */}
          {activeNav === 'assessments' && (
            <div className="flex flex-col gap-6">
              <section className="ma-card">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0 }}>Incomplete Assessments</h2>
                    <p style={{ fontSize: '13px', color: 'var(--ma-ink-secondary)', margin: '2px 0 0' }}>
                      Leads who paused before Question 24. Send reminders or edit status.
                    </p>
                  </div>
                  <span className="ma-badge ma-badge-blue ma-tabular">{incompleteLeads.length} Active</span>
                </div>
                {incompleteLeads.length === 0 ? (
                  <div className="ma-card-subtle text-center py-6 text-[13px]" style={{ color: 'var(--ma-ink-muted)' }}>
                    All started assessments have been completed.
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {incompleteLeads.map((lead) => {
                      const pct = Math.round((lead.questionsAnswered / 24) * 100);
                      return (
                        <div key={lead.id} className="p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4" style={{ backgroundColor: 'var(--ma-bg-canvas)', borderColor: 'var(--ma-border-light)' }}>
                          <div className="flex-1 min-w-0">
                            <div className="font-bold text-[14.5px]">{lead.name} · <span className="font-normal" style={{ color: 'var(--ma-ink-secondary)' }}>{lead.company}</span></div>
                            <div className="text-[12px] mb-2" style={{ color: 'var(--ma-ink-muted)' }}>{lead.email} · Started {lead.date}</div>
                            <div className="flex items-center gap-3 max-w-md">
                              <div className="ma-progress-track" style={{ height: '7px' }}><div className="ma-progress-fill" style={{ width: `${pct}%` }} /></div>
                              <span className="ma-tabular text-[12px] font-semibold shrink-0">{lead.questionsAnswered}/24</span>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button type="button" onClick={() => showToast(`Reminder sent to ${lead.name} (${lead.email}).`)} className="ma-btn ma-btn-primary ma-btn-sm">
                              <IconMail size={14} /><span>Send Reminder</span>
                            </button>
                            <button type="button" onClick={() => handleStatusUpdate(lead.id, 'Completed')} className="ma-btn ma-btn-secondary ma-btn-sm">
                              Mark Done
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="ma-card">
                <h2 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 12px' }}>Completed Diagnostics</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {leads.filter((l) => l.status === 'Completed' || l.status === 'Consultation Scheduled').map((lead) => (
                    <div key={lead.id} className="p-4 rounded-xl border flex items-center justify-between gap-3" style={{ backgroundColor: 'var(--ma-bg-canvas)', borderColor: 'var(--ma-border-light)' }}>
                      <div className="min-w-0">
                        <div className="font-bold text-[14px] truncate">{lead.company}</div>
                        <div className="text-[12.5px]" style={{ color: 'var(--ma-ink-muted)' }}>{lead.name} · Score <strong>{lead.score ?? '--'}/100</strong></div>
                      </div>
                      <button type="button" onClick={() => handleViewLeadReport(lead)} className="ma-btn ma-btn-secondary ma-btn-sm shrink-0">
                        <IconFileText size={13} /><span>Report</span>
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* ================= TAB 4: RECOMMENDATIONS LIBRARY (FULL CRUD) ================= */}
          {activeNav === 'recommendations' && (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p style={{ fontSize: '13.5px', color: 'var(--ma-ink-secondary)', margin: 0 }}>
                  Add, edit, or delete corrective recommendations grouped by all 8 pillars.
                </p>
                <button type="button" onClick={openAddRec} className="ma-btn ma-btn-primary ma-btn-sm">
                  <IconPlus size={14} /><span>Add Recommendation</span>
                </button>
              </div>
              {DIAGNOSTIC_CATEGORIES.map((cat) => {
                const items = library.filter((r) => r.categoryId === cat.id);
                return (
                  <section key={cat.id} className="ma-card">
                    <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b" style={{ borderColor: 'var(--ma-border-light)' }}>
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'var(--ma-accent-soft)', color: 'var(--ma-accent)' }}>
                          <CategoryIcon id={cat.id} size={16} />
                        </span>
                        <h2 style={{ fontSize: '15.5px', fontWeight: 700, margin: 0 }}>{cat.name}</h2>
                      </div>
                      <span className="ma-badge ma-badge-neutral ma-tabular">{items.length}</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {items.map((rec) => (
                        <article key={rec.id} className="p-4 rounded-xl border flex flex-col justify-between gap-3" style={{ backgroundColor: 'var(--ma-bg-canvas)', borderColor: 'var(--ma-border-light)' }}>
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <span className="ma-badge ma-badge-navy" style={{ fontSize: '10px' }}>{rec.phase}</span>
                              <span className={`ma-badge ${rec.impact === 'High' ? 'ma-badge-teal' : 'ma-badge-amber'}`} style={{ fontSize: '10px' }}>{rec.impact}</span>
                            </div>
                            <h3 style={{ fontSize: '13.5px', fontWeight: 700, margin: '0 0 6px' }}>{rec.title}</h3>
                            <p style={{ fontSize: '12.5px', color: 'var(--ma-ink-secondary)', margin: 0, lineHeight: 1.5 }}>{rec.actionText}</p>
                          </div>
                          <div className="flex justify-end gap-1.5 pt-2 border-t" style={{ borderColor: 'var(--ma-border-light)' }}>
                            <button type="button" onClick={() => openEditRec(rec)} className="ma-btn ma-btn-secondary ma-btn-sm">
                              <IconEdit size={12} /><span>Edit</span>
                            </button>
                            {confirmDeleteRecId === rec.id ? (
                              <button type="button" onClick={() => handleDeleteRec(rec.id)} className="ma-btn ma-btn-danger ma-btn-sm">Confirm</button>
                            ) : (
                              <button type="button" onClick={() => setConfirmDeleteRecId(rec.id)} className="ma-btn ma-btn-danger ma-btn-sm" aria-label={`Delete ${rec.title}`}>
                                <IconTrash size={12} />
                              </button>
                            )}
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}

          {/* ================= PHASE 2 & 3 WORKSPACE TABS ================= */}
          {activeNav === 'kpi-tracking' && (
            <KpiDashboardView theme={theme} onToast={showToast} onOpenAI={() => setActiveNav('ai-intelligence')} />
          )}
          {activeNav === 'action-tasks' && <TaskManagementView onToast={showToast} />}
          {activeNav === 'coaching-logs' && <CoachingRecordsView onToast={showToast} />}
          {activeNav === 'ai-intelligence' && (
            <AIIntelligenceView theme={theme} onNavigate={onNavigate} onToast={showToast} />
          )}
          {activeNav === 'integrations' && <IntegrationsSecurityView onToast={showToast} />}

          {/* ================= TAB 5: SETTINGS & BRANDING ================= */}
          {activeNav === 'settings' && (
            <div className="max-w-3xl flex flex-col gap-5">
              <section className="ma-card flex flex-col gap-4">
                <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0 }}>General Settings</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="ma-field">
                    <label className="ma-label" htmlFor="set-company">Company Name</label>
                    <input id="set-company" className="ma-input" value={branding.companyName} onChange={(e) => handleUpdateBranding('companyName', e.target.value)} />
                  </div>
                  <div className="ma-field">
                    <label className="ma-label" htmlFor="set-sender">Email Sender Name</label>
                    <input id="set-sender" className="ma-input" value={branding.emailSenderName} onChange={(e) => handleUpdateBranding('emailSenderName', e.target.value)} />
                  </div>
                </div>
              </section>

              <section className="ma-card flex flex-col gap-4">
                <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0 }}>Branding &amp; Accent Color</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="ma-field">
                    <label className="ma-label" htmlFor="set-logo-text">Logo Wordmark Text</label>
                    <input id="set-logo-text" className="ma-input" value={branding.logoText} onChange={(e) => handleUpdateBranding('logoText', e.target.value)} />
                  </div>
                  <div className="ma-field">
                    <label className="ma-label" htmlFor="set-logo-style">Wordmark Style</label>
                    <select id="set-logo-style" className="ma-select" value={branding.logoStyle} onChange={(e) => handleUpdateBranding('logoStyle', e.target.value as BrandSettings['logoStyle'])}>
                      <option value="tracked">Tracked Sans</option>
                      <option value="classic">Classic Serif</option>
                      <option value="compact">Compact</option>
                    </select>
                  </div>
                </div>
                <div className="ma-card-subtle flex flex-wrap items-center justify-between gap-4">
                  <Wordmark logoText={branding.logoText} logoStyle={branding.logoStyle} />
                  <div className="px-4 py-2 rounded-lg" style={{ background: 'var(--ma-sidebar-bg)' }}>
                    <Wordmark inverse logoText={branding.logoText} logoStyle={branding.logoStyle} />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <input type="color" value={branding.primaryColor} onChange={(e) => handleUpdateBranding('primaryColor', e.target.value)} style={{ width: '44px', height: '38px', borderRadius: '8px', border: '1px solid var(--ma-border-medium)', cursor: 'pointer' }} />
                  {COLOR_PRESETS.map((p) => (
                    <button key={p.hex} type="button" onClick={() => handleUpdateBranding('primaryColor', p.hex)} className="ma-btn ma-btn-secondary ma-btn-sm">
                      <span style={{ width: '10px', height: '10px', borderRadius: '9999px', backgroundColor: p.hex }} />
                      <span>{p.label}</span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="ma-card flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-[14px]">Reset Prototype Lead Data</div>
                  <div className="text-[12.5px]" style={{ color: 'var(--ma-ink-muted)' }}>Restores the 8 default dummy leads in localStorage.</div>
                </div>
                <button type="button" onClick={() => { setLeads(resetLeadsToSeed()); showToast('Restored 8 default demo leads.'); }} className="ma-btn ma-btn-secondary ma-btn-sm">
                  Reset Leads
                </button>
              </section>
            </div>
          )}
        </div>

        <AppFooter companyName={branding.companyName} />
      </main>

      {/* ================= LEAD DETAIL SLIDE-OVER ================= */}
      {selectedLead && (
        <div className="ma-slideover-backdrop" role="dialog" aria-modal="true" onClick={() => setSelectedLead(null)}>
          <aside className="ma-slideover-panel" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 flex items-start justify-between gap-3" style={{ background: 'var(--ma-sidebar-bg)', color: '#fff' }}>
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="ma-tabular text-[11px]" style={{ color: '#94a3b8' }}>{selectedLead.id}</span>
                  <span className={`ma-badge ${STATUS_BADGE_MAP[selectedLead.status]}`}>{selectedLead.status}</span>
                </div>
                <h2 className="text-[18px] font-bold m-0 truncate">{selectedLead.name}</h2>
                <div className="text-[13px] truncate" style={{ color: '#cbd5e1' }}>{selectedLead.company}</div>
              </div>
              <button type="button" onClick={() => setSelectedLead(null)} aria-label="Close detail panel" className="ma-sidebar-toggle">
                <IconClose size={16} />
              </button>
            </div>

            <div className="p-5 flex-1 overflow-y-auto flex flex-col gap-4">
              <div className="ma-card-subtle flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase" style={{ color: 'var(--ma-ink-muted)' }}>Diagnostic Progress</div>
                  <div className="font-bold text-[14.5px]">{selectedLead.score !== null ? 'Completed Assessment' : `${selectedLead.questionsAnswered}/24 Answered`}</div>
                </div>
                <div className="rounded-xl px-4 py-2 text-center ma-tabular" style={{ backgroundColor: 'var(--ma-navy-900)', color: '#fff' }}>
                  <div className="text-[20px] font-bold leading-none">{selectedLead.score ?? '—'}</div>
                  <div className="text-[9.5px] mt-1" style={{ color: '#94a3b8' }}>SCORE</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-[13px]">
                <div><div className="text-[11px]" style={{ color: 'var(--ma-ink-muted)' }}>Email</div><div className="font-medium break-all">{selectedLead.email}</div></div>
                <div><div className="text-[11px]" style={{ color: 'var(--ma-ink-muted)' }}>Phone</div><div className="font-medium ma-tabular">{selectedLead.phone}</div></div>
                <div><div className="text-[11px]" style={{ color: 'var(--ma-ink-muted)' }}>Industry</div><div className="font-medium">{selectedLead.industry}</div></div>
                <div><div className="text-[11px]" style={{ color: 'var(--ma-ink-muted)' }}>Revenue</div><div className="font-medium ma-tabular">{selectedLead.revenueRange}</div></div>
                <div><div className="text-[11px]" style={{ color: 'var(--ma-ink-muted)' }}>Employees</div><div className="font-medium ma-tabular">{selectedLead.employees}</div></div>
                <div><div className="text-[11px]" style={{ color: 'var(--ma-ink-muted)' }}>Source</div><div className="font-medium">{selectedLead.source}</div></div>
              </div>

              {selectedLead.notes && (
                <div className="ma-card-subtle text-[13px]">
                  <div className="text-[11px] font-bold uppercase mb-1" style={{ color: 'var(--ma-ink-muted)' }}>Notes</div>
                  <p className="m-0" style={{ color: 'var(--ma-ink-secondary)' }}>{selectedLead.notes}</p>
                </div>
              )}

              <div className="ma-field">
                <label className="ma-label" htmlFor="panel-st">Update Status</label>
                <select id="panel-st" className="ma-select" value={selectedLead.status} onChange={(e) => handleStatusUpdate(selectedLead.id, e.target.value as LeadStatus)}>
                  {ALL_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
            </div>

            <div className="p-4 border-t flex flex-wrap items-center justify-between gap-2" style={{ borderColor: 'var(--ma-border-light)', backgroundColor: 'var(--ma-bg-subtle)' }}>
              <div className="flex gap-1.5">
                <button type="button" onClick={() => openEditLeadModal(selectedLead)} className="ma-btn ma-btn-secondary ma-btn-sm">
                  <IconEdit size={13} /><span>Edit</span>
                </button>
                <button type="button" onClick={() => handleDeleteLead(selectedLead.id)} className="ma-btn ma-btn-danger ma-btn-sm">
                  <IconTrash size={13} /><span>Delete</span>
                </button>
              </div>
              <button type="button" onClick={() => handleViewLeadReport(selectedLead)} className="ma-btn ma-btn-primary ma-btn-sm">
                <IconFileText size={14} /><span>View Report</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* ================= ADD / EDIT LEAD MODAL ================= */}
      {leadModalOpen && (
        <div className="ma-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setLeadModalOpen(false)}>
          <form onSubmit={handleSaveLead} className="ma-modal-dialog flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-bold m-0">{editingLead ? 'Edit Lead Record' : 'Add New Lead'}</h2>
              <button type="button" onClick={() => setLeadModalOpen(false)} className="ma-btn ma-btn-ghost ma-btn-sm" style={{ padding: '6px' }}>
                <IconClose size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="ma-field">
                <label className="ma-label" htmlFor="ld-name">Full Name *</label>
                <input id="ld-name" className="ma-input" required placeholder="Elena Rostova" value={leadDraft.name} onChange={(e) => setLeadDraft((d) => ({ ...d, name: e.target.value }))} />
              </div>
              <div className="ma-field">
                <label className="ma-label" htmlFor="ld-company">Company Name *</label>
                <input id="ld-company" className="ma-input" required placeholder="Harborview Precision" value={leadDraft.company} onChange={(e) => setLeadDraft((d) => ({ ...d, company: e.target.value }))} />
              </div>
              <div className="ma-field">
                <label className="ma-label" htmlFor="ld-email">Email *</label>
                <input id="ld-email" type="email" className="ma-input" required placeholder="name@company.com" value={leadDraft.email} onChange={(e) => setLeadDraft((d) => ({ ...d, email: e.target.value }))} />
              </div>
              <div className="ma-field">
                <label className="ma-label" htmlFor="ld-phone">Phone</label>
                <input id="ld-phone" className="ma-input" placeholder="(312) 555-0194" value={leadDraft.phone} onChange={(e) => setLeadDraft((d) => ({ ...d, phone: e.target.value }))} />
              </div>
              <div className="ma-field">
                <label className="ma-label" htmlFor="ld-ind">Industry</label>
                <select id="ld-ind" className="ma-select" value={leadDraft.industry} onChange={(e) => setLeadDraft((d) => ({ ...d, industry: e.target.value }))}>
                  {INDUSTRIES.map((i) => <option key={i} value={i}>{i}</option>)}
                </select>
              </div>
              <div className="ma-field">
                <label className="ma-label" htmlFor="ld-rev">Revenue Range</label>
                <select id="ld-rev" className="ma-select" value={leadDraft.revenueRange} onChange={(e) => setLeadDraft((d) => ({ ...d, revenueRange: e.target.value }))}>
                  {REVENUE_RANGES.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="ma-field">
                <label className="ma-label" htmlFor="ld-emp">Employees</label>
                <select id="ld-emp" className="ma-select" value={leadDraft.employees} onChange={(e) => setLeadDraft((d) => ({ ...d, employees: e.target.value }))}>
                  {EMPLOYEE_RANGES.map((emp) => <option key={emp} value={emp}>{emp}</option>)}
                </select>
              </div>
              <div className="ma-field">
                <label className="ma-label" htmlFor="ld-src">Attribution Source</label>
                <select id="ld-src" className="ma-select" value={leadDraft.source} onChange={(e) => setLeadDraft((d) => ({ ...d, source: e.target.value as LeadSource }))}>
                  {LEAD_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="ma-field">
                <label className="ma-label" htmlFor="ld-status">Pipeline Status</label>
                <select id="ld-status" className="ma-select" value={leadDraft.status} onChange={(e) => setLeadDraft((d) => ({ ...d, status: e.target.value as LeadStatus }))}>
                  {ALL_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
              <div className="ma-field">
                <label className="ma-label" htmlFor="ld-score">Health Score (0–100 optional)</label>
                <input id="ld-score" type="number" min={0} max={100} className="ma-input ma-tabular" placeholder="Leave blank if incomplete" value={leadDraft.score} onChange={(e) => setLeadDraft((d) => ({ ...d, score: e.target.value }))} />
              </div>
            </div>

            <div className="ma-field">
              <label className="ma-label" htmlFor="ld-notes">Advisory Notes</label>
              <textarea id="ld-notes" className="ma-textarea" placeholder="Key context, lender dates, or CFO goals…" value={leadDraft.notes} onChange={(e) => setLeadDraft((d) => ({ ...d, notes: e.target.value }))} />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setLeadModalOpen(false)} className="ma-btn ma-btn-secondary">Cancel</button>
              <button type="submit" className="ma-btn ma-btn-primary">{editingLead ? 'Save Changes' : 'Create Lead'}</button>
            </div>
          </form>
        </div>
      )}

      {/* ================= RECOMMENDATION ADD/EDIT MODAL ================= */}
      {recModalOpen && (
        <div className="ma-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setRecModalOpen(false)}>
          <form onSubmit={handleSaveRec} className="ma-modal-dialog flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-bold m-0">{editingRec ? 'Edit Recommendation' : 'Add Recommendation'}</h2>
              <button type="button" onClick={() => setRecModalOpen(false)} className="ma-btn ma-btn-ghost ma-btn-sm" style={{ padding: '6px' }}>
                <IconClose size={18} />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="ma-field">
                <label className="ma-label" htmlFor="rec-cat">Category</label>
                <select id="rec-cat" className="ma-select" value={recDraft.categoryId} onChange={(e) => setRecDraft((p) => ({ ...p, categoryId: e.target.value as CategoryId }))}>
                  {DIAGNOSTIC_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="ma-field">
                <label className="ma-label" htmlFor="rec-phase">Phase</label>
                <select id="rec-phase" className="ma-select" value={recDraft.phase} onChange={(e) => setRecDraft((p) => ({ ...p, phase: e.target.value as LibraryRecommendation['phase'] }))}>
                  <option value="Days 1–30">Days 1–30</option>
                  <option value="Days 31–60">Days 31–60</option>
                  <option value="Days 61–90">Days 61–90</option>
                </select>
              </div>
              <div className="ma-field">
                <label className="ma-label" htmlFor="rec-impact">Impact</label>
                <select id="rec-impact" className="ma-select" value={recDraft.impact} onChange={(e) => setRecDraft((p) => ({ ...p, impact: e.target.value as 'High' | 'Medium' }))}>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                </select>
              </div>
            </div>
            <div className="ma-field">
              <label className="ma-label" htmlFor="rec-title">Title</label>
              <input id="rec-title" className="ma-input" required value={recDraft.title} onChange={(e) => setRecDraft((p) => ({ ...p, title: e.target.value }))} />
            </div>
            <div className="ma-field">
              <label className="ma-label" htmlFor="rec-text">Action Details</label>
              <textarea id="rec-text" className="ma-textarea" required value={recDraft.actionText} onChange={(e) => setRecDraft((p) => ({ ...p, actionText: e.target.value }))} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setRecModalOpen(false)} className="ma-btn ma-btn-secondary">Cancel</button>
              <button type="submit" className="ma-btn ma-btn-primary">Save to Library</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
