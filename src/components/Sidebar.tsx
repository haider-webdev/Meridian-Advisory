import React from 'react';
import { Wordmark } from './Wordmark';
import {
  IconDashboard,
  IconUsers,
  IconClipboardCheck,
  IconBookOpen,
  IconSettings,
  IconHome,
  IconBarChart,
  IconFolder,
  IconCalendar,
  IconLogout,
  IconPanelToggle,
  IconClose,
  IconMenu,
  IconActivity,
  IconCheckSquare,
  IconBriefcase,
  IconSparkles,
  IconPlug,
  IconHistory,
} from './Icons';
import type { UserRole, UserSession } from '../lib/meridian';

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  hasActivity?: boolean;
  section?: 'core' | 'advanced';
  tag?: string;
}

export const ADMIN_NAV_ITEMS: SidebarNavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <IconDashboard />, section: 'core' },
  {
    id: 'leads',
    label: 'Leads',
    icon: <IconUsers />,
    hasActivity: true,
    section: 'core',
  },
  { id: 'assessments', label: 'Assessments', icon: <IconClipboardCheck />, section: 'core' },
  {
    id: 'recommendations',
    label: 'Recommendations Library',
    icon: <IconBookOpen />,
    section: 'core',
  },
  { id: 'kpi-tracking', label: 'KPI Tracking', icon: <IconActivity />, section: 'advanced' },
  { id: 'action-tasks', label: 'Task Management', icon: <IconCheckSquare />, section: 'advanced' },
  { id: 'coaching-logs', label: 'Coaching Records', icon: <IconBriefcase />, section: 'advanced' },
  {
    id: 'ai-intelligence',
    label: 'AI CFO Intelligence',
    icon: <IconSparkles />,
    section: 'advanced',
    tag: 'AI',
    hasActivity: true,
  },
  { id: 'integrations', label: 'CRM & Automations', icon: <IconPlug />, section: 'advanced' },
  { id: 'settings', label: 'Settings', icon: <IconSettings />, section: 'core' },
];

export const CLIENT_NAV_ITEMS: SidebarNavItem[] = [
  { id: 'assessment-home', label: 'Assessment Home', icon: <IconHome />, section: 'core' },
  {
    id: 'my-results',
    label: 'My Results',
    icon: <IconBarChart />,
    hasActivity: true,
    section: 'core',
  },
  { id: 'resources', label: 'Resources', icon: <IconFolder />, section: 'core' },
  {
    id: 'schedule-consultation',
    label: 'Schedule Consultation',
    icon: <IconCalendar />,
    section: 'core',
  },
  { id: 'client-portal', label: 'Client Portal', icon: <IconBriefcase />, section: 'advanced' },
  { id: 'kpi-tracking', label: 'KPI Tracking', icon: <IconActivity />, section: 'advanced' },
  { id: 'action-tasks', label: '90-Day Action Plan', icon: <IconCheckSquare />, section: 'advanced' },
  { id: 'history', label: 'History & Reassessment', icon: <IconHistory />, section: 'advanced' },
  {
    id: 'ai-intelligence',
    label: 'AI CFO Suite',
    icon: <IconSparkles />,
    section: 'advanced',
    tag: 'AI',
    hasActivity: true,
  },
];

interface SidebarProps {
  role: UserRole;
  activeId: string;
  onSelect: (id: string) => void;
  user: UserSession;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onOpenMobile: () => void;
  onCloseMobile: () => void;
  onLogout: () => void;
  logoText?: string;
  logoStyle?: 'classic' | 'tracked' | 'compact';
}

export const Sidebar: React.FC<SidebarProps> = ({
  role,
  activeId,
  onSelect,
  user,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onOpenMobile,
  onCloseMobile,
  onLogout,
  logoText,
  logoStyle,
}) => {
  const navItems = role === 'admin' ? ADMIN_NAV_ITEMS : CLIENT_NAV_ITEMS;
  const sectionLabel =
    role === 'admin' ? 'Advisory Console' : 'Client Diagnostic';

  const handleItemClick = (id: string) => {
    onSelect(id);
    if (mobileOpen) {
      onCloseMobile();
    }
  };

  return (
    <>
      {/* Slim Mobile Top Bar (< 1024px) */}
      <header className="ma-mobile-topbar" aria-label="Mobile Navigation Bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            type="button"
            onClick={onOpenMobile}
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            className="ma-sidebar-toggle"
            style={{ width: '34px', height: '34px' }}
          >
            <IconMenu size={18} />
          </button>
          <Wordmark inverse logoText={logoText} logoStyle={logoStyle} />
        </div>
        <span
          className="ma-badge"
          style={{
            backgroundColor: 'rgba(255,255,255,0.1)',
            color: '#e2e8f0',
            borderColor: 'rgba(255,255,255,0.16)',
            textTransform: 'uppercase',
            fontSize: '10px',
            letterSpacing: '0.08em',
          }}
        >
          {role === 'admin' ? 'Admin' : 'Client'}
        </span>
      </header>

      {/* Dark Overlay Behind Mobile Drawer */}
      <div
        className={`ma-drawer-overlay ${mobileOpen ? 'is-open' : ''}`}
        onClick={onCloseMobile}
        aria-hidden={!mobileOpen}
      />

      {/* Fixed Left Sidebar */}
      <aside
        className={`ma-sidebar ${collapsed ? 'is-collapsed' : ''} ${
          mobileOpen ? 'is-mobile-open' : ''
        }`}
        aria-label={`${role === 'admin' ? 'Admin' : 'Client'} sidebar navigation`}
      >
        {/* Top Logo Area (~72px) */}
        <div className="ma-sidebar-header">
          {collapsed && !mobileOpen ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Wordmark inverse collapsed logoText={logoText} logoStyle={logoStyle} />
            </button>
          ) : (
            <>
              <Wordmark inverse logoText={logoText} logoStyle={logoStyle} />
              {/* Desktop Collapse Toggle */}
              <button
                type="button"
                onClick={onToggleCollapse}
                title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="ma-sidebar-toggle hidden lg:inline-flex"
              >
                <IconPanelToggle size={15} />
              </button>
              {/* Mobile Close Button */}
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="ma-sidebar-toggle inline-flex lg:hidden"
              >
                <IconClose size={15} />
              </button>
            </>
          )}
        </div>

        {/* Dedicated Expand Toggle Strip When Collapsed on Desktop */}
        {collapsed && !mobileOpen && (
          <div
            className="hidden lg:flex"
            style={{
              justifyContent: 'center',
              padding: '10px 0 2px',
            }}
          >
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Expand navigation"
              aria-label="Expand navigation"
              className="ma-sidebar-toggle"
            >
              <IconPanelToggle size={14} />
            </button>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="ma-sidebar-nav">
          <div className="ma-nav-section-label">{sectionLabel}</div>
          {navItems
            .filter((item) => item.section !== 'advanced')
            .map((item) => {
              const isActive = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleItemClick(item.id)}
                  data-tooltip={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={item.label}
                  className={`ma-nav-item ${isActive ? 'is-active' : ''}`}
                >
                  {item.icon}
                  <span className="ma-nav-item-label">{item.label}</span>
                  {item.hasActivity && (
                    <span
                      className="ma-pulse-dot-wrap"
                      title="New activity"
                      aria-label="New activity indicator"
                    >
                      <span className="ma-pulse-ring" />
                      <span className="ma-pulse-dot" />
                    </span>
                  )}
                </button>
              );
            })}

          <div
            className="ma-nav-section-label"
            style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid var(--ma-border-dark-panel)' }}
          >
            {role === 'admin' ? 'Phase 2–3 & AI Suite' : 'Portal & AI Suite'}
          </div>
          {navItems
            .filter((item) => item.section === 'advanced')
            .map((item) => {
              const isActive = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleItemClick(item.id)}
                  data-tooltip={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={item.label}
                  className={`ma-nav-item ${isActive ? 'is-active' : ''}`}
                >
                  {item.icon}
                  <span className="ma-nav-item-label">{item.label}</span>
                  {item.tag && (!collapsed || mobileOpen) && (
                    <span
                      style={{
                        fontSize: '9.5px',
                        fontWeight: 700,
                        letterSpacing: '0.06em',
                        padding: '1px 6px',
                        borderRadius: '9999px',
                        backgroundColor: 'rgba(34, 166, 166, 0.22)',
                        color: 'var(--ma-accent-bright)',
                        border: '1px solid rgba(34, 166, 166, 0.35)',
                        flexShrink: 0,
                      }}
                    >
                      {item.tag}
                    </span>
                  )}
                  {item.hasActivity && (
                    <span
                      className="ma-pulse-dot-wrap"
                      title="Active intelligence"
                      aria-label="Active indicator"
                    >
                      <span className="ma-pulse-ring" />
                      <span className="ma-pulse-dot" />
                    </span>
                  )}
                </button>
              );
            })}
        </nav>

        {/* Bottom Pinned User Info Block & Logout */}
        <div className="ma-sidebar-footer">
          <div
            className="ma-user-block"
            title={collapsed && !mobileOpen ? `${user.name} — ${user.title}` : undefined}
          >
            <span className="ma-avatar" aria-hidden="true">
              {user.initials}
            </span>
            {(!collapsed || mobileOpen) && (
              <div className="ma-user-meta">
                <div className="ma-user-name">{user.name}</div>
                <div className="ma-user-role">{user.title}</div>
              </div>
            )}
          </div>
          <div className="ma-sidebar-divider" />
          <button
            type="button"
            onClick={() => {
              if (mobileOpen) onCloseMobile();
              onLogout();
            }}
            data-tooltip="Logout"
            aria-label="Logout"
            className="ma-nav-item"
            style={{ color: '#cbd5e1' }}
          >
            <IconLogout />
            <span className="ma-nav-item-label">Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};
