import type { CategoryId } from './diagnosticData';

export const PHASE2_STORAGE_KEYS = {
  KPIS: 'meridian_kpis_v1',
  TASKS: 'meridian_tasks_v1',
  COACHING: 'meridian_coaching_v1',
  HISTORY: 'meridian_assessment_history_v1',
  REMINDER_CONFIG: 'meridian_quarterly_reminder_v1',
  ALERTS: 'meridian_anomaly_alerts_v1',
  INTEGRATIONS: 'meridian_integrations_v1',
  WORKFLOWS: 'meridian_workflows_v1',
  BOARD_PACKETS: 'meridian_board_packets_v1',
  SECURITY_ROLES: 'meridian_rbac_config_v1',
  AI_SCENARIOS: 'meridian_ai_scenarios_v1',
  AI_DRAFTS: 'meridian_ai_drafts_v1',
} as const;

export interface SavedScenario {
  id: string;
  name: string;
  priceIncreasePct: number;
  plannedHires: number;
  churnDeltaPct: number;
  dsoDaysSaved: number;
  modeledRunway: number;
  annualProfitLiftK: number;
  createdAt: string;
}

export interface SavedAIDraft {
  id: string;
  title: string;
  template: 'board-memo' | 'lender-update' | 'client-email' | 'kickoff-agenda';
  body: string;
  updatedAt: string;
}

export interface KpiMonthlyPoint {
  month: string;
  cashRunway: number; // months
  grossMargin: number; // %
  dso: number; // days
  ebitdaMargin: number; // %
  operatingCash: number; // $k
}

export interface KpiSummaryConfig {
  sourceSystem: 'QuickBooks Online' | 'Xero' | 'Manual Upload';
  lastSyncedAt: string;
  cashOnHandK: number;
  monthlyBurnK: number;
  arBalanceK: number;
  revenueMonthlyK: number;
  targetCashRunway: number;
  targetGrossMargin: number;
  targetDso: number;
  targetEbitdaMargin: number;
  series: KpiMonthlyPoint[];
}

export type TaskStatus = 'Not Started' | 'In Progress' | 'Completed';
export type TaskPriority = 'High' | 'Medium' | 'Low';
export type TaskPhase = 'Days 1–30' | 'Days 31–60' | 'Days 61–90';

export interface RoadmapTask {
  id: string;
  title: string;
  categoryId: CategoryId;
  phase: TaskPhase;
  owner: string;
  dueDate: string; // YYYY-MM-DD
  priority: TaskPriority;
  status: TaskStatus;
  notes?: string;
}

export interface CoachingCommitment {
  id: string;
  text: string;
  owner: string;
  done: boolean;
}

export interface CoachingRecord {
  id: string;
  weekLabel: string;
  date: string;
  advisor: string;
  clientAttendee: string;
  accountabilityScore: number; // 1..10
  summary: string;
  blocker: string;
  commitments: CoachingCommitment[];
}

export interface HistoricalSnapshot {
  id: string;
  quarterLabel: string;
  date: string;
  overallScore: number;
  scoresByCategory: Record<CategoryId, number>;
  notes: string;
}

export interface QuarterlyReminderConfig {
  enabled: boolean;
  cadenceDays: 90 | 60 | 180;
  nextDueDate: string;
  recipientEmail: string;
  autoSendBoardSummary: boolean;
  lastSentAt?: string;
}

export interface AnomalyAlert {
  id: string;
  severity: 'High' | 'Medium' | 'Low';
  category: 'AR Aging' | 'Vendor Creep' | 'Cash Runway' | 'Margin Drift';
  title: string;
  metricDelta: string;
  explanation: string;
  recommendedAction: string;
  detectedAt: string;
  resolved: boolean;
}

export interface IntegrationConnector {
  id: string;
  name: string;
  category: 'Accounting' | 'CRM' | 'Email' | 'Messaging' | 'Calendar';
  description: string;
  connected: boolean;
  lastSync: string;
  recordsSynced: number;
}

export interface AutomationWorkflow {
  id: string;
  name: string;
  trigger: string;
  channel: 'Email' | 'Slack' | 'CRM Webhook' | 'PDF Generator';
  enabled: boolean;
  runsThisMonth: number;
  lastRunLabel: string;
}

export interface BoardPacket {
  id: string;
  title: string;
  period: string;
  preparedBy: string;
  date: string;
  pages: number;
  highlights: string;
  sharedWith: string;
}

export const DEFAULT_KPI_CONFIG: KpiSummaryConfig = {
  sourceSystem: 'QuickBooks Online',
  lastSyncedAt: new Date(Date.now() - 1000 * 60 * 38).toISOString(),
  cashOnHandK: 2480,
  monthlyBurnK: 175,
  arBalanceK: 1940,
  revenueMonthlyK: 1460,
  targetCashRunway: 12,
  targetGrossMargin: 42,
  targetDso: 38,
  targetEbitdaMargin: 16,
  series: [
    { month: 'Dec', cashRunway: 10.4, grossMargin: 36.8, dso: 51, ebitdaMargin: 11.2, operatingCash: 168 },
    { month: 'Jan', cashRunway: 11.1, grossMargin: 37.5, dso: 49, ebitdaMargin: 12.1, operatingCash: 192 },
    { month: 'Feb', cashRunway: 11.9, grossMargin: 38.9, dso: 46, ebitdaMargin: 12.9, operatingCash: 214 },
    { month: 'Mar', cashRunway: 12.8, grossMargin: 39.4, dso: 43, ebitdaMargin: 13.8, operatingCash: 248 },
    { month: 'Apr', cashRunway: 13.5, grossMargin: 40.6, dso: 41, ebitdaMargin: 14.5, operatingCash: 266 },
    { month: 'May', cashRunway: 14.2, grossMargin: 41.2, dso: 39, ebitdaMargin: 15.1, operatingCash: 289 },
  ],
};

export const DEFAULT_TASKS: RoadmapTask[] = [
  {
    id: 'TSK-101',
    title: 'Launch 13-week rolling direct cash flow forecast',
    categoryId: 'financial',
    phase: 'Days 1–30',
    owner: 'Margaret Vance',
    dueDate: '2026-05-29',
    priority: 'High',
    status: 'Completed',
    notes: 'Reconciled against QuickBooks AR aging and payroll schedule.',
  },
  {
    id: 'TSK-102',
    title: 'Audit top-10 customer concentration & covenant headroom',
    categoryId: 'risk',
    phase: 'Days 1–30',
    owner: 'David Callahan',
    dueDate: '2026-06-05',
    priority: 'High',
    status: 'In Progress',
    notes: 'Drafting lender buffer model for 15% downside scenario.',
  },
  {
    id: 'TSK-103',
    title: 'Inventory SaaS & ERP licenses to cut duplicate spend',
    categoryId: 'technology',
    phase: 'Days 1–30',
    owner: 'Sarah Jenkins',
    dueDate: '2026-06-10',
    priority: 'Medium',
    status: 'In Progress',
    notes: 'Identified $3.4k/mo in overlapping reporting subscriptions.',
  },
  {
    id: 'TSK-104',
    title: 'Compress month-end close from 14 days to 6 business days',
    categoryId: 'financial',
    phase: 'Days 31–60',
    owner: 'Controller Team',
    dueDate: '2026-06-28',
    priority: 'High',
    status: 'Not Started',
  },
  {
    id: 'TSK-105',
    title: 'Standardize dual-approval workflow for wires & AP > $10k',
    categoryId: 'risk',
    phase: 'Days 31–60',
    owner: 'David Callahan',
    dueDate: '2026-07-08',
    priority: 'Medium',
    status: 'Not Started',
  },
  {
    id: 'TSK-106',
    title: 'Automate milestone invoicing reminders at days 7, 21 & 30',
    categoryId: 'operations',
    phase: 'Days 31–60',
    owner: 'Operations Lead',
    dueDate: '2026-07-15',
    priority: 'High',
    status: 'Not Started',
  },
  {
    id: 'TSK-107',
    title: 'Deploy customer-level contribution margin board deck',
    categoryId: 'financial',
    phase: 'Days 61–90',
    owner: 'Margaret Vance',
    dueDate: '2026-08-05',
    priority: 'Medium',
    status: 'Not Started',
  },
  {
    id: 'TSK-108',
    title: 'Run Q3 leadership off-site for rolling 3-year capital plan',
    categoryId: 'strategy',
    phase: 'Days 61–90',
    owner: 'Executive Team',
    dueDate: '2026-08-20',
    priority: 'Low',
    status: 'Not Started',
  },
];

export const DEFAULT_COACHING_RECORDS: CoachingRecord[] = [
  {
    id: 'CHK-204',
    weekLabel: 'Week 20 · May 2026',
    date: '2026-05-14',
    advisor: 'Margaret Vance, CFO',
    clientAttendee: 'David Callahan, CEO',
    accountabilityScore: 9,
    summary:
      'Reviewed updated 13-week cash forecast. DSO fell from 43 to 39 days after automated reminders on top-20 invoices. Prepared credit-line renewal narrative ahead of lender call.',
    blocker: 'Legacy freight software still requires manual CSV upload for accrual close.',
    commitments: [
      { id: 'c1', text: 'Finalize lender renewal EBITDA bridge by Tuesday', owner: 'Margaret Vance', done: true },
      { id: 'c2', text: 'Call 3 accounts >60 days past due ($142k total)', owner: 'David Callahan', done: true },
      { id: 'c3', text: 'Approve IT API integration quote for ERP sync', owner: 'David Callahan', done: false },
    ],
  },
  {
    id: 'CHK-203',
    weekLabel: 'Week 19 · May 2026',
    date: '2026-05-07',
    advisor: 'Margaret Vance, CFO',
    clientAttendee: 'David Callahan, CEO',
    accountabilityScore: 8,
    summary:
      'Aligned sales discounting policy: any contract below 38% gross margin now requires CFO sign-off. Audited vendor renewals scheduled for Q2.',
    blocker: 'Warehouse overtime rose 11% in April due to peak regional rerouting.',
    commitments: [
      { id: 'c4', text: 'Issue revised discount guardrail memo to sales reps', owner: 'Sales VP', done: true },
      { id: 'c5', text: 'Renegotiate secondary carrier fuel surcharge tier', owner: 'Operations Lead', done: false },
    ],
  },
  {
    id: 'CHK-202',
    weekLabel: 'Week 18 · April 2026',
    date: '2026-04-30',
    advisor: 'Margaret Vance, CFO',
    clientAttendee: 'David Callahan, CEO',
    accountabilityScore: 8,
    summary:
      'Completed April close on business day 8 (down from 14 in January). Reviewed SaaS sprawl audit showing $41k annualized savings opportunity.',
    blocker: 'Need final headcount confirmation before locking Q3 hiring budget.',
    commitments: [
      { id: 'c6', text: 'Cancel 4 redundant BI/reporting seats', owner: 'Sarah Jenkins', done: true },
      { id: 'c7', text: 'Deliver draft Q3 hiring cash-impact model', owner: 'Margaret Vance', done: true },
    ],
  },
];

export const DEFAULT_HISTORY: HistoricalSnapshot[] = [
  {
    id: 'HIST-Q325',
    quarterLabel: 'Q3 2025',
    date: '2025-09-18',
    overallScore: 54,
    notes: 'Baseline onboarding diagnostic — cash forecasting and reporting close identified as top risks.',
    scoresByCategory: {
      strategy: 62,
      operations: 55,
      financial: 41,
      leadership: 64,
      risk: 44,
      sales: 58,
      customer: 66,
      technology: 42,
    },
  },
  {
    id: 'HIST-Q425',
    quarterLabel: 'Q4 2025',
    date: '2025-12-16',
    overallScore: 63,
    notes: 'Launched weekly cash reviews and cleaned CRM stages. Close velocity improved by 4 days.',
    scoresByCategory: {
      strategy: 68,
      operations: 61,
      financial: 55,
      leadership: 70,
      risk: 52,
      sales: 66,
      customer: 73,
      technology: 56,
    },
  },
  {
    id: 'HIST-Q126',
    quarterLabel: 'Q1 2026',
    date: '2026-03-19',
    overallScore: 71,
    notes: 'Gross margin rose +3.1% following pricing guardrails and vendor consolidation.',
    scoresByCategory: {
      strategy: 76,
      operations: 69,
      financial: 66,
      leadership: 76,
      risk: 61,
      sales: 71,
      customer: 79,
      technology: 67,
    },
  },
];

export const DEFAULT_REMINDER_CONFIG: QuarterlyReminderConfig = {
  enabled: true,
  cadenceDays: 90,
  nextDueDate: '2026-06-18',
  recipientEmail: 'client@demo.com',
  autoSendBoardSummary: true,
};

export const DEFAULT_ANOMALY_ALERTS: AnomalyAlert[] = [
  {
    id: 'ALT-901',
    severity: 'High',
    category: 'AR Aging',
    title: '60+ Day Receivables Spike (+24%)',
    metricDelta: '+$142,000 vs. 90-day avg',
    explanation:
      'Three mid-market logistics accounts shifted from net-30 into the 61–90 day aging bucket over the past 14 days, tightening projected week-6 cash.',
    recommendedAction:
      'Trigger personal executive outreach on the 3 overdue accounts and require deposit milestones on new bookings.',
    detectedAt: '2 hours ago',
    resolved: false,
  },
  {
    id: 'ALT-902',
    severity: 'Medium',
    category: 'Vendor Creep',
    title: 'Recurring Cloud & SaaS Spend Creep (+18%)',
    metricDelta: '+$4,850 / month',
    explanation:
      'Automated GL scanning flagged 3 duplicate analytics subscriptions and unapproved tier upgrades billed across departmental cards.',
    recommendedAction:
      'Consolidate seats into the enterprise master license and route new SaaS renewals above $500/mo through CFO approval.',
    detectedAt: 'Yesterday',
    resolved: false,
  },
  {
    id: 'ALT-903',
    severity: 'Low',
    category: 'Margin Drift',
    title: 'Discount Exception Drift — Midwest Region',
    metricDelta: '-2.1% gross margin',
    explanation:
      'Four April renewals closed with average 14.5% price concessions compared to the 8% policy ceiling.',
    recommendedAction:
      'Enforce CRM margin floor approval gates before quote PDF generation.',
    detectedAt: 'May 11, 2026',
    resolved: false,
  },
];

export const DEFAULT_INTEGRATIONS: IntegrationConnector[] = [
  {
    id: 'int-qbo',
    name: 'QuickBooks Online',
    category: 'Accounting',
    description: 'Two-way sync for P&L, balance sheet, AR aging, and 13-week cash actuals.',
    connected: true,
    lastSync: '38 mins ago',
    recordsSynced: 4820,
  },
  {
    id: 'int-xero',
    name: 'Xero Accounting',
    category: 'Accounting',
    description: 'Automated trial balance ingestion and multi-entity consolidation.',
    connected: false,
    lastSync: 'Never',
    recordsSynced: 0,
  },
  {
    id: 'int-hubspot',
    name: 'HubSpot CRM',
    category: 'CRM',
    description: 'Pushes captured diagnostic leads, attribution sources, and pillar scores directly to deals.',
    connected: true,
    lastSync: '14 mins ago',
    recordsSynced: 214,
  },
  {
    id: 'int-salesforce',
    name: 'Salesforce Enterprise',
    category: 'CRM',
    description: 'Bi-directional opportunity pipeline sync for revenue forecast validation.',
    connected: false,
    lastSync: 'Never',
    recordsSynced: 0,
  },
  {
    id: 'int-resend',
    name: 'Resend Transactional Email',
    category: 'Email',
    description: 'Delivers executive PDF reports, incomplete-assessment nudges, and quarterly reminders.',
    connected: true,
    lastSync: '1 hour ago',
    recordsSynced: 186,
  },
  {
    id: 'int-slack',
    name: 'Slack Advisory Alerts',
    category: 'Messaging',
    description: 'Posts instant notifications for high-severity cash anomalies and booked calls.',
    connected: true,
    lastSync: '12 mins ago',
    recordsSynced: 92,
  },
  {
    id: 'int-cal',
    name: 'Calendly / Google Calendar',
    category: 'Calendar',
    description: 'Live partner availability sync and automated video-conference invites.',
    connected: true,
    lastSync: '5 mins ago',
    recordsSynced: 47,
  },
];

export const DEFAULT_WORKFLOWS: AutomationWorkflow[] = [
  {
    id: 'wf-1',
    name: 'New Lead Instant Welcome & Benchmark Link',
    trigger: 'On lead-capture.html submission',
    channel: 'Email',
    enabled: true,
    runsThisMonth: 18,
    lastRunLabel: '2 hours ago',
  },
  {
    id: 'wf-2',
    name: 'Incomplete Assessment Day-2 Reminder',
    trigger: '48h inactive with < 24 questions answered',
    channel: 'Email',
    enabled: true,
    runsThisMonth: 7,
    lastRunLabel: 'Yesterday',
  },
  {
    id: 'wf-3',
    name: 'Executive PDF Report Auto-Generation',
    trigger: 'On Question 24 completion',
    channel: 'PDF Generator',
    enabled: true,
    runsThisMonth: 12,
    lastRunLabel: '3 hours ago',
  },
  {
    id: 'wf-4',
    name: 'CRM Deal & Score Sync Webhook',
    trigger: 'Lead status or diagnostic score updated',
    channel: 'CRM Webhook',
    enabled: true,
    runsThisMonth: 34,
    lastRunLabel: '14 mins ago',
  },
  {
    id: 'wf-5',
    name: 'Cash Flow Anomaly Escalation Alert',
    trigger: 'AR > 60d spikes > 15% or runway < 10 mo',
    channel: 'Slack',
    enabled: true,
    runsThisMonth: 3,
    lastRunLabel: '2 hours ago',
  },
  {
    id: 'wf-6',
    name: 'Quarterly 90-Day Reassessment Invite',
    trigger: 'Every 90 days post-report completion',
    channel: 'Email',
    enabled: true,
    runsThisMonth: 5,
    lastRunLabel: 'May 1, 2026',
  },
];

export const DEFAULT_BOARD_PACKETS: BoardPacket[] = [
  {
    id: 'BP-2026-Q2',
    title: 'Q2 2026 Executive Board Packet & Cash Bridge',
    period: 'Apr – May 2026',
    preparedBy: 'Margaret Vance, Managing Partner',
    date: '2026-05-15',
    pages: 14,
    highlights: 'DSO reduced to 39 days, 14.2 mo runway, lender renewal deck ready.',
    sharedWith: 'Board of Directors & Commercial Bank',
  },
  {
    id: 'BP-2026-Q1',
    title: 'Q1 2026 Financial Health & Margin Review',
    period: 'Jan – Mar 2026',
    preparedBy: 'Margaret Vance, Managing Partner',
    date: '2026-03-31',
    pages: 12,
    highlights: 'Business Health Score rose +8 pts (63 -> 71). Pricing guardrails rolled out.',
    sharedWith: 'Executive Leadership Team',
  },
  {
    id: 'BP-2025-Q4',
    title: 'FY 2025 Year-End Diagnostic Archive',
    period: 'Oct – Dec 2025',
    preparedBy: 'Margaret Vance, Managing Partner',
    date: '2025-12-20',
    pages: 18,
    highlights: 'Annual budget approved with 13-week rolling cash flow standard established.',
    sharedWith: 'Board & Audit Committee',
  },
];

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota restrictions
  }
}

export const loadKpiConfig = () =>
  loadJson<KpiSummaryConfig>(PHASE2_STORAGE_KEYS.KPIS, DEFAULT_KPI_CONFIG);
export const saveKpiConfig = (c: KpiSummaryConfig) =>
  saveJson(PHASE2_STORAGE_KEYS.KPIS, c);

export const loadTasks = () =>
  loadJson<RoadmapTask[]>(PHASE2_STORAGE_KEYS.TASKS, DEFAULT_TASKS);
export const saveTasks = (t: RoadmapTask[]) =>
  saveJson(PHASE2_STORAGE_KEYS.TASKS, t);

export const loadCoachingRecords = () =>
  loadJson<CoachingRecord[]>(PHASE2_STORAGE_KEYS.COACHING, DEFAULT_COACHING_RECORDS);
export const saveCoachingRecords = (r: CoachingRecord[]) =>
  saveJson(PHASE2_STORAGE_KEYS.COACHING, r);

export const loadHistorySnapshots = () =>
  loadJson<HistoricalSnapshot[]>(PHASE2_STORAGE_KEYS.HISTORY, DEFAULT_HISTORY);
export const saveHistorySnapshots = (h: HistoricalSnapshot[]) =>
  saveJson(PHASE2_STORAGE_KEYS.HISTORY, h);

export const loadReminderConfig = () =>
  loadJson<QuarterlyReminderConfig>(
    PHASE2_STORAGE_KEYS.REMINDER_CONFIG,
    DEFAULT_REMINDER_CONFIG
  );
export const saveReminderConfig = (r: QuarterlyReminderConfig) =>
  saveJson(PHASE2_STORAGE_KEYS.REMINDER_CONFIG, r);

export const loadAnomalyAlerts = () =>
  loadJson<AnomalyAlert[]>(PHASE2_STORAGE_KEYS.ALERTS, DEFAULT_ANOMALY_ALERTS);
export const saveAnomalyAlerts = (a: AnomalyAlert[]) =>
  saveJson(PHASE2_STORAGE_KEYS.ALERTS, a);

export const loadIntegrations = () =>
  loadJson<IntegrationConnector[]>(
    PHASE2_STORAGE_KEYS.INTEGRATIONS,
    DEFAULT_INTEGRATIONS
  );
export const saveIntegrations = (i: IntegrationConnector[]) =>
  saveJson(PHASE2_STORAGE_KEYS.INTEGRATIONS, i);

export const loadWorkflows = () =>
  loadJson<AutomationWorkflow[]>(
    PHASE2_STORAGE_KEYS.WORKFLOWS,
    DEFAULT_WORKFLOWS
  );
export const saveWorkflows = (w: AutomationWorkflow[]) =>
  saveJson(PHASE2_STORAGE_KEYS.WORKFLOWS, w);

export const loadBoardPackets = () =>
  loadJson<BoardPacket[]>(
    PHASE2_STORAGE_KEYS.BOARD_PACKETS,
    DEFAULT_BOARD_PACKETS
  );
export const saveBoardPackets = (b: BoardPacket[]) =>
  saveJson(PHASE2_STORAGE_KEYS.BOARD_PACKETS, b);

export const DEFAULT_AI_SCENARIOS: SavedScenario[] = [
  {
    id: 'SCN-BASE',
    name: 'Recommended Q3 Expansion',
    priceIncreasePct: 3,
    plannedHires: 2,
    churnDeltaPct: -1,
    dsoDaysSaved: 6,
    modeledRunway: 16.4,
    annualProfitLiftK: 492,
    createdAt: '2026-05-14',
  },
  {
    id: 'SCN-DOWN',
    name: 'Conservative Cash Preservation',
    priceIncreasePct: 1,
    plannedHires: 0,
    churnDeltaPct: 1.5,
    dsoDaysSaved: 10,
    modeledRunway: 18.8,
    annualProfitLiftK: 118,
    createdAt: '2026-05-10',
  },
];

export const loadAiScenarios = () =>
  loadJson<SavedScenario[]>(PHASE2_STORAGE_KEYS.AI_SCENARIOS, DEFAULT_AI_SCENARIOS);
export const saveAiScenarios = (s: SavedScenario[]) =>
  saveJson(PHASE2_STORAGE_KEYS.AI_SCENARIOS, s);

export const loadAiDrafts = () =>
  loadJson<SavedAIDraft[]>(PHASE2_STORAGE_KEYS.AI_DRAFTS, []);
export const saveAiDrafts = (d: SavedAIDraft[]) =>
  saveJson(PHASE2_STORAGE_KEYS.AI_DRAFTS, d);
