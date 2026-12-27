import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { ThemeSwitcher } from './ThemeSwitcher';
import { AppFooter } from './AppFooter';
import { IconCheckCircle } from './Icons';
import { KpiDashboardView } from './KpiDashboardView';
import { TaskManagementView } from './TaskManagementView';
import { HistoricalComparisonView } from './HistoricalComparisonView';
import { ClientPortalView } from './ClientPortalView';
import { AIIntelligenceView } from './AIIntelligenceView';
import type { ThemeId } from '../lib/diagnosticData';
import type {
  AppRoute,
  BrandSettings,
  ClientNavId,
  UserSession,
} from '../lib/meridian';

export function routeForClientNav(id: ClientNavId): AppRoute {
  switch (id) {
    case 'assessment-home':
      return 'assessment-start.html';
    case 'my-results':
    case 'resources':
    case 'schedule-consultation':
      return 'report.html';
    case 'client-portal':
      return 'client-portal.html';
    case 'kpi-tracking':
      return 'kpi-tracking.html';
    case 'action-tasks':
      return 'action-plan.html';
    case 'history':
      return 'history.html';
    case 'ai-intelligence':
      return 'ai-intelligence.html';
  }
}

interface ClientWorkspaceShellProps {
  activeNav: ClientNavId;
  routeLabel: string;
  title: string;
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
  branding: BrandSettings;
}

export const ClientWorkspaceShell: React.FC<ClientWorkspaceShellProps> = ({
  activeNav,
  routeLabel,
  title,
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
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  return (
    <div className="ma-app-shell">
      <Sidebar
        role="client"
        activeId={activeNav}
        onSelect={(id) => {
          const target = routeForClientNav(id as ClientNavId);
          if (id === activeNav) return;
          onNavigate(target, `Opening ${titleForNav(id as ClientNavId)}…`);
        }}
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
        {toast && (
          <div className="ma-toast-floating" role="status">
            <IconCheckCircle size={16} style={{ color: 'var(--ma-accent-bright)', flexShrink: 0 }} />
            <span>{toast}</span>
          </div>
        )}

        <header className="ma-page-header px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="ma-badge ma-badge-teal" style={{ fontSize: '10.5px' }}>{routeLabel}</span>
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
              {title}
            </h1>
          </div>

          <ThemeSwitcher theme={theme} onChange={onThemeChange} />
        </header>

        <div className="ma-content-pad ma-fade-in">
          <div className="max-w-6xl mx-auto flex flex-col gap-5">

            {activeNav === 'client-portal' && (
              <ClientPortalView user={user} onNavigate={onNavigate} onToast={showToast} />
            )}

            {activeNav === 'kpi-tracking' && (
              <KpiDashboardView
                theme={theme}
                onToast={showToast}
                onOpenAI={() => onNavigate('ai-intelligence.html', 'Opening AI CFO Suite…')}
              />
            )}

            {activeNav === 'action-tasks' && (
              <TaskManagementView onToast={showToast} />
            )}

            {activeNav === 'history' && (
              <HistoricalComparisonView
                theme={theme}
                onNavigate={onNavigate}
                onToast={showToast}
              />
            )}

            {activeNav === 'ai-intelligence' && (
              <AIIntelligenceView
                theme={theme}
                onNavigate={onNavigate}
                onToast={showToast}
              />
            )}
          </div>
        </div>

        <AppFooter companyName={branding.companyName} />
      </main>
    </div>
  );
};

function titleForNav(id: ClientNavId): string {
  switch (id) {
    case 'assessment-home':
      return 'Assessment Home';
    case 'my-results':
      return 'My Results';
    case 'resources':
      return 'Resources';
    case 'schedule-consultation':
      return 'Schedule Consultation';
    case 'client-portal':
      return 'Client Portal';
    case 'kpi-tracking':
      return 'KPI Tracking';
    case 'action-tasks':
      return '90-Day Action Plan';
    case 'history':
      return 'History & Reassessment';
    case 'ai-intelligence':
      return 'AI CFO Suite';
  }
}
