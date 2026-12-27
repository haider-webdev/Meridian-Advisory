import React, { useEffect, useState } from 'react';
import { Sidebar } from './Sidebar';
import { CategoryIcon } from './CategoryIcon';
import { ThemeSwitcher } from './ThemeSwitcher';
import { AppFooter } from './AppFooter';
import { routeForClientNav } from './ClientWorkspaceShell';
import type { BrandSettings } from '../lib/meridian';
import {
  IconArrowRight,
  IconCheckCircle,
  IconClock,
  IconClipboardCheck,
  IconBarChart,
  IconLayers,
  IconRotateCcw,
} from './Icons';
import {
  DIAGNOSTIC_CATEGORIES,
  QUICK_QUESTIONS,
  clearQuickProgress,
  loadCompletedReport,
  loadQuickProgress,
  type QuickAssessmentState,
  type ThemeId,
} from '../lib/diagnosticData';
import {
  HERO_IMAGES,
  type AppRoute,
  type ClientNavId,
  type UserSession,
} from '../lib/meridian';

interface AssessmentStartPageProps {
  user: UserSession;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onOpenMobile: () => void;
  onCloseMobile: () => void;
  onLogout: () => void;
  onNavigate: (route: AppRoute, label?: string) => void;
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
  branding?: BrandSettings;
}

export const AssessmentStartPage: React.FC<AssessmentStartPageProps> = ({
  user,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onOpenMobile,
  onCloseMobile,
  onLogout,
  onNavigate,
  theme,
  onThemeChange,
  branding,
}) => {
  const [savedProgress, setSavedProgress] = useState<QuickAssessmentState | null>(
    null
  );
  const [hasCompletedReport, setHasCompletedReport] = useState(false);

  useEffect(() => {
    const progress = loadQuickProgress();
    if (
      progress &&
      !progress.completed &&
      Object.keys(progress.answers || {}).length > 0
    ) {
      setSavedProgress(progress);
    } else {
      setSavedProgress(null);
    }
    setHasCompletedReport(Boolean(loadCompletedReport()));
  }, []);

  const handleSidebarSelect = (id: string) => {
    const navId = id as ClientNavId;
    if (navId === 'assessment-home') return;
    onNavigate(routeForClientNav(navId), 'Opening workspace…');
  };

  const handleStartFresh = () => {
    clearQuickProgress();
    setSavedProgress(null);
    onNavigate('quick-assessment.html', 'Starting Quick Assessment…');
  };

  const savedCount = savedProgress
    ? Object.keys(savedProgress.answers).length
    : 0;
  const savedQuestion = savedProgress
    ? QUICK_QUESTIONS[savedProgress.currentIndex] || QUICK_QUESTIONS[0]
    : null;
  const savedCat = savedQuestion
    ? DIAGNOSTIC_CATEGORIES.find((c) => c.id === savedQuestion.categoryId)
    : null;

  return (
    <div className="ma-app-shell">
      <Sidebar
        role="client"
        activeId="assessment-home"
        onSelect={handleSidebarSelect}
        user={user}
        collapsed={collapsed}
        onToggleCollapse={onToggleCollapse}
        mobileOpen={mobileOpen}
        onOpenMobile={onOpenMobile}
        onCloseMobile={onCloseMobile}
        onLogout={onLogout}
        logoText={branding?.logoText}
        logoStyle={branding?.logoStyle}
      />

      <main className={`ma-main ${collapsed ? 'is-sidebar-collapsed' : ''}`}>
        {/* Top Utility Header */}
        <header className="ma-page-header px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-0.5">
              <span className="ma-badge ma-badge-teal">assessment-start.html</span>
              <span style={{ fontSize: '12px', color: 'var(--ma-ink-muted)' }}>
                Executive Diagnostic Hub
              </span>
            </div>
            <h1
              style={{
                fontSize: 'var(--ma-text-xl)',
                fontWeight: 700,
                color: 'var(--ma-ink-primary)',
                letterSpacing: '-0.02em',
                margin: 0,
              }}
            >
              Business Health Diagnostic
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <ThemeSwitcher theme={theme} onChange={onThemeChange} />
            {hasCompletedReport && (
              <button
                type="button"
                onClick={() =>
                  onNavigate('report.html', 'Loading your latest report…')
                }
                className="ma-btn ma-btn-secondary ma-btn-sm"
              >
                <IconBarChart size={14} />
                <span>View My Report</span>
              </button>
            )}
          </div>
        </header>

        <div className="ma-content-pad ma-fade-in">
          <div className="max-w-5xl mx-auto flex flex-col gap-7">
            {/* Editorial Executive Welcome Banner */}
            <section
              className="relative rounded-xl overflow-hidden p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5"
              style={{ backgroundColor: 'var(--ma-navy-900)' }}
            >
              <img
                src={HERO_IMAGES.boardroom}
                alt="Executive advisory boardroom"
                className="absolute inset-0 w-full h-full object-cover"
                style={{ opacity: 0.24 }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(100deg, rgba(10, 23, 40, 0.94) 0%, rgba(15, 33, 56, 0.8) 100%)',
                }}
              />
              <div className="relative z-10 max-w-2xl">
                <div
                  style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: 'var(--ma-accent-bright)',
                    marginBottom: '6px',
                  }}
                >
                  Prepared for {user.name} · {user.title}
                </div>
                <h2
                  style={{
                    fontSize: 'clamp(1.35rem, 2.4vw, 1.85rem)',
                    fontWeight: 700,
                    color: '#ffffff',
                    lineHeight: 1.2,
                    margin: '0 0 8px',
                  }}
                >
                  Benchmark Your Company Across 8 Core Financial & Operating Pillars
                </h2>
                <p
                  style={{
                    fontSize: '14px',
                    color: 'rgba(226, 232, 240, 0.88)',
                    margin: 0,
                    lineHeight: 1.6,
                  }}
                >
                  Built by Fractional CFOs for growing operating businesses. Choose
                  the assessment depth that fits your schedule — progress auto-saves
                  after every question.
                </p>
              </div>
              <div
                className="relative z-10 hidden sm:flex flex-col gap-1.5 rounded-lg px-5 py-3.5 shrink-0"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.16)',
                  color: '#ffffff',
                }}
              >
                <span style={{ fontSize: '11px', color: '#cbd5e1', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  Diagnostic Standard
                </span>
                <span className="ma-tabular" style={{ fontSize: '20px', fontWeight: 700 }}>
                  8 Pillars · 1–10 Scale
                </span>
                <span style={{ fontSize: '11.5px', color: 'var(--ma-accent-bright)' }}>
                  Auto-saved locally
                </span>
              </div>
            </section>

            {/* Saved Progress Resume Banner */}
            {savedProgress && (
              <section
                className="ma-card flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                style={{
                  borderColor: 'var(--ma-accent)',
                  backgroundColor: 'var(--ma-accent-soft)',
                }}
                aria-label="Resume saved assessment"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="ma-badge ma-badge-teal">Saved Progress Found</span>
                    <span
                      className="ma-tabular"
                      style={{ fontSize: '12px', color: 'var(--ma-ink-secondary)', fontWeight: 600 }}
                    >
                      {savedCount} of 24 answered
                    </span>
                  </div>
                  <h3
                    style={{
                      fontSize: '16px',
                      fontWeight: 700,
                      color: 'var(--ma-ink-primary)',
                      margin: '0 0 2px',
                    }}
                  >
                    Resume where you left off — Question {savedProgress.currentIndex + 1} of 24
                  </h3>
                  <p
                    style={{
                      fontSize: '13px',
                      color: 'var(--ma-ink-secondary)',
                      margin: 0,
                    }}
                  >
                    Current category: <strong>{savedCat?.name}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleStartFresh}
                    className="ma-btn ma-btn-secondary ma-btn-sm"
                  >
                    <IconRotateCcw size={13} />
                    <span>Start Over</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(
                        'quick-assessment.html',
                        `Resuming at Question ${savedProgress.currentIndex + 1}…`
                      )
                    }
                    className="ma-btn ma-btn-primary"
                  >
                    <span>Resume Assessment</span>
                    <IconArrowRight size={15} />
                  </button>
                </div>
              </section>
            )}

            {/* Two Option Cards */}
            <section aria-label="Choose assessment type">
              <div className="flex items-center justify-between mb-3.5">
                <h2
                  style={{
                    fontSize: '16px',
                    fontWeight: 700,
                    color: 'var(--ma-ink-primary)',
                    margin: 0,
                  }}
                >
                  Select Your Diagnostic Format
                </h2>
                <span style={{ fontSize: '12.5px', color: 'var(--ma-ink-muted)' }}>
                  No credit card or data upload required
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Card 1: Quick Assessment */}
                <article
                  className="ma-option-card ma-option-card--featured"
                  onClick={() =>
                    onNavigate('quick-assessment.html', 'Launching Quick Assessment…')
                  }
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onNavigate('quick-assessment.html', 'Launching Quick Assessment…');
                    }
                  }}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <span className="ma-css-icon">
                        <IconClipboardCheck size={22} />
                      </span>
                      <span className="ma-badge ma-badge-teal">Recommended</span>
                    </div>

                    <h3
                      style={{
                        fontSize: '18px',
                        fontWeight: 700,
                        color: 'var(--ma-ink-primary)',
                        margin: '0 0 8px',
                      }}
                    >
                      Quick Business Health Assessment
                    </h3>
                    <p
                      style={{
                        fontSize: '13.5px',
                        color: 'var(--ma-ink-secondary)',
                        lineHeight: 1.55,
                        margin: '0 0 18px',
                      }}
                    >
                      Focused executive pulse covering 3 high-signal questions across
                      every core category. Produces an instant composite score, radar
                      chart, and dynamic 90-day improvement roadmap.
                    </p>
                  </div>

                  <div>
                    <div
                      className="flex flex-wrap items-center gap-4 pt-4 mb-4 border-t"
                      style={{
                        borderColor: 'var(--ma-border-light)',
                        fontSize: '12.5px',
                        color: 'var(--ma-ink-secondary)',
                      }}
                    >
                      <span className="inline-flex items-center gap-1.5 ma-tabular font-medium">
                        <IconClipboardCheck size={14} style={{ color: 'var(--ma-accent)' }} />
                        24 questions
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <IconClock size={14} style={{ color: 'var(--ma-accent)' }} />
                        ~10 minutes
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigate(
                          'quick-assessment.html',
                          'Launching Quick Assessment…'
                        );
                      }}
                      className="ma-btn ma-btn-primary ma-btn-block"
                    >
                      <span>{savedProgress ? 'Continue Quick Assessment' : 'Start Quick Assessment'}</span>
                      <IconArrowRight size={15} />
                    </button>
                  </div>
                </article>

                {/* Card 2: Comprehensive Diagnostic */}
                <article
                  className="ma-option-card"
                  onClick={() =>
                    onNavigate(
                      'comprehensive-assessment.html',
                      'Opening Comprehensive Overview…'
                    )
                  }
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onNavigate(
                        'comprehensive-assessment.html',
                        'Opening Comprehensive Overview…'
                      );
                    }
                  }}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <span className="ma-css-icon ma-css-icon--navy">
                        <IconLayers size={22} />
                      </span>
                      <span className="ma-badge ma-badge-navy">Full Audit</span>
                    </div>

                    <h3
                      style={{
                        fontSize: '18px',
                        fontWeight: 700,
                        color: 'var(--ma-ink-primary)',
                        margin: '0 0 8px',
                      }}
                    >
                      Comprehensive Business Health Diagnostic
                    </h3>
                    <p
                      style={{
                        fontSize: '13.5px',
                        color: 'var(--ma-ink-secondary)',
                        lineHeight: 1.55,
                        margin: '0 0 18px',
                      }}
                    >
                      In-depth institutional diagnostic ideal prior to debt refinancing,
                      equity raises, or succession planning. Evaluates granular internal
                      controls, unit economics, and lender readiness.
                    </p>
                  </div>

                  <div>
                    <div
                      className="flex flex-wrap items-center gap-4 pt-4 mb-4 border-t"
                      style={{
                        borderColor: 'var(--ma-border-light)',
                        fontSize: '12.5px',
                        color: 'var(--ma-ink-secondary)',
                      }}
                    >
                      <span className="inline-flex items-center gap-1.5 ma-tabular font-medium">
                        <IconClipboardCheck size={14} style={{ color: 'var(--ma-ink-muted)' }} />
                        88 questions
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <IconClock size={14} style={{ color: 'var(--ma-ink-muted)' }} />
                        ~35 minutes
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigate(
                          'comprehensive-assessment.html',
                          'Opening Comprehensive Overview…'
                        );
                      }}
                      className="ma-btn ma-btn-secondary ma-btn-block"
                    >
                      <span>Start Comprehensive</span>
                      <IconArrowRight size={15} />
                    </button>
                  </div>
                </article>
              </div>
            </section>

            {/* 8 Categories Icon Grid */}
            <section className="ma-card" aria-label="The 8 Diagnostic Categories">
              <div className="mb-5">
                <span className="ma-badge ma-badge-neutral mb-2">
                  Holistic Executive Framework
                </span>
                <h2
                  style={{
                    fontSize: '17px',
                    fontWeight: 700,
                    color: 'var(--ma-ink-primary)',
                    margin: '0 0 4px',
                  }}
                >
                  8 Core Business Health Categories
                </h2>
                <p
                  style={{
                    fontSize: '13.5px',
                    color: 'var(--ma-ink-secondary)',
                    margin: 0,
                  }}
                >
                  Each category is scored on a 1–10 scale and benchmarked against peer
                  companies between $5M and $100M in annual revenue.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {DIAGNOSTIC_CATEGORIES.map((cat) => (
                  <div
                    key={cat.id}
                    className="p-4 rounded-lg border transition-all"
                    style={{
                      backgroundColor: 'var(--ma-bg-canvas)',
                      borderColor: 'var(--ma-border-light)',
                    }}
                  >
                    <div className="flex items-center gap-2.5 mb-2">
                      <span
                        className="w-8 h-8 rounded-md flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: 'var(--ma-accent-soft)',
                          color: 'var(--ma-accent)',
                          border: '1px solid var(--ma-accent-border)',
                        }}
                      >
                        <CategoryIcon id={cat.id} size={16} />
                      </span>
                      <h3
                        style={{
                          fontSize: '13.5px',
                          fontWeight: 700,
                          color: 'var(--ma-ink-primary)',
                          margin: 0,
                        }}
                      >
                        {cat.name}
                      </h3>
                    </div>
                    <p
                      style={{
                        fontSize: '12px',
                        color: 'var(--ma-ink-secondary)',
                        lineHeight: 1.5,
                        margin: 0,
                      }}
                    >
                      {cat.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* What You'll Get — 3 Persuasive Benefits */}
            <section className="ma-card" aria-label="What you will receive">
              <h2
                style={{
                  fontSize: '17px',
                  fontWeight: 700,
                  color: 'var(--ma-ink-primary)',
                  margin: '0 0 16px',
                }}
              >
                What You’ll Get Upon Completion
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {[
                  {
                    title: 'Personalized Health Score & Radar Profile',
                    desc: 'Receive an executive 0–100 rating alongside peer industry benchmarks across all 8 business pillars so strengths and vulnerabilities stand out immediately.',
                  },
                  {
                    title: 'Tailored 90-Day Improvement Roadmap',
                    desc: 'Actionable Phase 1, 2, and 3 initiatives dynamically pulled from your lowest-scoring categories — ready to share with your leadership team or board.',
                  },
                  {
                    title: 'Complimentary Advisory Consultation',
                    desc: 'Review your results one-on-one with a Meridian Fractional CFO partner to validate cash flow priorities and quantify near-term margin impact.',
                  },
                ].map((item) => (
                  <div key={item.title} className="flex items-start gap-3">
                    <span
                      className="mt-0.5 shrink-0"
                      style={{ color: 'var(--ma-accent)' }}
                    >
                      <IconCheckCircle size={19} />
                    </span>
                    <div>
                      <h3
                        style={{
                          fontSize: '14.5px',
                          fontWeight: 700,
                          color: 'var(--ma-ink-primary)',
                          margin: '0 0 5px',
                        }}
                      >
                        {item.title}
                      </h3>
                      <p
                        style={{
                          fontSize: '13px',
                          color: 'var(--ma-ink-secondary)',
                          lineHeight: 1.55,
                          margin: 0,
                        }}
                      >
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
        <AppFooter companyName={branding?.companyName} />
      </main>
    </div>
  );
};
