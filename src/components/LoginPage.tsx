import React, { useEffect, useState } from 'react';
import { Wordmark } from './Wordmark';
import {
  IconShield,
  IconCheckCircle,
  IconAlertCircle,
  IconEye,
  IconEyeOff,
  IconArrowRight,
  IconLayers,
} from './Icons';
import { ThemeSwitcher } from './ThemeSwitcher';
import type { ThemeId } from '../lib/diagnosticData';
import {
  DEMO_ACCOUNTS,
  HERO_IMAGES,
  authenticateUser,
  loadRememberedEmail,
  saveRememberedEmail,
  type UserSession,
} from '../lib/meridian';

interface LoginPageProps {
  onLoginSuccess: (user: UserSession) => void;
  onOpenPreview: () => void;
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onLoginSuccess,
  onOpenPreview,
  theme,
  onThemeChange,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filledHint, setFilledHint] = useState<string | null>(null);

  useEffect(() => {
    const saved = loadRememberedEmail();
    if (saved) {
      setEmail(saved);
      setRememberMe(true);
    }
  }, []);

  const handleAutofill = (role: 'admin' | 'client') => {
    const account = DEMO_ACCOUNTS[role];
    setEmail(account.email);
    setPassword(account.password);
    setError(null);
    setFilledHint(
      role === 'admin'
        ? `Filled Admin credentials (${account.redirectTarget})`
        : `Filled Client credentials (${account.redirectTarget})`
    );
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const result = authenticateUser(email, password);
    if (!result.ok) {
      setError(result.error);
      setFilledHint(null);
      return;
    }

    if (rememberMe) {
      saveRememberedEmail(email.trim());
    } else {
      saveRememberedEmail(null);
    }

    onLoginSuccess(result.user);
  };

  return (
    <div
      className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12"
      style={{ backgroundColor: 'var(--ma-bg-surface)' }}
    >
      {/* Left Column — Login Form */}
      <main
        className="lg:col-span-6 xl:col-span-5 flex flex-col justify-between px-6 py-8 sm:px-10 md:px-14 lg:px-12 xl:px-16 ma-fade-in"
        style={{ backgroundColor: 'var(--ma-bg-surface)' }}
      >
        {/* Top Wordmark Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <Wordmark />
          <ThemeSwitcher theme={theme} onChange={onThemeChange} />
        </div>

        {/* Center Form Container */}
        <div className="w-full max-w-[420px] mx-auto my-10 lg:my-6">
          <div className="mb-7">
            <h1
              style={{
                fontSize: 'var(--ma-text-2xl)',
                fontWeight: 700,
                color: 'var(--ma-ink-primary)',
                letterSpacing: '-0.02em',
                lineHeight: 1.2,
                margin: '0 0 8px 0',
              }}
            >
              Business Health Diagnostic
            </h1>
            <p
              style={{
                fontSize: 'var(--ma-text-sm)',
                color: 'var(--ma-ink-secondary)',
                margin: 0,
              }}
            >
              Sign in with your advisory or executive credentials to continue.
            </p>
          </div>

          {/* Inline Error Banner (No Reload) */}
          {error && (
            <div
              className="ma-alert ma-alert-error mb-5"
              role="alert"
              data-testid="login-error"
            >
              <IconAlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          {/* Autofill Confirmation Hint */}
          {filledHint && !error && (
            <div className="ma-alert ma-alert-info mb-5" role="status">
              <IconCheckCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{filledHint}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <div className="ma-field">
              <label htmlFor="login-email" className="ma-label">
                Work Email Address
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                className={`ma-input ${error ? 'ma-input-error' : ''}`}
                required
              />
            </div>

            <div className="ma-field">
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="ma-label">
                  Password
                </label>
                <span
                  style={{
                    fontSize: '12px',
                    color: 'var(--ma-ink-muted)',
                  }}
                >
                  Case sensitive
                </span>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  className={`ma-input ${error ? 'ma-input-error' : ''}`}
                  style={{ paddingRight: '42px' }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--ma-ink-muted)',
                    cursor: 'pointer',
                    padding: '4px',
                    display: 'inline-flex',
                  }}
                >
                  {showPassword ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5 pb-1">
              <label className="ma-checkbox-label">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="ma-checkbox"
                />
                <span>Remember me</span>
              </label>
              <span
                style={{
                  fontSize: '12px',
                  color: 'var(--ma-ink-muted)',
                }}
              >
                Prototype local storage session
              </span>
            </div>

            <button
              type="submit"
              className="ma-btn ma-btn-primary ma-btn-lg ma-btn-block"
              data-testid="signin-submit"
            >
              <span>Sign In</span>
              <IconArrowRight size={16} />
            </button>
          </form>

          {/* Visible Demo Credentials Box */}
          <section
            className="ma-card-subtle mt-7"
            aria-label="Demo Credentials"
            style={{ backgroundColor: 'var(--ma-bg-canvas)' }}
          >
            <div className="flex items-center justify-between mb-3">
              <h2
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: 'var(--ma-navy-900)',
                  margin: 0,
                }}
              >
                Demo Credentials
              </h2>
              <span className="ma-badge ma-badge-neutral">One-Click Fill</span>
            </div>

            <div className="flex flex-col gap-2.5">
              {/* Admin Row */}
              <div
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-md"
                style={{
                  backgroundColor: 'var(--ma-bg-surface)',
                  border: '1px solid var(--ma-border-light)',
                }}
              >
                <div className="min-w-0">
                  <div
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      color: 'var(--ma-navy-900)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                    }}
                  >
                    Admin · Advisory Console
                  </div>
                  <div
                    className="ma-tabular truncate"
                    style={{
                      fontSize: '12px',
                      color: 'var(--ma-ink-secondary)',
                      marginTop: '2px',
                    }}
                  >
                    {DEMO_ACCOUNTS.admin.email} / {DEMO_ACCOUNTS.admin.password}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleAutofill('admin')}
                  className="ma-btn ma-btn-secondary ma-btn-sm"
                  data-testid="autofill-admin"
                >
                  Autofill Admin
                </button>
              </div>

              {/* Client Row */}
              <div
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-md"
                style={{
                  backgroundColor: 'var(--ma-bg-surface)',
                  border: '1px solid var(--ma-border-light)',
                }}
              >
                <div className="min-w-0">
                  <div
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      color: 'var(--ma-accent)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                    }}
                  >
                    Client · Diagnostic Portal
                  </div>
                  <div
                    className="ma-tabular truncate"
                    style={{
                      fontSize: '12px',
                      color: 'var(--ma-ink-secondary)',
                      marginTop: '2px',
                    }}
                  >
                    {DEMO_ACCOUNTS.client.email} / {DEMO_ACCOUNTS.client.password}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleAutofill('client')}
                  className="ma-btn ma-btn-secondary ma-btn-sm"
                  data-testid="autofill-client"
                >
                  Autofill Client
                </button>
              </div>
            </div>
          </section>

          {/* Direct Link to Standalone Sidebar & Design System Preview */}
          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={onOpenPreview}
              className="ma-btn ma-btn-ghost ma-btn-sm"
              style={{ color: 'var(--ma-navy-800)' }}
            >
              <IconLayers size={14} />
              <span>Preview Sidebar Component & Design System</span>
            </button>
          </div>
        </div>

        {/* Minimal Institutional Footer */}
        <footer
          className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-4 border-t"
          style={{
            borderColor: 'var(--ma-border-light)',
            fontSize: '12px',
            color: 'var(--ma-ink-muted)',
          }}
        >
          <span>Meridian Advisory Group LLC</span>
          <span>Fractional CFO Diagnostic Prototype</span>
        </footer>
      </main>

      {/* Right Column — Executive Finance Hero Image & Trust Badges */}
      <aside
        className="lg:col-span-6 xl:col-span-7 relative min-h-[380px] lg:min-h-screen flex flex-col justify-between overflow-hidden"
        style={{ backgroundColor: 'var(--ma-navy-900)' }}
      >
        {/* Pexels High-Res Corporate Architecture Background */}
        <img
          src={HERO_IMAGES.loginSkyscraper}
          alt="Modern corporate glass financial district architecture"
          className="absolute inset-0 w-full h-full object-cover object-center"
          style={{ opacity: 0.42 }}
        />

        {/* Deep Navy Institutional Gradient Overlay */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(160deg, rgba(10, 23, 40, 0.88) 0%, rgba(15, 33, 56, 0.78) 48%, rgba(13, 74, 86, 0.76) 100%)',
          }}
        />

        {/* Subtle Architectural Grid Hairlines */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />

        {/* Hero Top Eyebrow */}
        <div className="relative z-10 p-8 sm:p-10 lg:p-14 flex items-center justify-between">
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '5px 12px',
              borderRadius: '9999px',
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.18)',
              color: '#e2e8f0',
              fontSize: '11.5px',
              fontWeight: 500,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            <span
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '9999px',
                backgroundColor: 'var(--ma-accent-bright)',
              }}
            />
            Fractional CFO Advisory
          </div>
          <span
            style={{
              fontSize: '12px',
              color: 'rgba(226, 232, 240, 0.7)',
              letterSpacing: '0.04em',
            }}
          >
            FY 2026 Edition
          </span>
        </div>

        {/* Hero Center Message & Trust Badges */}
        <div className="relative z-10 px-8 sm:px-10 lg:px-14 my-auto max-w-[580px]">
          <h2
            style={{
              fontSize: 'clamp(1.85rem, 3vw, 2.75rem)',
              fontWeight: 700,
              color: '#ffffff',
              lineHeight: 1.14,
              letterSpacing: '-0.025em',
              margin: '0 0 18px 0',
            }}
          >
            Know Your Business Health Score in Minutes
          </h2>
          <p
            style={{
              fontSize: '15.5px',
              lineHeight: 1.65,
              color: 'rgba(226, 232, 240, 0.88)',
              margin: '0 0 28px 0',
            }}
          >
            Benchmark cash flow predictability, margin discipline, close velocity,
            and lender readiness against institutional standards built for
            operating companies between $5M and $100M in revenue.
          </p>

          {/* Small Trust Badges */}
          <div className="flex flex-wrap gap-3">
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 14px',
                borderRadius: 'var(--ma-radius-md)',
                backgroundColor: 'rgba(10, 23, 40, 0.55)',
                border: '1px solid rgba(255, 255, 255, 0.16)',
                backdropFilter: 'blur(6px)',
                color: '#f1f5f9',
                fontSize: '13px',
                fontWeight: 500,
              }}
            >
              <IconShield size={16} style={{ color: 'var(--ma-accent-bright)' }} />
              <span>Bank-level encryption</span>
            </div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 14px',
                borderRadius: 'var(--ma-radius-md)',
                backgroundColor: 'rgba(10, 23, 40, 0.55)',
                border: '1px solid rgba(255, 255, 255, 0.16)',
                backdropFilter: 'blur(6px)',
                color: '#f1f5f9',
                fontSize: '13px',
                fontWeight: 500,
              }}
            >
              <IconCheckCircle
                size={16}
                style={{ color: 'var(--ma-accent-bright)' }}
              />
              <span>Trusted by 200+ businesses</span>
            </div>
          </div>
        </div>

        {/* Hero Bottom Institutional Metrics Strip */}
        <div
          className="relative z-10 px-8 sm:px-10 lg:px-14 py-6 mt-8 border-t grid grid-cols-3 gap-4"
          style={{
            borderColor: 'rgba(255, 255, 255, 0.14)',
            backgroundColor: 'rgba(10, 23, 40, 0.35)',
          }}
        >
          <div>
            <div
              className="ma-tabular"
              style={{
                fontSize: '20px',
                fontWeight: 700,
                color: '#ffffff',
                letterSpacing: '-0.01em',
              }}
            >
              13-Week
            </div>
            <div
              style={{
                fontSize: '11.5px',
                color: 'rgba(203, 213, 225, 0.85)',
                marginTop: '2px',
              }}
            >
              Cash Flow Standard
            </div>
          </div>
          <div>
            <div
              className="ma-tabular"
              style={{
                fontSize: '20px',
                fontWeight: 700,
                color: '#ffffff',
                letterSpacing: '-0.01em',
              }}
            >
              4 Pillars
            </div>
            <div
              style={{
                fontSize: '11.5px',
                color: 'rgba(203, 213, 225, 0.85)',
                marginTop: '2px',
              }}
            >
              Executive Scoring
            </div>
          </div>
          <div>
            <div
              className="ma-tabular"
              style={{
                fontSize: '20px',
                fontWeight: 700,
                color: '#ffffff',
                letterSpacing: '-0.01em',
              }}
            >
              &lt; 6 Min
            </div>
            <div
              style={{
                fontSize: '11.5px',
                color: 'rgba(203, 213, 225, 0.85)',
                marginTop: '2px',
              }}
            >
              Diagnostic Completion
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};
