export type CategoryId =
  | 'strategy'
  | 'operations'
  | 'financial'
  | 'leadership'
  | 'risk'
  | 'sales'
  | 'customer'
  | 'technology';

export interface CategoryMeta {
  id: CategoryId;
  name: string;
  shortName: string;
  industryBenchmark: number; // 0-100 scale
  description: string;
  actions: {
    phase1: string; // Days 1-30
    phase2: string; // Days 31-60
    phase3: string; // Days 61-90
  };
}

export interface QuickQuestion {
  id: string;
  index: number; // 0-23
  categoryId: CategoryId;
  prompt: string;
  contextHint: string;
  lowLabel: string;
  highLabel: string;
}

export interface QuickAssessmentState {
  answers: Record<string, number>; // questionId -> 1..10
  currentIndex: number; // 0..23
  updatedAt: string;
  completed: boolean;
}

export interface CategoryScore {
  id: CategoryId;
  name: string;
  shortName: string;
  averageOutOf10: number;
  scoreOutOf100: number;
  answeredCount: number;
  industryBenchmark: number;
}

export interface CompletedReportData {
  completedAt: string;
  overallScore: number; // 0..100
  statusLabel: 'Good' | 'Needs Attention' | 'Critical';
  categoryScores: CategoryScore[];
  answers: Record<string, number>;
  industryAverageOverall: number;
}

export const ASSESSMENT_STORAGE_KEYS = {
  PROGRESS: 'meridian_quick_assessment_v1',
  COMPLETED_REPORT: 'meridian_completed_report_v1',
  THEME: 'meridian_theme_v1',
  CHAT_HISTORY: 'meridian_chat_history_v1',
} as const;

export type ThemeId = 'light' | 'limestone' | 'slate';

export const DIAGNOSTIC_CATEGORIES: CategoryMeta[] = [
  {
    id: 'strategy',
    name: 'Strategy',
    shortName: 'Strategy',
    industryBenchmark: 71,
    description: 'Long-term direction, capital allocation, and competitive positioning.',
    actions: {
      phase1: 'Document a 12-month strategic scorecard linking top 3 revenue priorities to measurable quarterly KPIs.',
      phase2: 'Conduct a formal margin-by-segment review to reallocate capital away from low-return initiatives.',
      phase3: 'Facilitate a leadership off-site to establish a rolling 3-year growth and capital plan with scenario cases.',
    },
  },
  {
    id: 'operations',
    name: 'Operations',
    shortName: 'Operations',
    industryBenchmark: 68,
    description: 'Process repeatability, capacity utilization, and delivery consistency.',
    actions: {
      phase1: 'Map the core order-to-cash workflow to identify manual handoffs and delivery bottlenecks.',
      phase2: 'Implement standardized SOPs and weekly capacity utilization reporting across operational leads.',
      phase3: 'Introduce continuous improvement cycles tied directly to gross margin expansion and rework reduction.',
    },
  },
  {
    id: 'financial',
    name: 'Financial Performance',
    shortName: 'Financials',
    industryBenchmark: 66,
    description: 'Cash flow visibility, close velocity, margin discipline, and forecasting.',
    actions: {
      phase1: 'Launch a 13-week rolling direct cash flow forecast reconciling AR collections, AP cycles, and debt service.',
      phase2: 'Shorten the month-end close to 5–7 business days with an assigned close checklist and variance commentary.',
      phase3: 'Deploy automated contribution margin dashboards by customer, contract, and service line for board reviews.',
    },
  },
  {
    id: 'leadership',
    name: 'Leadership',
    shortName: 'Leadership',
    industryBenchmark: 73,
    description: 'Executive alignment, accountability cadence, and succession readiness.',
    actions: {
      phase1: 'Establish a disciplined weekly executive L10 review focused on forward-looking scorecards and roadblocks.',
      phase2: 'Define single-point accountability owners for every critical P&L line and operational KPI.',
      phase3: 'Build a formal bench-strength and cross-training matrix to eliminate key-person dependency across leadership.',
    },
  },
  {
    id: 'risk',
    name: 'Risk',
    shortName: 'Risk',
    industryBenchmark: 63,
    description: 'Customer concentration, compliance controls, covenants, and cyber resilience.',
    actions: {
      phase1: 'Audit top-10 customer concentration, vendor single-points-of-failure, and active debt covenant headroom.',
      phase2: 'Implement dual-approval controls for treasury disbursements and update insurance/cyber coverage limits.',
      phase3: 'Deliver a quarterly board-ready risk register with mitigation owners and stress-tested downside scenarios.',
    },
  },
  {
    id: 'sales',
    name: 'Sales',
    shortName: 'Sales',
    industryBenchmark: 70,
    description: 'Pipeline predictability, win rates, pricing discipline, and CAC payback.',
    actions: {
      phase1: 'Cleanse CRM pipeline stages with strict exit criteria to improve 90-day revenue forecast accuracy.',
      phase2: 'Introduce pricing guardrails and margin approval thresholds to curb ad-hoc discounting.',
      phase3: 'Build repeatable outbound/account-expansion playbooks anchored on highest-LTV customer profiles.',
    },
  },
  {
    id: 'customer',
    name: 'Customer Experience',
    shortName: 'Customer Exp.',
    industryBenchmark: 74,
    description: 'Retention economics, onboarding velocity, NPS, and net revenue retention.',
    actions: {
      phase1: 'Instrument post-onboarding NPS pulses and conduct exit interviews for the last 5 churned accounts.',
      phase2: 'Standardize a 30-day client onboarding milestone tracker to reduce early-stage friction and support escalations.',
      phase3: 'Launch quarterly executive business reviews (EBRs) for top-tier accounts to drive renewals and expansion.',
    },
  },
  {
    id: 'technology',
    name: 'Technology',
    shortName: 'Technology',
    industryBenchmark: 64,
    description: 'ERP/financial system integration, data hygiene, automation, and security.',
    actions: {
      phase1: 'Inventory active SaaS/ERP tools to eliminate duplicate spend and isolate broken manual spreadsheet bridges.',
      phase2: 'Automate high-volume AP/AR reconciliation and integrate CRM bookings directly with financial reporting.',
      phase3: 'Establish role-based data governance, MFA enforcement, and a prioritized 12-month automation roadmap.',
    },
  },
];

export const QUICK_QUESTIONS: QuickQuestion[] = [
  // 1. Strategy (3)
  {
    id: 'q1',
    index: 0,
    categoryId: 'strategy',
    prompt: 'How clearly defined and documented are your company’s 12-month strategic priorities across the leadership team?',
    contextHint: 'Consider whether department heads independently name the same top 3 objectives.',
    lowLabel: 'Informal / unclear',
    highLabel: 'Fully aligned & tracked',
  },
  {
    id: 'q2',
    index: 1,
    categoryId: 'strategy',
    prompt: 'How rigorously do you allocate budget and capital toward your highest-margin growth opportunities?',
    contextHint: 'Evaluate ROI discipline versus spreading resources evenly across legacy lines.',
    lowLabel: 'Ad-hoc spending',
    highLabel: 'Data-driven ROI gating',
  },
  {
    id: 'q3',
    index: 2,
    categoryId: 'strategy',
    prompt: 'How differentiated and defensible is your pricing and competitive positioning in your core market?',
    contextHint: 'Can you hold pricing power without losing key accounts?',
    lowLabel: 'Price-driven commodity',
    highLabel: 'Clear moat & pricing power',
  },

  // 2. Operations (3)
  {
    id: 'q4',
    index: 3,
    categoryId: 'operations',
    prompt: 'How consistently are your core delivery and fulfillment workflows documented in repeatable SOPs?',
    contextHint: 'Think about how smoothly delivery continues if a senior operator steps away.',
    lowLabel: 'Tribal knowledge only',
    highLabel: 'Documented & audited SOPs',
  },
  {
    id: 'q5',
    index: 4,
    categoryId: 'operations',
    prompt: 'How accurately do you monitor team capacity, utilization, and unit delivery cost each month?',
    contextHint: 'Visibility into bottlenecks before overtime or margin erosion occurs.',
    lowLabel: 'No visibility',
    highLabel: 'Real-time dashboards',
  },
  {
    id: 'q6',
    index: 5,
    categoryId: 'operations',
    prompt: 'How effectively do you meet on-time delivery commitments with minimal rework or service defects?',
    contextHint: 'Measure operational consistency over the past two quarters.',
    lowLabel: 'Frequent delays/rework',
    highLabel: 'Predictable >95% execution',
  },

  // 3. Financial Performance (3)
  {
    id: 'q7',
    index: 6,
    categoryId: 'financial',
    prompt: 'How reliably can your finance team forecast net cash position 13 weeks ahead?',
    contextHint: 'Direct visibility into AR collection timing, payroll, AP cycles, and debt service.',
    lowLabel: 'Reactive bank-balance view',
    highLabel: 'Rolling 13-week forecast',
  },
  {
    id: 'q8',
    index: 7,
    categoryId: 'financial',
    prompt: 'How timely and accurate is your monthly financial close and executive reporting package?',
    contextHint: 'Top-quartile finance teams close by business day 5–7 with variance commentary.',
    lowLabel: '20+ days / inconsistent',
    highLabel: '5 days, board-ready',
  },
  {
    id: 'q9',
    index: 8,
    categoryId: 'financial',
    prompt: 'How clearly do you track gross and contribution margins by customer, project, or product line?',
    contextHint: 'Ability to spot unprofitable accounts before annual contract renewals.',
    lowLabel: 'Consolidated P&L only',
    highLabel: 'Automated segment margins',
  },

  // 4. Leadership (3)
  {
    id: 'q10',
    index: 9,
    categoryId: 'leadership',
    prompt: 'How disciplined is your leadership meeting cadence around KPIs, decisions, and accountability?',
    contextHint: 'Evaluate whether meetings resolve structural issues versus recapping status.',
    lowLabel: 'Unstructured / reactive',
    highLabel: 'Rigorous weekly cadence',
  },
  {
    id: 'q11',
    index: 10,
    categoryId: 'leadership',
    prompt: 'How clear is single-point ownership across key financial, operational, and commercial outcomes?',
    contextHint: 'When a metric misses target, everyone knows who owns corrective action.',
    lowLabel: 'Blurry responsibilities',
    highLabel: 'Explicit single owners',
  },
  {
    id: 'q12',
    index: 11,
    categoryId: 'leadership',
    prompt: 'How prepared is the company with second-tier managers and succession plans for critical roles?',
    contextHint: 'Assess organizational resilience beyond founders and top executives.',
    lowLabel: 'High founder dependency',
    highLabel: 'Deep bench & succession',
  },

  // 5. Risk (3)
  {
    id: 'q13',
    index: 12,
    categoryId: 'risk',
    prompt: 'How well diversified is your revenue base across customers and referral channels?',
    contextHint: 'High concentration exists if a single client represents >15–20% of revenue.',
    lowLabel: 'Heavy concentration',
    highLabel: 'Well diversified base',
  },
  {
    id: 'q14',
    index: 13,
    categoryId: 'risk',
    prompt: 'How robust are your internal financial controls, dual-approval workflows, and fraud safeguards?',
    contextHint: 'Segregation of duties across wire approvals, vendor setup, and bank recs.',
    lowLabel: 'Minimal controls',
    highLabel: 'Audit-ready controls',
  },
  {
    id: 'q15',
    index: 14,
    categoryId: 'risk',
    prompt: 'How proactively do you stress-test debt covenants, regulatory exposure, and insurance coverage?',
    contextHint: 'Ability to absorb a 15% revenue dip without breaching lender terms.',
    lowLabel: 'Reviewed only in crisis',
    highLabel: 'Quarterly stress-testing',
  },

  // 6. Sales (3)
  {
    id: 'q16',
    index: 15,
    categoryId: 'sales',
    prompt: 'How accurate and predictable is your 90-day sales pipeline and revenue conversion forecast?',
    contextHint: 'Variance between forecasted bookings and actual closed revenue.',
    lowLabel: 'High guesswork',
    highLabel: 'Within 10% accuracy',
  },
  {
    id: 'q17',
    index: 16,
    categoryId: 'sales',
    prompt: 'How disciplined is your team around pricing guardrails and discount approval thresholds?',
    contextHint: 'Frequency of margin-eroding concessions made to close quarter-end deals.',
    lowLabel: 'Unchecked discounting',
    highLabel: 'Strict margin guardrails',
  },
  {
    id: 'q18',
    index: 17,
    categoryId: 'sales',
    prompt: 'How systematically do you track customer acquisition cost (CAC) payback and win/loss drivers?',
    contextHint: 'Visibility into which sales channels generate profitable long-term clients.',
    lowLabel: 'Not tracked',
    highLabel: 'Channel-level unit economics',
  },

  // 7. Customer Experience (3)
  {
    id: 'q19',
    index: 18,
    categoryId: 'customer',
    prompt: 'How systematically do you measure client satisfaction (NPS, CSAT) and net revenue retention?',
    contextHint: 'Consistent quantitative tracking beyond anecdotal feedback.',
    lowLabel: 'Anecdotal only',
    highLabel: 'Formal NRR & NPS cadence',
  },
  {
    id: 'q20',
    index: 19,
    categoryId: 'customer',
    prompt: 'How seamless and repeatable is your new customer onboarding experience during the first 30 days?',
    contextHint: 'Fast time-to-value lowers early churn and reduces support burden.',
    lowLabel: 'Friction-heavy / ad-hoc',
    highLabel: 'Milestone-driven onboarding',
  },
  {
    id: 'q21',
    index: 20,
    categoryId: 'customer',
    prompt: 'How proactively do you conduct executive reviews to drive renewals and account expansion?',
    contextHint: 'Structuring QBRs around documented ROI delivered to key accounts.',
    lowLabel: 'Only at renewal notice',
    highLabel: 'Scheduled ROI-led EBRs',
  },

  // 8. Technology (3)
  {
    id: 'q22',
    index: 21,
    categoryId: 'technology',
    prompt: 'How well integrated are your CRM, ERP/accounting, and operational systems without manual re-entry?',
    contextHint: 'Evaluate time spent reconciling disconnected spreadsheets every week.',
    lowLabel: 'Siloed spreadsheets',
    highLabel: 'Integrated single source',
  },
  {
    id: 'q23',
    index: 22,
    categoryId: 'technology',
    prompt: 'How effectively have you automated repetitive financial and administrative workflows (AP/AR, billing)?',
    contextHint: 'Reducing manual invoicing lag and human data entry errors.',
    lowLabel: 'Mostly manual',
    highLabel: 'Broadly automated',
  },
  {
    id: 'q24',
    index: 23,
    categoryId: 'technology',
    prompt: 'How mature are your cybersecurity practices, access controls, MFA, and disaster recovery backups?',
    contextHint: 'Protection of client, payroll, and banking credentials.',
    lowLabel: 'Ad-hoc / untested',
    highLabel: 'Policy-governed & tested',
  },
];

export const ENCOURAGEMENT_MESSAGES = [
  'Off to a crisp start — benchmark your strategic foundation honestly.',
  'Nice progress — almost through Strategy.',
  'Operations visibility drives scalable margins. Keep going.',
  'Great pace — Financial Performance is the backbone of CFO health.',
  'You are one-third complete — every honest answer sharpens your roadmap.',
  'Halfway there — Leadership and Risk metrics reveal hidden leverage.',
  'Strong momentum — Sales predictability sets up reliable cash planning.',
  'Entering the home stretch — Customer retention multiplies enterprise value.',
  'Final category: Technology & systems readiness. Almost done.',
];

export function getEncouragementForIndex(index: number): string {
  if (index <= 1) return ENCOURAGEMENT_MESSAGES[0];
  if (index === 2) return ENCOURAGEMENT_MESSAGES[1];
  if (index <= 5) return ENCOURAGEMENT_MESSAGES[2];
  if (index <= 8) return ENCOURAGEMENT_MESSAGES[3];
  if (index <= 11) return ENCOURAGEMENT_MESSAGES[4];
  if (index <= 14) return ENCOURAGEMENT_MESSAGES[5];
  if (index <= 17) return ENCOURAGEMENT_MESSAGES[6];
  if (index <= 20) return ENCOURAGEMENT_MESSAGES[7];
  return ENCOURAGEMENT_MESSAGES[8];
}

export function getCategoryById(id: CategoryId): CategoryMeta {
  return (
    DIAGNOSTIC_CATEGORIES.find((c) => c.id === id) || DIAGNOSTIC_CATEGORIES[0]
  );
}

export function computeCategoryScores(
  answers: Record<string, number>
): CategoryScore[] {
  return DIAGNOSTIC_CATEGORIES.map((cat) => {
    const qs = QUICK_QUESTIONS.filter((q) => q.categoryId === cat.id);
    const values = qs
      .map((q) => answers[q.id])
      .filter((v): v is number => typeof v === 'number' && v >= 1 && v <= 10);
    const avg =
      values.length > 0
        ? values.reduce((acc, v) => acc + v, 0) / values.length
        : 0;
    return {
      id: cat.id,
      name: cat.name,
      shortName: cat.shortName,
      averageOutOf10: Number(avg.toFixed(1)),
      scoreOutOf100: Math.round(avg * 10),
      answeredCount: values.length,
      industryBenchmark: cat.industryBenchmark,
    };
  });
}

export function getHealthStatusLabel(
  score: number
): 'Good' | 'Needs Attention' | 'Critical' {
  if (score >= 75) return 'Good';
  if (score >= 50) return 'Needs Attention';
  return 'Critical';
}

export function buildCompletedReport(
  answers: Record<string, number>
): CompletedReportData {
  const categoryScores = computeCategoryScores(answers);
  const totalScore = Math.round(
    categoryScores.reduce((sum, c) => sum + c.scoreOutOf100, 0) /
      categoryScores.length
  );
  const industryAverageOverall = Math.round(
    DIAGNOSTIC_CATEGORIES.reduce((sum, c) => sum + c.industryBenchmark, 0) /
      DIAGNOSTIC_CATEGORIES.length
  );

  return {
    completedAt: new Date().toISOString(),
    overallScore: totalScore,
    statusLabel: getHealthStatusLabel(totalScore),
    categoryScores,
    answers,
    industryAverageOverall,
  };
}

export function loadQuickProgress(): QuickAssessmentState | null {
  try {
    const raw = localStorage.getItem(ASSESSMENT_STORAGE_KEYS.PROGRESS);
    if (!raw) return null;
    return JSON.parse(raw) as QuickAssessmentState;
  } catch {
    return null;
  }
}

export function saveQuickProgress(state: QuickAssessmentState): void {
  try {
    localStorage.setItem(
      ASSESSMENT_STORAGE_KEYS.PROGRESS,
      JSON.stringify(state)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function clearQuickProgress(): void {
  try {
    localStorage.removeItem(ASSESSMENT_STORAGE_KEYS.PROGRESS);
  } catch {
    // Ignore
  }
}

export function loadCompletedReport(): CompletedReportData | null {
  try {
    const raw = localStorage.getItem(ASSESSMENT_STORAGE_KEYS.COMPLETED_REPORT);
    if (!raw) return null;
    return JSON.parse(raw) as CompletedReportData;
  } catch {
    return null;
  }
}

export function saveCompletedReport(report: CompletedReportData): void {
  try {
    localStorage.setItem(
      ASSESSMENT_STORAGE_KEYS.COMPLETED_REPORT,
      JSON.stringify(report)
    );
  } catch {
    // Ignore
  }
}

export function loadTheme(): ThemeId {
  try {
    const raw = localStorage.getItem(ASSESSMENT_STORAGE_KEYS.THEME);
    if (raw === 'light' || raw === 'limestone' || raw === 'slate') {
      return raw;
    }
    return 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: ThemeId): void {
  try {
    localStorage.setItem(ASSESSMENT_STORAGE_KEYS.THEME, theme);
    document.documentElement.setAttribute('data-theme', theme);
  } catch {
    // Ignore
  }
}

export function applyTheme(theme: ThemeId): void {
  document.documentElement.setAttribute('data-theme', theme);
}
