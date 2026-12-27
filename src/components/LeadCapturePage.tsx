import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { ThemeSwitcher } from './ThemeSwitcher';
import { AppFooter } from './AppFooter';
import { routeForClientNav } from './ClientWorkspaceShell';
import {
  IconAlertCircle,
  IconArrowRight,
  IconCheckCircle,
  IconShield,
} from './Icons';
import type { ThemeId } from '../lib/diagnosticData';
import {
  EMPLOYEE_RANGES,
  HERO_IMAGES,
  INDUSTRIES,
  LEAD_SOURCES,
  REVENUE_RANGES,
  loadLeads,
  saveLeads,
  setActiveLeadId,
  type AppRoute,
  type BrandSettings,
  type ClientNavId,
  type LeadRecord,
  type LeadSource,
  type UserSession,
} from '../lib/meridian';

interface LeadCapturePageProps {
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

interface FormState {
  name: string;
  email: string;
  phone: string;
  company: string;
  industry: string;
  revenueRange: string;
  employees: string;
  source: LeadSource | '';
}

type FieldErrors = Partial<Record<keyof FormState, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const LeadCapturePage: React.FC<LeadCapturePageProps> = ({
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
  const [form, setForm] = useState<FormState>({
    name: user.name || '',
    email: user.email || '',
    phone: '',
    company: '',
    industry: '',
    revenueRange: '',
    employees: '',
    source: '',
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formErrorBanner, setFormErrorBanner] = useState<string | null>(null);

  const updateField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (formErrorBanner) setFormErrorBanner(null);
  };

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (!form.name.trim()) next.name = 'Full name is required.';
    if (!form.email.trim()) {
      next.email = 'Work email address is required.';
    } else if (!EMAIL_RE.test(form.email.trim())) {
      next.email = 'Please enter a valid email address (e.g. name@company.com).';
    }
    if (!form.phone.trim()) next.phone = 'Phone number is required.';
    if (!form.company.trim()) next.company = 'Company name is required.';
    if (!form.industry) next.industry = 'Please select an industry.';
    if (!form.revenueRange) next.revenueRange = 'Please select annual revenue range.';
    if (!form.employees) next.employees = 'Please select company size.';
    if (!form.source) next.source = 'Please tell us how you heard about us.';
    return next;
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validation = validate();
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      setFormErrorBanner(
        'Please complete all required fields and verify your email format before continuing.'
      );
      return;
    }

    const newLead: LeadRecord = {
      id: `LD-${Math.floor(4100 + Math.random() * 899)}`,
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
      company: form.company.trim(),
      industry: form.industry,
      revenueRange: form.revenueRange,
      employees: form.employees,
      source: form.source as LeadSource,
      status: 'New',
      date: new Date().toISOString().slice(0, 10),
      questionsAnswered: 0,
      score: null,
      notes: 'Captured via client diagnostic onboarding form.',
      isNew: true,
    };

    const existing = loadLeads();
    saveLeads([newLead, ...existing]);
    setActiveLeadId(newLead.id);

    onNavigate('assessment-start.html', 'Profile saved — opening Assessment Hub…');
  };

  const handleSidebarSelect = (id: string) => {
    const navId = id as ClientNavId;
    onNavigate(routeForClientNav(navId), 'Opening workspace…');
  };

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
        logoText={branding.logoText}
        logoStyle={branding.logoStyle}
      />

      <main className={`ma-main ${collapsed ? 'is-sidebar-collapsed' : ''}`}>
        <header className="ma-page-header px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-0.5">
              <span className="ma-badge ma-badge-teal">lead-capture.html</span>
              <span style={{ fontSize: '12px', color: 'var(--ma-ink-muted)' }}>
                Step 1 of 3 · Company Profile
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
              Executive &amp; Company Details
            </h1>
          </div>

          <ThemeSwitcher theme={theme} onChange={onThemeChange} />
        </header>

        <div className="ma-content-pad ma-fade-in">
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Lead Capture Form Card */}
            <section className="lg:col-span-8 ma-card" style={{ padding: '28px' }}>
              <div className="mb-6">
                <h2
                  style={{
                    fontSize: '18px',
                    fontWeight: 700,
                    color: 'var(--ma-ink-primary)',
                    margin: '0 0 6px',
                  }}
                >
                  Tell Us About Your Business Before Starting
                </h2>
                <p
                  style={{
                    fontSize: '13.5px',
                    color: 'var(--ma-ink-secondary)',
                    margin: 0,
                    lineHeight: 1.55,
                  }}
                >
                  We use your industry and revenue tier to calibrate peer benchmarks
                  and personalize your Business Health Diagnostic report.
                </p>
              </div>

              {formErrorBanner && (
                <div
                  className="ma-alert ma-alert-error mb-5"
                  role="alert"
                  data-testid="lead-form-error"
                >
                  <IconAlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{formErrorBanner}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Full Name */}
                  <div className="ma-field">
                    <label htmlFor="lead-name" className="ma-label">
                      Full Name <span style={{ color: '#b91c1c' }}>*</span>
                    </label>
                    <input
                      id="lead-name"
                      type="text"
                      value={form.name}
                      onChange={(e) => updateField('name', e.target.value)}
                      placeholder="Jordan Matthews"
                      className={`ma-input ${errors.name ? 'ma-input-error' : ''}`}
                      required
                    />
                    {errors.name && (
                      <span style={{ fontSize: '11.5px', color: '#b91c1c' }}>
                        {errors.name}
                      </span>
                    )}
                  </div>

                  {/* Email */}
                  <div className="ma-field">
                    <label htmlFor="lead-email" className="ma-label">
                      Work Email <span style={{ color: '#b91c1c' }}>*</span>
                    </label>
                    <input
                      id="lead-email"
                      type="email"
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      placeholder="jordan@company.com"
                      className={`ma-input ${errors.email ? 'ma-input-error' : ''}`}
                      required
                    />
                    {errors.email && (
                      <span style={{ fontSize: '11.5px', color: '#b91c1c' }}>
                        {errors.email}
                      </span>
                    )}
                  </div>

                  {/* Phone */}
                  <div className="ma-field">
                    <label htmlFor="lead-phone" className="ma-label">
                      Phone Number <span style={{ color: '#b91c1c' }}>*</span>
                    </label>
                    <input
                      id="lead-phone"
                      type="tel"
                      value={form.phone}
                      onChange={(e) => updateField('phone', e.target.value)}
                      placeholder="(312) 555-0192"
                      className={`ma-input ${errors.phone ? 'ma-input-error' : ''}`}
                      required
                    />
                    {errors.phone && (
                      <span style={{ fontSize: '11.5px', color: '#b91c1c' }}>
                        {errors.phone}
                      </span>
                    )}
                  </div>

                  {/* Company Name */}
                  <div className="ma-field">
                    <label htmlFor="lead-company" className="ma-label">
                      Company Name <span style={{ color: '#b91c1c' }}>*</span>
                    </label>
                    <input
                      id="lead-company"
                      type="text"
                      value={form.company}
                      onChange={(e) => updateField('company', e.target.value)}
                      placeholder="Crestline Industrial Group"
                      className={`ma-input ${errors.company ? 'ma-input-error' : ''}`}
                      required
                    />
                    {errors.company && (
                      <span style={{ fontSize: '11.5px', color: '#b91c1c' }}>
                        {errors.company}
                      </span>
                    )}
                  </div>

                  {/* Industry */}
                  <div className="ma-field">
                    <label htmlFor="lead-industry" className="ma-label">
                      Industry <span style={{ color: '#b91c1c' }}>*</span>
                    </label>
                    <select
                      id="lead-industry"
                      value={form.industry}
                      onChange={(e) => updateField('industry', e.target.value)}
                      className={`ma-select ${errors.industry ? 'ma-input-error' : ''}`}
                      required
                    >
                      <option value="">Select industry…</option>
                      {INDUSTRIES.map((ind) => (
                        <option key={ind} value={ind}>
                          {ind}
                        </option>
                      ))}
                    </select>
                    {errors.industry && (
                      <span style={{ fontSize: '11.5px', color: '#b91c1c' }}>
                        {errors.industry}
                      </span>
                    )}
                  </div>

                  {/* Annual Revenue Range */}
                  <div className="ma-field">
                    <label htmlFor="lead-revenue" className="ma-label">
                      Annual Revenue Range <span style={{ color: '#b91c1c' }}>*</span>
                    </label>
                    <select
                      id="lead-revenue"
                      value={form.revenueRange}
                      onChange={(e) => updateField('revenueRange', e.target.value)}
                      className={`ma-select ${errors.revenueRange ? 'ma-input-error' : ''}`}
                      required
                    >
                      <option value="">Select revenue range…</option>
                      {REVENUE_RANGES.map((rev) => (
                        <option key={rev} value={rev}>
                          {rev}
                        </option>
                      ))}
                    </select>
                    {errors.revenueRange && (
                      <span style={{ fontSize: '11.5px', color: '#b91c1c' }}>
                        {errors.revenueRange}
                      </span>
                    )}
                  </div>

                  {/* Number of Employees */}
                  <div className="ma-field">
                    <label htmlFor="lead-employees" className="ma-label">
                      Number of Employees <span style={{ color: '#b91c1c' }}>*</span>
                    </label>
                    <select
                      id="lead-employees"
                      value={form.employees}
                      onChange={(e) => updateField('employees', e.target.value)}
                      className={`ma-select ${errors.employees ? 'ma-input-error' : ''}`}
                      required
                    >
                      <option value="">Select team size…</option>
                      {EMPLOYEE_RANGES.map((emp) => (
                        <option key={emp} value={emp}>
                          {emp} employees
                        </option>
                      ))}
                    </select>
                    {errors.employees && (
                      <span style={{ fontSize: '11.5px', color: '#b91c1c' }}>
                        {errors.employees}
                      </span>
                    )}
                  </div>

                  {/* Attribution */}
                  <div className="ma-field">
                    <label htmlFor="lead-source" className="ma-label">
                      How did you hear about us?{' '}
                      <span style={{ color: '#b91c1c' }}>*</span>
                    </label>
                    <select
                      id="lead-source"
                      value={form.source}
                      onChange={(e) =>
                        updateField('source', e.target.value as LeadSource | '')
                      }
                      className={`ma-select ${errors.source ? 'ma-input-error' : ''}`}
                      required
                    >
                      <option value="">Select source…</option>
                      {LEAD_SOURCES.map((src) => (
                        <option key={src} value={src}>
                          {src}
                        </option>
                      ))}
                    </select>
                    {errors.source && (
                      <span style={{ fontSize: '11.5px', color: '#b91c1c' }}>
                        {errors.source}
                      </span>
                    )}
                  </div>
                </div>

                <div
                  className="flex flex-wrap items-center justify-between gap-3 pt-5 mt-2 border-t"
                  style={{ borderColor: 'var(--ma-border-light)' }}
                >
                  <span
                    className="inline-flex items-center gap-1.5"
                    style={{ fontSize: '12px', color: 'var(--ma-ink-muted)' }}
                  >
                    <IconShield size={14} style={{ color: 'var(--ma-accent)' }} />
                    Confidential · Stored locally in prototype mode
                  </span>

                  <button
                    type="submit"
                    className="ma-btn ma-btn-primary ma-btn-lg"
                    data-testid="lead-capture-submit"
                  >
                    <span>Continue to Assessment</span>
                    <IconArrowRight size={16} />
                  </button>
                </div>
              </form>
            </section>

            {/* Trust & Context Aside */}
            <aside className="lg:col-span-4 flex flex-col gap-4">
              <div
                className="relative rounded-xl overflow-hidden p-5"
                style={{ backgroundColor: 'var(--ma-navy-900)', color: '#ffffff' }}
              >
                <img
                  src={HERO_IMAGES.boardroom}
                  alt="Advisory consultation room"
                  className="absolute inset-0 w-full h-full object-cover"
                  style={{ opacity: 0.2 }}
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(150deg, rgba(10, 23, 40, 0.92), rgba(15, 33, 56, 0.85))',
                  }}
                />
                <div className="relative z-10 flex flex-col gap-3">
                  <span
                    className="ma-badge"
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.12)',
                      color: '#e2e8f0',
                      borderColor: 'rgba(255,255,255,0.2)',
                      alignSelf: 'flex-start',
                    }}
                  >
                    Executive Benchmark
                  </span>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, margin: 0 }}>
                    Why We Collect Company Context
                  </h3>
                  <ul className="m-0 p-0 list-none flex flex-col gap-2.5" style={{ fontSize: '13px', color: 'rgba(226,232,240,0.9)' }}>
                    <li className="flex items-start gap-2">
                      <IconCheckCircle size={15} style={{ color: 'var(--ma-accent-bright)', marginTop: 2, flexShrink: 0 }} />
                      <span>Matches your scores against similar revenue-tier peers.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <IconCheckCircle size={15} style={{ color: 'var(--ma-accent-bright)', marginTop: 2, flexShrink: 0 }} />
                      <span>Tailors 90-day CFO roadmap actions to your scale.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <IconCheckCircle size={15} style={{ color: 'var(--ma-accent-bright)', marginTop: 2, flexShrink: 0 }} />
                      <span>Syncs your diagnostic profile directly to the Admin Leads Console.</span>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="ma-card">
                <div style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--ma-ink-muted)', marginBottom: '10px' }}>
                  Diagnostic Journey
                </div>
                <ol className="m-0 p-0 list-none flex flex-col gap-2.5" style={{ fontSize: '13px' }}>
                  <li className="flex items-center gap-2.5 font-semibold" style={{ color: 'var(--ma-accent)' }}>
                    <span className="w-5 h-5 rounded-full flex items-center justify-center text-[11px] text-white" style={{ backgroundColor: 'var(--ma-accent)' }}>1</span>
                    <span>Company Profile (Current)</span>
                  </li>
                  <li className="flex items-center gap-2.5" style={{ color: 'var(--ma-ink-muted)' }}>
                    <span className="w-5 h-5 rounded-full flex items-center justify-center text-[11px] border" style={{ borderColor: 'var(--ma-border-medium)' }}>2</span>
                    <span>Choose Quick or Comprehensive</span>
                  </li>
                  <li className="flex items-center gap-2.5" style={{ color: 'var(--ma-ink-muted)' }}>
                    <span className="w-5 h-5 rounded-full flex items-center justify-center text-[11px] border" style={{ borderColor: 'var(--ma-border-medium)' }}>3</span>
                    <span>Scorecard, Radar &amp; 90-Day Roadmap</span>
                  </li>
                </ol>
              </div>
            </aside>
          </div>
        </div>

        <AppFooter companyName={branding.companyName} />
      </main>
    </div>
  );
};
