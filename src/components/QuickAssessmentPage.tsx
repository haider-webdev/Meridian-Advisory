import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Sidebar } from './Sidebar';
import { CategoryIcon } from './CategoryIcon';
import { ThemeSwitcher } from './ThemeSwitcher';
import {
  IconCheck,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconRotateCcw,
} from './Icons';
import { AppFooter } from './AppFooter';
import { routeForClientNav } from './ClientWorkspaceShell';
import {
  QUICK_QUESTIONS,
  buildCompletedReport,
  clearQuickProgress,
  computeCategoryScores,
  getCategoryById,
  getEncouragementForIndex,
  loadQuickProgress,
  saveCompletedReport,
  saveQuickProgress,
  type ThemeId,
} from '../lib/diagnosticData';
import {
  getActiveLeadId,
  setViewingLeadReportId,
  updateLeadProgress,
  type AppRoute,
  type BrandSettings,
  type UserSession,
} from '../lib/meridian';

interface QuickAssessmentPageProps {
  user: UserSession;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onOpenMobile: () => void;
  onCloseMobile: () => void;
  onLogout: () => void;
  onNavigate: (route: AppRoute, label?: string, durationMs?: number) => void;
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
  branding?: BrandSettings;
}

export const QuickAssessmentPage: React.FC<QuickAssessmentPageProps> = ({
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
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showResumeBanner, setShowResumeBanner] = useState(false);
  const [savedVisible, setSavedVisible] = useState(false);
  const [scorecardOpen, setScorecardOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzingStep, setAnalyzingStep] = useState(0);
  const savedTimerRef = useRef<number | null>(null);

  // Hydrate saved progress on load
  useEffect(() => {
    const saved = loadQuickProgress();
    if (saved && Object.keys(saved.answers || {}).length > 0 && !saved.completed) {
      setAnswers(saved.answers);
      const validIdx = Math.min(
        Math.max(saved.currentIndex || 0, 0),
        QUICK_QUESTIONS.length - 1
      );
      setCurrentIndex(validIdx);
      setShowResumeBanner(true);
    }
    return () => {
      if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    };
  }, []);

  const currentQuestion = QUICK_QUESTIONS[currentIndex];
  const currentCategory = getCategoryById(currentQuestion.categoryId);
  const currentValue = answers[currentQuestion.id];
  const answeredCount = Object.keys(answers).length;
  const progressPct = Math.round(((currentIndex + 1) / QUICK_QUESTIONS.length) * 100);
  const isLastQuestion = currentIndex === QUICK_QUESTIONS.length - 1;

  const categoryScores = useMemo(
    () => computeCategoryScores(answers),
    [answers]
  );

  const runningAverageOutOf100 = useMemo(() => {
    const vals = Object.values(answers);
    if (vals.length === 0) return null;
    const avg = vals.reduce((s, v) => s + v, 0) / vals.length;
    return Math.round(avg * 10);
  }, [answers]);

  const flashSavedIndicator = () => {
    setSavedVisible(true);
    if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    savedTimerRef.current = window.setTimeout(() => {
      setSavedVisible(false);
    }, 1800);
  };

  const handleSelectRating = (value: number) => {
    const nextAnswers = { ...answers, [currentQuestion.id]: value };
    setAnswers(nextAnswers);
    setShowResumeBanner(false);
    saveQuickProgress({
      answers: nextAnswers,
      currentIndex,
      updatedAt: new Date().toISOString(),
      completed: false,
    });
    updateLeadProgress(getActiveLeadId(), Object.keys(nextAnswers).length);
    flashSavedIndicator();
  };

  const handleNext = () => {
    if (currentValue === undefined) return;

    if (isLastQuestion) {
      // Save completed flag & run 1.5s analyzing animation before routing to report.html
      const report = buildCompletedReport(answers);
      saveCompletedReport(report);
      setViewingLeadReportId(null);
      updateLeadProgress(getActiveLeadId(), 24, report);
      saveQuickProgress({
        answers,
        currentIndex,
        updatedAt: new Date().toISOString(),
        completed: true,
      });

      setAnalyzing(true);
      setAnalyzingStep(0);
      window.setTimeout(() => setAnalyzingStep(1), 550);
      window.setTimeout(() => setAnalyzingStep(2), 1100);
      window.setTimeout(() => {
        onNavigate('report.html', 'Preparing executive report…', 200);
      }, 1650);
      return;
    }

    const nextIdx = currentIndex + 1;
    setCurrentIndex(nextIdx);
    saveQuickProgress({
      answers,
      currentIndex: nextIdx,
      updatedAt: new Date().toISOString(),
      completed: false,
    });
  };

  const handleBack = () => {
    if (currentIndex === 0) return;
    const prevIdx = currentIndex - 1;
    setCurrentIndex(prevIdx);
    saveQuickProgress({
      answers,
      currentIndex: prevIdx,
      updatedAt: new Date().toISOString(),
      completed: false,
    });
  };

  const handleSaveAndExit = () => {
    saveQuickProgress({
      answers,
      currentIndex,
      updatedAt: new Date().toISOString(),
      completed: false,
    });
    onNavigate('assessment-start.html', 'Saving progress & returning…', 320);
  };

  const handleReset = () => {
    clearQuickProgress();
    setAnswers({});
    setCurrentIndex(0);
    setShowResumeBanner(false);
    flashSavedIndicator();
  };

  const encouragement = getEncouragementForIndex(currentIndex);

  const ANALYZING_LABELS = [
    'Aggregating scores across 8 diagnostic pillars…',
    'Benchmarking performance against peer averages…',
    'Building your tailored 90-day improvement roadmap…',
  ];

  return (
    <div className="ma-app-shell">
      {/* Analyzing Transition Overlay (1.65s) */}
      {analyzing && (
        <div
          className="ma-page-transition"
          role="status"
          aria-live="assertive"
          style={{ gap: '18px', padding: '24px', textAlign: 'center' }}
        >
          <div className="ma-transition-bar" />
          <div
            className="ma-spinner"
            style={{ width: '40px', height: '40px', borderWidth: '3px' }}
          />
          <div>
            <h2
              style={{
                fontSize: '20px',
                fontWeight: 700,
                color: 'var(--ma-ink-primary)',
                margin: '0 0 6px',
              }}
            >
              Analyzing your responses…
            </h2>
            <p
              style={{
                fontSize: '13.5px',
                color: 'var(--ma-ink-secondary)',
                margin: 0,
              }}
            >
              {ANALYZING_LABELS[analyzingStep]}
            </p>
          </div>
          <div
            className="w-full max-w-xs h-1.5 rounded-full overflow-hidden"
            style={{ backgroundColor: 'var(--ma-bg-subtle)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${(analyzingStep + 1) * 33.3}%`,
                backgroundColor: 'var(--ma-accent)',
              }}
            />
          </div>
        </div>
      )}

      <Sidebar
        role="client"
        activeId="assessment-home"
        onSelect={(id) => {
          if (id === 'assessment-home') {
            handleSaveAndExit();
          } else {
            onNavigate(routeForClientNav(id as any), 'Opening workspace…');
          }
        }}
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
        {/* Top Assessment Bar */}
        <header className="ma-page-header px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="ma-badge ma-badge-navy">quick-assessment.html</span>
            <span
              className={`ma-saved-pill ${savedVisible ? 'is-visible' : ''}`}
              aria-live="polite"
            >
              <IconCheck size={12} />
              <span>Saved</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ThemeSwitcher theme={theme} onChange={onThemeChange} />
            <button
              type="button"
              onClick={handleSaveAndExit}
              className="ma-btn ma-btn-secondary ma-btn-sm"
            >
              <span>Save &amp; Exit</span>
            </button>
          </div>
        </header>

        <div className="ma-content-pad ma-fade-in">
          <div className="max-w-6xl mx-auto flex flex-col gap-5">
            {/* Resume Banner */}
            {showResumeBanner && (
              <div
                className="ma-alert ma-alert-info flex-wrap items-center justify-between gap-3"
                role="status"
              >
                <span>
                  <strong>Resume where you left off:</strong> Restored your saved
                  progress at <strong>Question {currentIndex + 1} of 24</strong> (
                  {answeredCount} answered).
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="ma-btn ma-btn-secondary ma-btn-sm"
                  >
                    <IconRotateCcw size={12} />
                    <span>Restart</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowResumeBanner(false)}
                    className="ma-btn ma-btn-ghost ma-btn-sm"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {/* Progress Header */}
            <section className="ma-card" style={{ padding: '18px 22px' }}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className="ma-tabular"
                    style={{
                      fontSize: '14px',
                      fontWeight: 700,
                      color: 'var(--ma-ink-primary)',
                    }}
                  >
                    Question {currentIndex + 1} of {QUICK_QUESTIONS.length}
                  </span>
                  <span className="ma-badge ma-badge-teal inline-flex items-center gap-1.5">
                    <CategoryIcon id={currentCategory.id} size={13} />
                    <span>{currentCategory.name}</span>
                  </span>
                </div>
                <span
                  className="ma-tabular"
                  style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    color: 'var(--ma-accent)',
                  }}
                >
                  {progressPct}%
                </span>
              </div>

              <div className="ma-progress-track">
                <div
                  className="ma-progress-fill"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              <p
                style={{
                  fontSize: '12.5px',
                  color: 'var(--ma-ink-muted)',
                  margin: '10px 0 0',
                  fontStyle: 'italic',
                }}
              >
                {encouragement}
              </p>
            </section>

            {/* Two-column Workspace: Active Question + Collapsible Live Scorecard */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Main Question Card */}
              <section
                key={currentQuestion.id}
                className="lg:col-span-8 ma-card ma-fade-in flex flex-col gap-6"
                style={{ padding: '28px 24px' }}
              >
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <span
                      style={{
                        fontSize: '11.5px',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.08em',
                        color: 'var(--ma-accent)',
                      }}
                    >
                      {currentCategory.name} · Metric {(currentIndex % 3) + 1} of 3
                    </span>
                  </div>

                  <h2
                    style={{
                      fontSize: 'clamp(1.2rem, 2.2vw, 1.55rem)',
                      fontWeight: 700,
                      lineHeight: 1.32,
                      color: 'var(--ma-ink-primary)',
                      letterSpacing: '-0.015em',
                      margin: '0 0 10px',
                    }}
                  >
                    {currentQuestion.prompt}
                  </h2>
                  <p
                    style={{
                      fontSize: '13.5px',
                      color: 'var(--ma-ink-secondary)',
                      margin: 0,
                      lineHeight: 1.5,
                    }}
                  >
                    {currentQuestion.contextHint}
                  </p>
                </div>

                {/* Interactive 1–10 Rating Scale */}
                <div className="flex flex-col gap-3">
                  <div
                    className="flex items-center justify-between"
                    style={{ fontSize: '12px', color: 'var(--ma-ink-muted)', fontWeight: 500 }}
                  >
                    <span>1 · {currentQuestion.lowLabel}</span>
                    <span>10 · {currentQuestion.highLabel}</span>
                  </div>

                  <div
                    className="ma-rating-grid"
                    role="radiogroup"
                    aria-label="Rate from 1 to 10"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                      const selected = currentValue === num;
                      return (
                        <button
                          key={num}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          aria-label={`Score ${num} out of 10`}
                          onClick={() => handleSelectRating(num)}
                          className={`ma-rating-btn ${selected ? 'is-selected' : ''}`}
                        >
                          {num}
                        </button>
                      );
                    })}
                  </div>

                  <div
                    className="flex items-center justify-between pt-1"
                    style={{ fontSize: '12px', color: 'var(--ma-ink-muted)' }}
                  >
                    <span>
                      {currentValue !== undefined
                        ? `Selected rating: ${currentValue} / 10`
                        : 'Select a number from 1 to 10 to continue'}
                    </span>
                    <span className="ma-tabular">
                      {answeredCount} / {QUICK_QUESTIONS.length} answered
                    </span>
                  </div>
                </div>

                {/* Back / Next Navigation */}
                <div
                  className="flex items-center justify-between pt-5 border-t"
                  style={{ borderColor: 'var(--ma-border-light)' }}
                >
                  <button
                    type="button"
                    onClick={handleBack}
                    disabled={currentIndex === 0}
                    className="ma-btn ma-btn-secondary"
                  >
                    <IconChevronLeft size={16} />
                    <span>Back</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleNext}
                    disabled={currentValue === undefined}
                    className="ma-btn ma-btn-primary ma-btn-lg"
                    data-testid="assessment-next"
                  >
                    <span>
                      {isLastQuestion ? 'Complete & View Report' : 'Next'}
                    </span>
                    <IconChevronRight size={16} />
                  </button>
                </div>
              </section>

              {/* Collapsible Live Scorecard Sidebar */}
              <aside className="lg:col-span-4 ma-scorecard-panel">
                <button
                  type="button"
                  onClick={() => setScorecardOpen((prev) => !prev)}
                  aria-expanded={scorecardOpen}
                  className="w-full px-5 py-4 flex items-center justify-between gap-2 text-left cursor-pointer border-0"
                  style={{
                    backgroundColor: 'var(--ma-bg-surface)',
                    color: 'var(--ma-ink-primary)',
                    borderBottom: scorecardOpen
                      ? '1px solid var(--ma-border-light)'
                      : 'none',
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: '12px',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.07em',
                        color: 'var(--ma-ink-muted)',
                      }}
                    >
                      Live Scorecard
                    </div>
                    <div
                      className="ma-tabular mt-0.5"
                      style={{
                        fontSize: '15px',
                        fontWeight: 700,
                        color: 'var(--ma-ink-primary)',
                      }}
                    >
                      {runningAverageOutOf100 !== null
                        ? `Running Score: ${runningAverageOutOf100}/100`
                        : 'Awaiting first rating'}
                    </div>
                  </div>
                  <span
                    className="transition-transform duration-200"
                    style={{
                      transform: scorecardOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      color: 'var(--ma-ink-muted)',
                    }}
                  >
                    <IconChevronDown size={18} />
                  </span>
                </button>

                {scorecardOpen && (
                  <div className="p-5 flex flex-col gap-3.5 ma-fade-in">
                    {categoryScores.map((cat) => {
                      const active = cat.id === currentQuestion.categoryId;
                      const barColor =
                        cat.answeredCount === 0
                          ? 'transparent'
                          : cat.scoreOutOf100 >= 75
                          ? 'var(--ma-accent)'
                          : cat.scoreOutOf100 >= 50
                          ? '#b45309'
                          : '#b91c1c';
                      return (
                        <div
                          key={cat.id}
                          className="p-2.5 rounded-md transition-colors"
                          style={{
                            backgroundColor: active
                              ? 'var(--ma-accent-soft)'
                              : 'transparent',
                            border: active
                              ? '1px solid var(--ma-accent-border)'
                              : '1px solid transparent',
                          }}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span
                              className="inline-flex items-center gap-1.5"
                              style={{
                                fontSize: '12.5px',
                                fontWeight: active ? 700 : 500,
                                color: 'var(--ma-ink-primary)',
                              }}
                            >
                              <CategoryIcon id={cat.id} size={13} />
                              <span>{cat.shortName}</span>
                            </span>
                            <span
                              className="ma-tabular"
                              style={{
                                fontSize: '12px',
                                fontWeight: 700,
                                color:
                                  cat.answeredCount > 0
                                    ? 'var(--ma-ink-primary)'
                                    : 'var(--ma-ink-muted)',
                              }}
                            >
                              {cat.answeredCount > 0
                                ? `${cat.averageOutOf10.toFixed(1)}/10`
                                : '—'}
                            </span>
                          </div>
                          <div
                            className="w-full h-1.5 rounded-full overflow-hidden"
                            style={{ backgroundColor: 'var(--ma-bg-subtle)' }}
                          >
                            <div
                              className="ma-scorecard-row-fill"
                              style={{
                                width:
                                  cat.answeredCount > 0
                                    ? `${cat.scoreOutOf100}%`
                                    : '0%',
                                backgroundColor: barColor,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </aside>
            </div>
          </div>
        </div>
        <AppFooter companyName={branding?.companyName} />
      </main>
    </div>
  );
};
