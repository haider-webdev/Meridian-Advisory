import React from 'react';
import { Sidebar } from './Sidebar';
import { ThemeSwitcher } from './ThemeSwitcher';
import { AppFooter } from './AppFooter';
import { routeForClientNav } from './ClientWorkspaceShell';
import {
  IconArrowRight,
  IconChevronLeft,
  IconClock,
  IconLayers,
} from './Icons';
import type { ThemeId } from '../lib/diagnosticData';
import type { AppRoute, UserSession } from '../lib/meridian';

interface ComprehensivePlaceholderProps {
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
}

export const ComprehensivePlaceholder: React.FC<ComprehensivePlaceholderProps> = ({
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
}) => {
  return (
    <div className="ma-app-shell">
      <Sidebar
        role="client"
        activeId="assessment-home"
        onSelect={(id) => {
          onNavigate(routeForClientNav(id as any), 'Opening workspace…');
        }}
        user={user}
        collapsed={collapsed}
        onToggleCollapse={onToggleCollapse}
        mobileOpen={mobileOpen}
        onOpenMobile={onOpenMobile}
        onCloseMobile={onCloseMobile}
        onLogout={onLogout}
      />

      <main className={`ma-main ${collapsed ? 'is-sidebar-collapsed' : ''}`}>
        <header
          className="px-5 sm:px-6 lg:px-8 py-4 border-b flex flex-wrap items-center justify-between gap-3"
          style={{
            backgroundColor: 'var(--ma-bg-surface)',
            borderColor: 'var(--ma-border-light)',
          }}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                onNavigate('assessment-start.html', 'Returning to Assessment Home…')
              }
              className="ma-btn ma-btn-ghost ma-btn-sm"
            >
              <IconChevronLeft size={15} />
              <span>Back</span>
            </button>
            <h1
              style={{
                fontSize: 'var(--ma-text-lg)',
                fontWeight: 700,
                color: 'var(--ma-ink-primary)',
                margin: 0,
              }}
            >
              Comprehensive Diagnostic (88 Questions)
            </h1>
          </div>
          <ThemeSwitcher theme={theme} onChange={onThemeChange} />
        </header>

        <div className="p-6 lg:p-10 max-w-3xl mx-auto ma-fade-in">
          <div className="ma-card flex flex-col gap-5">
            <div className="flex items-center gap-3">
              <span className="ma-css-icon ma-css-icon--navy">
                <IconLayers size={22} />
              </span>
              <div>
                <span className="ma-badge ma-badge-navy mb-1">
                  Phase 2 Prototype Module
                </span>
                <h2
                  style={{
                    fontSize: '20px',
                    fontWeight: 700,
                    color: 'var(--ma-ink-primary)',
                    margin: 0,
                  }}
                >
                  88-Question Full Diagnostic Audit
                </h2>
              </div>
            </div>

            <p
              style={{
                fontSize: '14px',
                color: 'var(--ma-ink-secondary)',
                lineHeight: 1.6,
                margin: 0,
              }}
            >
              This extended institutional audit (covering detailed working-capital
              ratios, ERP control matrices, lender covenant tests, and customer
              concentration stress testing) is scheduled for the next prototype build.
            </p>

            <div
              className="ma-card-subtle flex flex-wrap items-center justify-between gap-3"
              style={{ fontSize: '13px', color: 'var(--ma-ink-secondary)' }}
            >
              <span className="inline-flex items-center gap-2 font-medium">
                <IconClock size={15} style={{ color: 'var(--ma-accent)' }} />
                Estimated completion when live: ~35 minutes
              </span>
              <span className="ma-badge ma-badge-amber">Coming Next</span>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() =>
                  onNavigate('quick-assessment.html', 'Launching Quick Assessment…')
                }
                className="ma-btn ma-btn-primary"
              >
                <span>Take the 24-Question Quick Assessment</span>
                <IconArrowRight size={15} />
              </button>
              <button
                type="button"
                onClick={() =>
                  onNavigate(
                    'assessment-start.html',
                    'Returning to Assessment Home…'
                  )
                }
                className="ma-btn ma-btn-secondary"
              >
                Return to Assessment Start
              </button>
            </div>
          </div>
        </div>
        <AppFooter />
      </main>
    </div>
  );
};
