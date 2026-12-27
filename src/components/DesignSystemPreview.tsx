import React, { useState } from 'react';
import { Sidebar, ADMIN_NAV_ITEMS, CLIENT_NAV_ITEMS } from './Sidebar';
import { ThemeSwitcher } from './ThemeSwitcher';
import type { ThemeId } from '../lib/diagnosticData';
import { DEMO_ACCOUNTS, type UserRole } from '../lib/meridian';

interface DesignSystemPreviewProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onOpenMobile: () => void;
  onCloseMobile: () => void;
  onBackToLogin: () => void;
  onTriggerTransition: () => void;
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
}

export const DesignSystemPreview: React.FC<DesignSystemPreviewProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onOpenMobile,
  onCloseMobile,
  onBackToLogin,
  onTriggerTransition,
  theme,
  onThemeChange,
}) => {
  const [previewRole, setPreviewRole] = useState<UserRole>('admin');
  const [activeNav, setActiveNav] = useState<string>('dashboard');

  const handleRoleSwitch = (nextRole: UserRole) => {
    setPreviewRole(nextRole);
    setActiveNav(
      nextRole === 'admin' ? ADMIN_NAV_ITEMS[0].id : CLIENT_NAV_ITEMS[0].id
    );
  };

  const user = DEMO_ACCOUNTS[previewRole];

  return (
    <div className="ma-app-shell">
      <Sidebar
        role={previewRole}
        activeId={activeNav}
        onSelect={setActiveNav}
        user={user}
        collapsed={collapsed}
        onToggleCollapse={onToggleCollapse}
        mobileOpen={mobileOpen}
        onOpenMobile={onOpenMobile}
        onCloseMobile={onCloseMobile}
        onLogout={onBackToLogin}
      />

      <main className={`ma-main ${collapsed ? 'is-sidebar-collapsed' : ''}`}>
        <header
          className="px-6 lg:px-8 py-4 border-b flex flex-wrap items-center justify-between gap-3"
          style={{
            backgroundColor: 'var(--ma-bg-surface)',
            borderColor: 'var(--ma-border-light)',
          }}
        >
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="ma-badge ma-badge-navy">sidebar-preview.html</span>
              <span className="ma-badge ma-badge-teal">Isolated Component Lab</span>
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
              Design System & Reusable Sidebar Preview
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ThemeSwitcher theme={theme} onChange={onThemeChange} />
            <button
              type="button"
              onClick={onTriggerTransition}
              className="ma-btn ma-btn-secondary ma-btn-sm"
            >
              Test Page Transition
            </button>
            <button
              type="button"
              onClick={onBackToLogin}
              className="ma-btn ma-btn-primary ma-btn-sm"
            >
              Return to Login Page
            </button>
          </div>
        </header>

        <div className="p-6 lg:p-8 flex flex-col gap-6 max-w-5xl ma-fade-in">
          {/* Interactive Sidebar Controls Card */}
          <section className="ma-card">
            <h2 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 6px' }}>
              Sidebar Component Controls
            </h2>
            <p
              style={{
                fontSize: '13.5px',
                color: 'var(--ma-ink-secondary)',
                margin: '0 0 16px',
              }}
            >
              Switch between the Admin and Client navigation definitions, collapse or
              expand width smoothly (240px ↔ 64px with hover tooltips), or narrow
              the viewport below 1024px to verify the slide-in drawer and overlay.
            </p>

            <div className="flex flex-wrap gap-2.5 items-center">
              <button
                type="button"
                onClick={() => handleRoleSwitch('admin')}
                className={`ma-btn ma-btn-sm ${
                  previewRole === 'admin' ? 'ma-btn-navy' : 'ma-btn-secondary'
                }`}
              >
                Admin Sidebar (5 items)
              </button>
              <button
                type="button"
                onClick={() => handleRoleSwitch('client')}
                className={`ma-btn ma-btn-sm ${
                  previewRole === 'client' ? 'ma-btn-navy' : 'ma-btn-secondary'
                }`}
              >
                Client Sidebar (4 items)
              </button>
              <button
                type="button"
                onClick={onToggleCollapse}
                className="ma-btn ma-btn-primary ma-btn-sm hidden lg:inline-flex"
              >
                {collapsed
                  ? 'Expand Sidebar (240px)'
                  : 'Collapse Sidebar (64px)'}
              </button>
              <button
                type="button"
                onClick={onOpenMobile}
                className="ma-btn ma-btn-primary ma-btn-sm inline-flex lg:hidden"
              >
                Open Mobile Drawer
              </button>
              <span className="ma-badge ma-badge-neutral ma-tabular">
                State: {collapsed ? 'collapsed (true)' : 'expanded (false)'} · localStorage synced
              </span>
            </div>
          </section>

          {/* Color Palette Tokens */}
          <section className="ma-card">
            <h2 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 14px' }}>
              Color Palette Tokens (styles.css)
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { name: 'Navy 900 (Primary)', hex: '#0F2138', varName: '--ma-navy-900', text: '#fff' },
                { name: 'Financial Teal (Accent)', hex: '#0D7A7A', varName: '--ma-accent', text: '#fff' },
                { name: 'Canvas Off-White', hex: '#F5F7FA', varName: '--ma-bg-canvas', text: '#0F1F33', border: true },
                { name: 'Surface Pure White', hex: '#FFFFFF', varName: '--ma-bg-surface', text: '#0F1F33', border: true },
              ].map((swatch) => (
                <div
                  key={swatch.hex}
                  className="rounded-lg p-4 flex flex-col justify-between min-h-[92px]"
                  style={{
                    backgroundColor: swatch.hex,
                    color: swatch.text,
                    border: swatch.border ? '1px solid var(--ma-border-light)' : 'none',
                  }}
                >
                  <div style={{ fontSize: '12.5px', fontWeight: 600 }}>{swatch.name}</div>
                  <div style={{ fontSize: '11px', opacity: 0.82 }} className="ma-tabular">
                    {swatch.hex} · {swatch.varName}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Reusable Buttons & Badges */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="ma-card flex flex-col gap-4">
              <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0 }}>
                Button Variants
              </h2>
              <div className="flex flex-wrap gap-2.5">
                <button type="button" className="ma-btn ma-btn-primary">Primary Teal</button>
                <button type="button" className="ma-btn ma-btn-navy">Primary Navy</button>
                <button type="button" className="ma-btn ma-btn-secondary">Secondary</button>
                <button type="button" className="ma-btn ma-btn-ghost">Ghost</button>
              </div>
              <div className="flex flex-wrap gap-2.5 items-center pt-1">
                <button type="button" className="ma-btn ma-btn-primary ma-btn-sm">Small</button>
                <button type="button" className="ma-btn ma-btn-primary">Default</button>
                <button type="button" className="ma-btn ma-btn-primary ma-btn-lg">Large</button>
              </div>
            </section>

            <section className="ma-card flex flex-col gap-4">
              <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0 }}>
                Badges / Pills & Shimmer Skeleton
              </h2>
              <div className="flex flex-wrap gap-2">
                <span className="ma-badge ma-badge-teal">Healthy · 82</span>
                <span className="ma-badge ma-badge-navy">In Review</span>
                <span className="ma-badge ma-badge-amber">Watch · 61</span>
                <span className="ma-badge ma-badge-red">Priority · 48</span>
                <span className="ma-badge ma-badge-neutral">Neutral</span>
              </div>
              <div className="flex flex-col gap-2 pt-1">
                <div className="ma-skeleton" style={{ height: '14px', width: '75%' }} />
                <div className="ma-skeleton" style={{ height: '14px', width: '52%' }} />
              </div>
            </section>
          </div>

          {/* Inputs Showcase */}
          <section className="ma-card">
            <h2 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 14px' }}>
              Form Input Styles
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="ma-field">
                <label className="ma-label" htmlFor="ds-input-normal">Standard Input</label>
                <input
                  id="ds-input-normal"
                  className="ma-input"
                  placeholder="executive@company.com"
                />
              </div>
              <div className="ma-field">
                <label className="ma-label" htmlFor="ds-input-error">Validation Error Input</label>
                <input
                  id="ds-input-error"
                  className="ma-input ma-input-error"
                  defaultValue="invalid-email"
                />
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
