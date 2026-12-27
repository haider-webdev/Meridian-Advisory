import {
  DIAGNOSTIC_CATEGORIES,
  buildCompletedReport,
  type CategoryId,
  type CompletedReportData,
} from './diagnosticData';

export type UserRole = 'admin' | 'client';

export type AppRoute =
  | 'index.html'
  | 'lead-capture.html'
  | 'admin-dashboard.html'
  | 'assessment-start.html'
  | 'quick-assessment.html'
  | 'report.html'
  | 'comprehensive-assessment.html'
  | 'client-portal.html'
  | 'kpi-tracking.html'
  | 'action-plan.html'
  | 'history.html'
  | 'ai-intelligence.html'
  | 'sidebar-preview.html';

export type AdminNavId =
  | 'dashboard'
  | 'leads'
  | 'assessments'
  | 'recommendations'
  | 'kpi-tracking'
  | 'action-tasks'
  | 'coaching-logs'
  | 'ai-intelligence'
  | 'integrations'
  | 'settings';

export type ClientNavId =
  | 'assessment-home'
  | 'my-results'
  | 'resources'
  | 'schedule-consultation'
  | 'client-portal'
  | 'kpi-tracking'
  | 'action-tasks'
  | 'history'
  | 'ai-intelligence';

export interface UserSession {
  email: string;
  role: UserRole;
  name: string;
  title: string;
  initials: string;
  redirectTarget: AppRoute;
}

export type LeadStatus =
  | 'New'
  | 'In Progress'
  | 'Completed'
  | 'Consultation Scheduled';

export type LeadSource =
  | 'Google'
  | 'Referral'
  | 'LinkedIn'
  | 'Social Media'
  | 'Other';

export interface LeadRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  industry: string;
  revenueRange: string;
  employees: string;
  source: LeadSource;
  status: LeadStatus;
  date: string; // YYYY-MM-DD for accurate sorting
  questionsAnswered: number; // 0..24
  score: number | null; // 0..100 when completed
  notes?: string;
  isNew?: boolean;
  storedReport?: CompletedReportData;
}

export interface LibraryRecommendation {
  id: string;
  categoryId: CategoryId;
  phase: 'Days 1–30' | 'Days 31–60' | 'Days 61–90';
  title: string;
  actionText: string;
  impact: 'High' | 'Medium';
}

export interface BrandSettings {
  companyName: string;
  logoText: string;
  logoStyle: 'classic' | 'tracked' | 'compact';
  emailSenderName: string;
  primaryColor: string;
  notifyNewLead: boolean;
  notifyCompletedAssessment: boolean;
  notifyWeeklyDigest: boolean;
  notifyConsultationBooked: boolean;
}

export const STORAGE_KEYS = {
  SIDEBAR_COLLAPSED: 'meridian_sidebar_collapsed',
  REMEMBERED_EMAIL: 'meridian_remembered_email',
  CURRENT_USER: 'meridian_current_user',
  LEADS: 'meridian_leads_v2',
  ACTIVE_LEAD_ID: 'meridian_active_lead_id',
  VIEWING_LEAD_REPORT_ID: 'meridian_viewing_lead_report_id',
  RECOMMENDATIONS: 'meridian_recommendations_v2',
  SETTINGS: 'meridian_settings_v2',
  LAST_REDIRECT: 'meridian_last_redirect',
  CONSULTATION_SLOT: 'meridian_consultation_slot_v1',
} as const;

export const INDUSTRIES = [
  'Manufacturing & Precision',
  'Logistics & Supply Chain',
  'Healthcare Services',
  'B2B SaaS / Technology',
  'Construction & Architecture',
  'Wholesale Distribution',
  'Professional Services',
  'Consumer Brands / Retail',
] as const;

export const REVENUE_RANGES = [
  '$1M – $5M',
  '$5M – $15M',
  '$15M – $30M',
  '$30M – $60M',
  '$60M – $100M',
  '$100M+',
] as const;

export const EMPLOYEE_RANGES = [
  '10 – 25',
  '26 – 50',
  '51 – 150',
  '151 – 300',
  '301 – 500',
  '500+',
] as const;

export const LEAD_SOURCES: LeadSource[] = [
  'Google',
  'Referral',
  'LinkedIn',
  'Social Media',
  'Other',
];

export const HERO_IMAGES = {
  loginSkyscraper:
    'https://images.pexels.com/photos/18710790/pexels-photo-18710790.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1200&w=800',
  boardroom:
    'https://images.pexels.com/photos/5869295/pexels-photo-5869295.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200',
};

export const DEMO_ACCOUNTS: Record<UserRole, UserSession & { password: string }> = {
  admin: {
    email: 'admin@meridianadvisory.com',
    password: 'Demo1234',
    role: 'admin',
    name: 'Margaret Vance',
    title: 'Managing Partner, CFO',
    initials: 'MV',
    redirectTarget: 'admin-dashboard.html',
  },
  client: {
    email: 'client@demo.com',
    password: 'Demo1234',
    role: 'client',
    name: 'David Callahan',
    title: 'CEO, Northbridge Logistics',
    initials: 'DC',
    redirectTarget: 'lead-capture.html',
  },
};

export function authenticateUser(
  email: string,
  password: string
): { ok: true; user: UserSession } | { ok: false; error: string } {
  const normalized = email.trim().toLowerCase();

  if (!normalized || !password) {
    return {
      ok: false,
      error: 'Please enter both your email address and password.',
    };
  }

  if (
    normalized === DEMO_ACCOUNTS.admin.email &&
    password === DEMO_ACCOUNTS.admin.password
  ) {
    const { password: _pw, ...user } = DEMO_ACCOUNTS.admin;
    return { ok: true, user };
  }

  if (
    normalized === DEMO_ACCOUNTS.client.email &&
    password === DEMO_ACCOUNTS.client.password
  ) {
    const { password: _pw, ...user } = DEMO_ACCOUNTS.client;
    return { ok: true, user };
  }

  return {
    ok: false,
    error:
      'Credentials not recognized. Check the email and password, or use an autofill button below.',
  };
}

export function loadSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.SIDEBAR_COLLAPSED) === 'true';
  } catch {
    return false;
  }
}

export function saveSidebarCollapsed(collapsed: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SIDEBAR_COLLAPSED, String(collapsed));
  } catch {
    // Ignore
  }
}

export function loadRememberedEmail(): string {
  try {
    return localStorage.getItem(STORAGE_KEYS.REMEMBERED_EMAIL) || '';
  } catch {
    return '';
  }
}

export function saveRememberedEmail(email: string | null): void {
  try {
    if (email) {
      localStorage.setItem(STORAGE_KEYS.REMEMBERED_EMAIL, email);
    } else {
      localStorage.removeItem(STORAGE_KEYS.REMEMBERED_EMAIL);
    }
  } catch {
    // Ignore
  }
}

export function loadCurrentUser(): UserSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (!raw) return null;
    return JSON.parse(raw) as UserSession;
  } catch {
    return null;
  }
}

export function saveCurrentUser(user: UserSession | null): void {
  try {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    }
  } catch {
    // Ignore
  }
}

// Helper to create realistic stored answers for seeded completed leads
function makeAnswers(scoresByCat: Record<CategoryId, number>): Record<string, number> {
  const catOrder: CategoryId[] = [
    'strategy',
    'operations',
    'financial',
    'leadership',
    'risk',
    'sales',
    'customer',
    'technology',
  ];
  const ans: Record<string, number> = {};
  catOrder.forEach((cat, ci) => {
    const base = scoresByCat[cat];
    ans[`q${ci * 3 + 1}`] = Math.max(1, Math.min(10, base));
    ans[`q${ci * 3 + 2}`] = Math.max(1, Math.min(10, base + (ci % 2 === 0 ? 0 : -1)));
    ans[`q${ci * 3 + 3}`] = Math.max(1, Math.min(10, base + (ci % 3 === 0 ? 1 : 0)));
  });
  return ans;
}

function buildSeedLeads(): LeadRecord[] {
  const rNorthbridge = buildCompletedReport(
    makeAnswers({
      strategy: 8,
      operations: 7,
      financial: 5,
      leadership: 8,
      risk: 6,
      sales: 7,
      customer: 8,
      technology: 6,
    })
  );
  const rAlder = buildCompletedReport(
    makeAnswers({
      strategy: 9,
      operations: 8,
      financial: 8,
      leadership: 9,
      risk: 7,
      sales: 7,
      customer: 9,
      technology: 7,
    })
  );
  const rKestrel = buildCompletedReport(
    makeAnswers({
      strategy: 6,
      operations: 5,
      financial: 3,
      leadership: 6,
      risk: 4,
      sales: 5,
      customer: 6,
      technology: 4,
    })
  );
  const rBramwell = buildCompletedReport(
    makeAnswers({
      strategy: 7,
      operations: 6,
      financial: 7,
      leadership: 7,
      risk: 6,
      sales: 5,
      customer: 8,
      technology: 6,
    })
  );
  const rCedar = buildCompletedReport(
    makeAnswers({
      strategy: 8,
      operations: 7,
      financial: 6,
      leadership: 7,
      risk: 5,
      sales: 8,
      customer: 7,
      technology: 5,
    })
  );

  return [
    {
      id: 'LD-4098',
      name: 'David Callahan',
      email: 'client@demo.com',
      phone: '(312) 555-0194',
      company: 'Northbridge Logistics LLC',
      industry: 'Logistics & Supply Chain',
      revenueRange: '$15M – $30M',
      employees: '51 – 150',
      source: 'Referral',
      status: 'Consultation Scheduled',
      date: '2026-05-15',
      questionsAnswered: 24,
      score: rNorthbridge.overallScore,
      notes: 'Preparing for fleet expansion credit line renewal in Q3.',
      isNew: true,
      storedReport: rNorthbridge,
    },
    {
      id: 'LD-4095',
      name: 'Elena Rostova',
      email: 'erostova@harborviewmfg.com',
      phone: '(617) 555-0148',
      company: 'Harborview Precision Mfg.',
      industry: 'Manufacturing & Precision',
      revenueRange: '$30M – $60M',
      employees: '151 – 300',
      source: 'LinkedIn',
      status: 'In Progress',
      date: '2026-05-14',
      questionsAnswered: 14,
      score: null,
      notes: 'Paused mid-way through Risk section; strong CFO interest.',
      isNew: true,
    },
    {
      id: 'LD-4091',
      name: 'Dr. Thomas Reid',
      email: 'treid@aldercreekmed.com',
      phone: '(206) 555-0172',
      company: 'Alder Creek Medical Group',
      industry: 'Healthcare Services',
      revenueRange: '$15M – $30M',
      employees: '51 – 150',
      source: 'Google',
      status: 'Completed',
      date: '2026-05-12',
      questionsAnswered: 24,
      score: rAlder.overallScore,
      notes: 'High operational maturity; exploring multi-clinic acquisition.',
      storedReport: rAlder,
    },
    {
      id: 'LD-4088',
      name: 'Priya Nair',
      email: 'pnair@kestrelscc.com',
      phone: '(404) 555-0131',
      company: 'Kestrel Supply Chain Co.',
      industry: 'Logistics & Supply Chain',
      revenueRange: '$30M – $60M',
      employees: '151 – 300',
      source: 'Referral',
      status: 'Consultation Scheduled',
      date: '2026-05-10',
      questionsAnswered: 24,
      score: rKestrel.overallScore,
      notes: 'Urgent need for 13-week rolling cash flow forecast.',
      storedReport: rKestrel,
    },
    {
      id: 'LD-4085',
      name: 'Marcus Chen',
      email: 'mchen@stratoscloud.io',
      phone: '(415) 555-0166',
      company: 'Stratos Cloud Systems',
      industry: 'B2B SaaS / Technology',
      revenueRange: '$5M – $15M',
      employees: '26 – 50',
      source: 'Social Media',
      status: 'In Progress',
      date: '2026-05-09',
      questionsAnswered: 9,
      score: null,
      notes: 'Started diagnostic during Series A board prep.',
    },
    {
      id: 'LD-4081',
      name: 'Jonathan Hayes',
      email: 'jhayes@bramwellarch.com',
      phone: '(212) 555-0119',
      company: 'Bramwell Architectural',
      industry: 'Construction & Architecture',
      revenueRange: '$5M – $15M',
      employees: '26 – 50',
      source: 'Google',
      status: 'Completed',
      date: '2026-05-06',
      questionsAnswered: 24,
      score: rBramwell.overallScore,
      notes: 'Wants clearer project-level contribution margins.',
      storedReport: rBramwell,
    },
    {
      id: 'LD-4076',
      name: 'Hannah Lindqvist',
      email: 'hlindqvist@cedarwholesale.com',
      phone: '(612) 555-0185',
      company: 'Cedar Ridge Wholesale',
      industry: 'Wholesale Distribution',
      revenueRange: '$15M – $30M',
      employees: '51 – 150',
      source: 'LinkedIn',
      status: 'Completed',
      date: '2026-05-03',
      questionsAnswered: 24,
      score: rCedar.overallScore,
      notes: 'ERP migration planned for Q4; evaluating technology pillar.',
      storedReport: rCedar,
    },
    {
      id: 'LD-4072',
      name: 'Robert Morales',
      email: 'rmorales@meridiancraft.com',
      phone: '(303) 555-0140',
      company: 'Apex Craft Distribution',
      industry: 'Consumer Brands / Retail',
      revenueRange: '$1M – $5M',
      employees: '10 – 25',
      source: 'Other',
      status: 'New',
      date: '2026-05-01',
      questionsAnswered: 0,
      score: null,
      notes: 'Downloaded diagnostic overview; awaiting assessment start.',
      isNew: true,
    },
  ];
}

export function loadLeads(): LeadRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LEADS);
    if (!raw) {
      const seeded = buildSeedLeads();
      localStorage.setItem(STORAGE_KEYS.LEADS, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as LeadRecord[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    const seeded = buildSeedLeads();
    localStorage.setItem(STORAGE_KEYS.LEADS, JSON.stringify(seeded));
    return seeded;
  } catch {
    return buildSeedLeads();
  }
}

export function saveLeads(leads: LeadRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.LEADS, JSON.stringify(leads));
  } catch {
    // Ignore
  }
}

export function resetLeadsToSeed(): LeadRecord[] {
  const seeded = buildSeedLeads();
  saveLeads(seeded);
  return seeded;
}

export function getActiveLeadId(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEYS.ACTIVE_LEAD_ID);
  } catch {
    return null;
  }
}

export function setActiveLeadId(id: string | null): void {
  try {
    if (id) localStorage.setItem(STORAGE_KEYS.ACTIVE_LEAD_ID, id);
    else localStorage.removeItem(STORAGE_KEYS.ACTIVE_LEAD_ID);
  } catch {
    // Ignore
  }
}

export function getViewingLeadReportId(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEYS.VIEWING_LEAD_REPORT_ID);
  } catch {
    return null;
  }
}

export function setViewingLeadReportId(id: string | null): void {
  try {
    if (id) localStorage.setItem(STORAGE_KEYS.VIEWING_LEAD_REPORT_ID, id);
    else localStorage.removeItem(STORAGE_KEYS.VIEWING_LEAD_REPORT_ID);
  } catch {
    // Ignore
  }
}

export function updateLeadProgress(
  leadId: string | null,
  questionsAnswered: number,
  completedReport?: CompletedReportData
): void {
  if (!leadId) return;
  const leads = loadLeads();
  const updated = leads.map((lead) => {
    if (lead.id !== leadId) return lead;
    if (completedReport) {
      return {
        ...lead,
        questionsAnswered: 24,
        score: completedReport.overallScore,
        status:
          lead.status === 'Consultation Scheduled'
            ? ('Consultation Scheduled' as LeadStatus)
            : ('Completed' as LeadStatus),
        storedReport: completedReport,
      };
    }
    return {
      ...lead,
      questionsAnswered,
      status:
        lead.status === 'New'
          ? ('In Progress' as LeadStatus)
          : lead.status,
    };
  });
  saveLeads(updated);
}

export function exportLeadsToCsv(leads: LeadRecord[]): void {
  const headers = [
    'ID',
    'Full Name',
    'Email',
    'Phone',
    'Company',
    'Industry',
    'Revenue Range',
    'Employees',
    'Source',
    'Status',
    'Questions Answered',
    'Score',
    'Date',
  ];
  const escapeCsv = (val: unknown) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const rows = leads.map((l) =>
    [
      l.id,
      l.name,
      l.email,
      l.phone,
      l.company,
      l.industry,
      l.revenueRange,
      l.employees,
      l.source,
      l.status,
      `${l.questionsAnswered}/24`,
      l.score !== null ? l.score : '',
      l.date,
    ]
      .map(escapeCsv)
      .join(',')
  );

  const csvContent = [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `meridian-advisory-leads-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Editable Recommendations Library grouped by all 8 categories
export function buildDefaultLibrary(): LibraryRecommendation[] {
  const list: LibraryRecommendation[] = [];
  DIAGNOSTIC_CATEGORIES.forEach((cat) => {
    list.push({
      id: `REC-${cat.id.toUpperCase()}-1`,
      categoryId: cat.id,
      phase: 'Days 1–30',
      title: `${cat.name} Foundation`,
      actionText: cat.actions.phase1,
      impact: 'High',
    });
    list.push({
      id: `REC-${cat.id.toUpperCase()}-2`,
      categoryId: cat.id,
      phase: 'Days 31–60',
      title: `${cat.name} Controls & Cadence`,
      actionText: cat.actions.phase2,
      impact: 'High',
    });
    list.push({
      id: `REC-${cat.id.toUpperCase()}-3`,
      categoryId: cat.id,
      phase: 'Days 61–90',
      title: `${cat.name} Scale & Optimization`,
      actionText: cat.actions.phase3,
      impact: 'Medium',
    });
  });
  return list;
}

export function loadLibraryRecommendations(): LibraryRecommendation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.RECOMMENDATIONS);
    if (!raw) {
      const defaults = buildDefaultLibrary();
      localStorage.setItem(STORAGE_KEYS.RECOMMENDATIONS, JSON.stringify(defaults));
      return defaults;
    }
    const parsed = JSON.parse(raw) as LibraryRecommendation[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : buildDefaultLibrary();
  } catch {
    return buildDefaultLibrary();
  }
}

export function saveLibraryRecommendations(items: LibraryRecommendation[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.RECOMMENDATIONS, JSON.stringify(items));
  } catch {
    // Ignore
  }
}

// Workspace & Branding Settings
export const DEFAULT_BRAND_SETTINGS: BrandSettings = {
  companyName: 'Meridian Advisory',
  logoText: 'Meridian Advisory',
  logoStyle: 'tracked',
  emailSenderName: 'Margaret Vance · Meridian Advisory',
  primaryColor: '#0d9488',
  notifyNewLead: true,
  notifyCompletedAssessment: true,
  notifyWeeklyDigest: true,
  notifyConsultationBooked: true,
};

export function loadBrandSettings(): BrandSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return DEFAULT_BRAND_SETTINGS;
    return { ...DEFAULT_BRAND_SETTINGS, ...(JSON.parse(raw) as Partial<BrandSettings>) };
  } catch {
    return DEFAULT_BRAND_SETTINGS;
  }
}

export function saveBrandSettings(settings: BrandSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

function adjustHexBrightness(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, Math.round(((num >> 16) & 255) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((num >> 8) & 255) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((num & 255) * factor)));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(13, 122, 122, ${alpha})`;
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function applyCustomAccentColor(colorHex: string | null): void {
  const root = document.documentElement;
  if (
    !colorHex ||
    colorHex.toLowerCase() === '#0d9488' ||
    colorHex.toLowerCase() === '#0d7a7a'
  ) {
    root.style.removeProperty('--ma-accent');
    root.style.removeProperty('--ma-accent-hover');
    root.style.removeProperty('--ma-accent-bright');
    root.style.removeProperty('--ma-accent-soft');
    root.style.removeProperty('--ma-accent-border');
    root.style.removeProperty('--ma-accent-tint-dark');
    root.style.removeProperty('--ma-chart-stroke');
    root.style.removeProperty('--ma-chart-fill');
    return;
  }
  root.style.setProperty('--ma-accent', colorHex);
  root.style.setProperty('--ma-accent-hover', adjustHexBrightness(colorHex, 0.84));
  root.style.setProperty('--ma-accent-bright', adjustHexBrightness(colorHex, 1.3));
  root.style.setProperty('--ma-accent-soft', hexToRgba(colorHex, 0.1));
  root.style.setProperty('--ma-accent-border', hexToRgba(colorHex, 0.28));
  root.style.setProperty('--ma-accent-tint-dark', hexToRgba(colorHex, 0.2));
  root.style.setProperty('--ma-chart-stroke', colorHex);
  root.style.setProperty('--ma-chart-fill', hexToRgba(colorHex, 0.18));
}
