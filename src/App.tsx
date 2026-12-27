import { useEffect, useState } from 'react';
import { LoginPage } from './components/LoginPage';
import { LeadCapturePage } from './components/LeadCapturePage';
import { AdminDashboard } from './components/AdminDashboard';
import { AssessmentStartPage } from './components/AssessmentStartPage';
import { QuickAssessmentPage } from './components/QuickAssessmentPage';
import { ReportPage } from './components/ReportPage';
import { ComprehensivePlaceholder } from './components/ComprehensivePlaceholder';
import { ClientWorkspaceShell } from './components/ClientWorkspaceShell';
import { DesignSystemPreview } from './components/DesignSystemPreview';
import { PageTransition } from './components/PageTransition';
import { AIChatbot } from './components/AIChatbot';
import {
  applyTheme,
  loadTheme,
  saveTheme,
  type ThemeId,
} from './lib/diagnosticData';
import {
  DEMO_ACCOUNTS,
  STORAGE_KEYS,
  applyCustomAccentColor,
  loadBrandSettings,
  loadCurrentUser,
  loadLeads,
  loadSidebarCollapsed,
  saveCurrentUser,
  saveSidebarCollapsed,
  setViewingLeadReportId,
  type AppRoute,
  type BrandSettings,
  type UserSession,
} from './lib/meridian';

function resolveRouteFromHash(): AppRoute {
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  if (hash === 'lead-capture.html') return 'lead-capture.html';
  if (hash === 'admin-dashboard.html') return 'admin-dashboard.html';
  if (hash === 'assessment-start.html') return 'assessment-start.html';
  if (hash === 'quick-assessment.html') return 'quick-assessment.html';
  if (hash === 'report.html') return 'report.html';
  if (hash === 'comprehensive-assessment.html')
    return 'comprehensive-assessment.html';
  if (hash === 'client-portal.html') return 'client-portal.html';
  if (hash === 'kpi-tracking.html') return 'kpi-tracking.html';
  if (hash === 'action-plan.html') return 'action-plan.html';
  if (hash === 'history.html') return 'history.html';
  if (hash === 'ai-intelligence.html') return 'ai-intelligence.html';
  if (hash === 'sidebar-preview.html') return 'sidebar-preview.html';
  return 'index.html';
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => resolveRouteFromHash());
  const [user, setUser] = useState<UserSession | null>(() => loadCurrentUser());
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() =>
    loadSidebarCollapsed()
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [transitionLabel, setTransitionLabel] = useState('Loading workspace…');
  const [theme, setTheme] = useState<ThemeId>(() => loadTheme());
  const [branding, setBranding] = useState<BrandSettings>(() => loadBrandSettings());

  // Seed default 8 dummy leads on very first app boot
  useEffect(() => {
    loadLeads();
  }, []);

  // Apply selected architectural theme to documentElement
  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  // Apply custom accent color picker override from Settings -> Branding
  useEffect(() => {
    applyCustomAccentColor(branding.primaryColor);
  }, [branding.primaryColor]);

  // Keep hash routing synchronized on browser back/forward
  useEffect(() => {
    const onHashChange = () => {
      setRoute(resolveRouteFromHash());
      setMobileMenuOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Automatically close mobile drawer when resizing back to desktop (>= 1024px)
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024 && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [mobileMenuOpen]);

  const handleThemeChange = (nextTheme: ThemeId) => {
    setTheme(nextTheme);
    saveTheme(nextTheme);
    // Reset custom color picker override when switching architectural themes
    const nextBranding = { ...branding, primaryColor: '#0d9488' };
    setBranding(nextBranding);
    applyCustomAccentColor(null);
  };

  const navigateWithTransition = (
    targetRoute: AppRoute,
    label = 'Loading workspace…',
    durationMs = 340
  ) => {
    setTransitionLabel(label);
    setTransitioning(true);
    setMobileMenuOpen(false);

    try {
      localStorage.setItem(STORAGE_KEYS.LAST_REDIRECT, targetRoute);
    } catch {
      // Ignore storage access restrictions
    }

    window.setTimeout(() => {
      window.location.hash = `#/${targetRoute}`;
      setRoute(targetRoute);
      setTransitioning(false);
      window.scrollTo({ top: 0 });
    }, durationMs);
  };

  const handleToggleCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      saveSidebarCollapsed(next);
      return next;
    });
  };

  const handleLoginSuccess = (authenticatedUser: UserSession) => {
    setUser(authenticatedUser);
    saveCurrentUser(authenticatedUser);
    setViewingLeadReportId(null);
    navigateWithTransition(
      authenticatedUser.redirectTarget,
      `Redirecting to ${authenticatedUser.redirectTarget}…`,
      420
    );
  };

  const handleLogout = () => {
    setUser(null);
    saveCurrentUser(null);
    setViewingLeadReportId(null);
    navigateWithTransition('index.html', 'Signing out…', 300);
  };

  const handleOpenPreview = () => {
    navigateWithTransition(
      'sidebar-preview.html',
      'Opening Design System & Sidebar Lab…',
      300
    );
  };

  const activeAdminUser: UserSession =
    user?.role === 'admin' ? user : DEMO_ACCOUNTS.admin;
  const activeClientUser: UserSession =
    user?.role === 'client' ? user : DEMO_ACCOUNTS.client;

  return (
    <>
      <PageTransition visible={transitioning} label={transitionLabel} />

      {route === 'index.html' && (
        <LoginPage
          onLoginSuccess={handleLoginSuccess}
          onOpenPreview={handleOpenPreview}
          theme={theme}
          onThemeChange={handleThemeChange}
        />
      )}

      {route === 'lead-capture.html' && (
        <LeadCapturePage
          user={activeClientUser}
          collapsed={sidebarCollapsed}
          onToggleCollapse={handleToggleCollapse}
          mobileOpen={mobileMenuOpen}
          onOpenMobile={() => setMobileMenuOpen(true)}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onLogout={handleLogout}
          onNavigate={navigateWithTransition}
          theme={theme}
          onThemeChange={handleThemeChange}
          branding={branding}
        />
      )}

      {route === 'admin-dashboard.html' && (
        <AdminDashboard
          user={activeAdminUser}
          collapsed={sidebarCollapsed}
          onToggleCollapse={handleToggleCollapse}
          mobileOpen={mobileMenuOpen}
          onOpenMobile={() => setMobileMenuOpen(true)}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onLogout={handleLogout}
          onOpenPreview={handleOpenPreview}
          onNavigate={navigateWithTransition}
          theme={theme}
          onThemeChange={handleThemeChange}
          branding={branding}
          onBrandingChange={setBranding}
        />
      )}

      {route === 'assessment-start.html' && (
        <AssessmentStartPage
          user={activeClientUser}
          collapsed={sidebarCollapsed}
          onToggleCollapse={handleToggleCollapse}
          mobileOpen={mobileMenuOpen}
          onOpenMobile={() => setMobileMenuOpen(true)}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onLogout={handleLogout}
          onNavigate={navigateWithTransition}
          theme={theme}
          onThemeChange={handleThemeChange}
          branding={branding}
        />
      )}

      {route === 'quick-assessment.html' && (
        <QuickAssessmentPage
          user={activeClientUser}
          collapsed={sidebarCollapsed}
          onToggleCollapse={handleToggleCollapse}
          mobileOpen={mobileMenuOpen}
          onOpenMobile={() => setMobileMenuOpen(true)}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onLogout={handleLogout}
          onNavigate={navigateWithTransition}
          theme={theme}
          onThemeChange={handleThemeChange}
          branding={branding}
        />
      )}

      {route === 'comprehensive-assessment.html' && (
        <ComprehensivePlaceholder
          user={activeClientUser}
          collapsed={sidebarCollapsed}
          onToggleCollapse={handleToggleCollapse}
          mobileOpen={mobileMenuOpen}
          onOpenMobile={() => setMobileMenuOpen(true)}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onLogout={handleLogout}
          onNavigate={navigateWithTransition}
          theme={theme}
          onThemeChange={handleThemeChange}
        />
      )}

      {route === 'report.html' && (
        <ReportPage
          user={activeClientUser}
          collapsed={sidebarCollapsed}
          onToggleCollapse={handleToggleCollapse}
          mobileOpen={mobileMenuOpen}
          onOpenMobile={() => setMobileMenuOpen(true)}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onLogout={handleLogout}
          onNavigate={navigateWithTransition}
          theme={theme}
          onThemeChange={handleThemeChange}
          branding={branding}
        />
      )}

      {route === 'client-portal.html' && (
        <ClientWorkspaceShell
          activeNav="client-portal"
          routeLabel="client-portal.html"
          title="Secure Client Portal & Board Vault"
          user={activeClientUser}
          collapsed={sidebarCollapsed}
          onToggleCollapse={handleToggleCollapse}
          mobileOpen={mobileMenuOpen}
          onOpenMobile={() => setMobileMenuOpen(true)}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onLogout={handleLogout}
          onNavigate={navigateWithTransition}
          theme={theme}
          onThemeChange={handleThemeChange}
          branding={branding}
        />
      )}

      {route === 'kpi-tracking.html' && (
        <ClientWorkspaceShell
          activeNav="kpi-tracking"
          routeLabel="kpi-tracking.html"
          title="KPI Tracking Dashboard"
          user={activeClientUser}
          collapsed={sidebarCollapsed}
          onToggleCollapse={handleToggleCollapse}
          mobileOpen={mobileMenuOpen}
          onOpenMobile={() => setMobileMenuOpen(true)}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onLogout={handleLogout}
          onNavigate={navigateWithTransition}
          theme={theme}
          onThemeChange={handleThemeChange}
          branding={branding}
        />
      )}

      {route === 'action-plan.html' && (
        <ClientWorkspaceShell
          activeNav="action-tasks"
          routeLabel="action-plan.html"
          title="Customized 90-Day Action Plan"
          user={activeClientUser}
          collapsed={sidebarCollapsed}
          onToggleCollapse={handleToggleCollapse}
          mobileOpen={mobileMenuOpen}
          onOpenMobile={() => setMobileMenuOpen(true)}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onLogout={handleLogout}
          onNavigate={navigateWithTransition}
          theme={theme}
          onThemeChange={handleThemeChange}
          branding={branding}
        />
      )}

      {route === 'history.html' && (
        <ClientWorkspaceShell
          activeNav="history"
          routeLabel="history.html"
          title="Historical Comparisons & Reassessments"
          user={activeClientUser}
          collapsed={sidebarCollapsed}
          onToggleCollapse={handleToggleCollapse}
          mobileOpen={mobileMenuOpen}
          onOpenMobile={() => setMobileMenuOpen(true)}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onLogout={handleLogout}
          onNavigate={navigateWithTransition}
          theme={theme}
          onThemeChange={handleThemeChange}
          branding={branding}
        />
      )}

      {route === 'ai-intelligence.html' && (
        <ClientWorkspaceShell
          activeNav="ai-intelligence"
          routeLabel="ai-intelligence.html"
          title="AI CFO Intelligence Suite"
          user={activeClientUser}
          collapsed={sidebarCollapsed}
          onToggleCollapse={handleToggleCollapse}
          mobileOpen={mobileMenuOpen}
          onOpenMobile={() => setMobileMenuOpen(true)}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onLogout={handleLogout}
          onNavigate={navigateWithTransition}
          theme={theme}
          onThemeChange={handleThemeChange}
          branding={branding}
        />
      )}

      {route === 'sidebar-preview.html' && (
        <DesignSystemPreview
          collapsed={sidebarCollapsed}
          onToggleCollapse={handleToggleCollapse}
          mobileOpen={mobileMenuOpen}
          onOpenMobile={() => setMobileMenuOpen(true)}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onBackToLogin={() =>
            navigateWithTransition('index.html', 'Returning to Sign In…', 300)
          }
          onTriggerTransition={() => {
            setTransitionLabel('Simulating page navigation transition…');
            setTransitioning(true);
            window.setTimeout(() => setTransitioning(false), 600);
          }}
          theme={theme}
          onThemeChange={handleThemeChange}
        />
      )}

      {/* Persistent Device-Responsive AI CFO Advisory Assistant */}
      <AIChatbot currentRoute={route} onNavigate={navigateWithTransition} />
    </>
  );
}

export default App;
