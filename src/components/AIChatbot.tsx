import React, { useEffect, useRef, useState } from 'react';
import {
  IconMessageSquare,
  IconClose,
  IconSend,
  IconRotateCcw,
} from './Icons';
import {
  ASSESSMENT_STORAGE_KEYS,
  DIAGNOSTIC_CATEGORIES,
  loadCompletedReport,
  loadQuickProgress,
} from '../lib/diagnosticData';
import type { AppRoute } from '../lib/meridian';

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  timestamp: string;
}

interface AIChatbotProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute, label?: string) => void;
}

const INITIAL_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: 'Welcome to Meridian Advisory AI Assistant. I can help interpret your Business Health Diagnostic scores, compare Quick vs. Comprehensive assessments, recommend CFO priorities across the 8 pillars, or guide you toward booking a consultation.',
  timestamp: 'Just now',
};

const QUICK_PROMPTS = [
  'Analyze my score',
  'What should I fix first?',
  'Quick vs. Comprehensive?',
  '13-week cash forecast',
];

function generateAdvisorReply(
  query: string,
  route: AppRoute
): { text: string; suggestRoute?: AppRoute } {
  const q = query.trim().toLowerCase();
  const report = loadCompletedReport();
  const progress = loadQuickProgress();

  // Check if user asks about a specific category
  const matchedCat = DIAGNOSTIC_CATEGORIES.find(
    (c) =>
      q.includes(c.id) ||
      q.includes(c.name.toLowerCase()) ||
      q.includes(c.shortName.toLowerCase())
  );

  if (matchedCat) {
    const catScore = report?.categoryScores.find((s) => s.id === matchedCat.id);
    if (catScore) {
      return {
        text: `${matchedCat.name} currently scores ${catScore.scoreOutOf100}/100 (industry average: ${matchedCat.industryBenchmark}/100).\n\nRecommended Day 1-30 priority:\n${matchedCat.actions.phase1}\n\nDays 31-60:\n${matchedCat.actions.phase2}`,
        suggestRoute: route !== 'report.html' ? 'report.html' : undefined,
      };
    }
    return {
      text: `${matchedCat.name} evaluates: ${matchedCat.description}\n\nIndustry peer average: ${matchedCat.industryBenchmark}/100.\n\nA high-impact first step CFOs recommend:\n${matchedCat.actions.phase1}`,
    };
  }

  // Score analysis
  if (
    q.includes('score') ||
    q.includes('result') ||
    q.includes('report') ||
    q.includes('analyze') ||
    q.includes('summary')
  ) {
    if (report) {
      const sorted = [...report.categoryScores].sort(
        (a, b) => b.scoreOutOf100 - a.scoreOutOf100
      );
      const top = sorted[0];
      const low = sorted[sorted.length - 1];
      const delta = report.overallScore - report.industryAverageOverall;
      return {
        text: `Your overall Business Health Score is ${report.overallScore}/100 (${report.statusLabel}), which is ${
          delta >= 0 ? `+${delta} points above` : `${Math.abs(delta)} points below`
        } the industry average of ${report.industryAverageOverall}.\n\nStrongest pillar: ${top.name} (${top.scoreOutOf100}/100)\nTop priority area: ${low.name} (${low.scoreOutOf100}/100)\n\nImmediate focus: ${DIAGNOSTIC_CATEGORIES.find((c) => c.id === low.id)?.actions.phase1}`,
        suggestRoute: route !== 'report.html' ? 'report.html' : undefined,
      };
    }
    if (progress && Object.keys(progress.answers).length > 0 && !progress.completed) {
      const count = Object.keys(progress.answers).length;
      return {
        text: `You have completed ${count} of 24 questions in your Quick Assessment (saved at Question ${
          progress.currentIndex + 1
        }). Finish the remaining questions to unlock your full Business Health Score, radar chart, and dynamic 90-day roadmap.`,
        suggestRoute: 'quick-assessment.html',
      };
    }
    return {
      text: 'You have not completed a diagnostic yet. Start the Quick Business Health Assessment (24 questions, ~10 minutes) to generate a personalized score across all 8 executive pillars.',
      suggestRoute: 'quick-assessment.html',
    };
  }

  // Fix first / priorities / roadmap
  if (
    q.includes('fix') ||
    q.includes('priority') ||
    q.includes('first') ||
    q.includes('roadmap') ||
    q.includes('improve') ||
    q.includes('recommend')
  ) {
    if (report) {
      const lowestTwo = [...report.categoryScores]
        .sort((a, b) => a.scoreOutOf100 - b.scoreOutOf100)
        .slice(0, 2);
      const lines = lowestTwo.map((c) => {
        const meta = DIAGNOSTIC_CATEGORIES.find((m) => m.id === c.id);
        return `• ${c.name} (${c.scoreOutOf100}/100): ${meta?.actions.phase1}`;
      });
      return {
        text: `Based on your completed assessment, focus your first 30 days on your two lowest-scoring pillars:\n\n${lines.join(
          '\n\n'
        )}\n\nOpen the Report page to view the full 90-Day Improvement Roadmap.`,
        suggestRoute: route !== 'report.html' ? 'report.html' : undefined,
      };
    }
    return {
      text: 'When no diagnostic data is on file yet, Meridian CFOs typically prioritize three foundational levers in the first 30 days:\n\n1. Launch a 13-week rolling cash flow forecast.\n2. Tighten month-end close to 5–7 business days.\n3. Audit top-10 customer margin contribution.\n\nComplete the 24-question assessment for a roadmap tailored to your exact gaps.',
      suggestRoute: 'quick-assessment.html',
    };
  }

  // Quick vs comprehensive
  if (q.includes('quick') || q.includes('comprehensive') || q.includes('88') || q.includes('24')) {
    return {
      text: 'Here is how the two diagnostics compare:\n\n• Quick Assessment (24 questions, ~10 min): 3 core questions per pillar. Ideal for an immediate baseline score, radar chart, and 90-day priority roadmap.\n\n• Comprehensive Diagnostic (88 questions, ~35 min): Deep-dive audit across unit economics, covenant headroom, ERP controls, and succession readiness — best before fundraising, bank renewals, or exit prep.',
      suggestRoute: 'assessment-start.html',
    };
  }

  // Cash flow forecast
  if (q.includes('cash') || q.includes('13-week') || q.includes('liquidity') || q.includes('forecast')) {
    return {
      text: 'A 13-week direct cash flow forecast tracks actual weekly cash inflows (AR collections by customer maturity) and outflows (payroll, AP terms, tax, debt service) — not accrual net income.\n\nIt gives CEOs an early 90-day warning line before liquidity tightens and supports lender credibility during credit facility renewals.',
    };
  }

  // Consultation / book
  if (q.includes('consult') || q.includes('book') || q.includes('schedule') || q.includes('call') || q.includes('meeting')) {
    return {
      text: 'You can request a complimentary 30-minute strategy session directly from the Report page ("Schedule a Consultation" button). Managing Partner Margaret Vance reviews your weakest pillars and outlines quick wins tailored to your revenue tier.',
      suggestRoute: report ? 'report.html' : 'assessment-start.html',
    };
  }

  // AI Suite: anomaly, forecast, voice, QuickBooks/Xero
  if (
    q.includes('ai') ||
    q.includes('anomaly') ||
    q.includes('voice') ||
    q.includes('quickbooks') ||
    q.includes('xero') ||
    q.includes('predict') ||
    q.includes('memo')
  ) {
    return {
      text: 'Open the AI CFO Intelligence Suite in your sidebar to explore all 5 live AI modules:\n\n• Cash Flow Anomaly Alerts (AR spikes, SaaS creep, discount drift)\n• Predictive Margin & Runway Forecast (interactive sliders + 12-month chart)\n• QuickBooks & Xero Auto-Ingestion (pre-fill 8-pillar scores)\n• Spoken 2-Minute Voice Executive Briefing (browser speech playback)\n• AI Board Memo, Lender Update & Follow-Up Email Generator',
      suggestRoute: 'ai-intelligence.html',
    };
  }

  // KPI / Tasks / Portal / History / Coaching
  if (q.includes('kpi') || q.includes('runway') || q.includes('dso') || q.includes('margin')) {
    return {
      text: 'Your KPI Tracking Dashboard shows 6-month Cash Runway, Gross Margin, DSO, and EBITDA Margin trends synced from QuickBooks/Xero, with inline actuals & target editors saved to localStorage.',
      suggestRoute: 'kpi-tracking.html',
    };
  }

  if (q.includes('task') || q.includes('action plan') || q.includes('owner')) {
    return {
      text: 'Manage your Customized 90-Day Implementation Plan inside Task Management — assign owners, due dates, priority tags, and cycle initiatives across Days 1–30, 31–60, and 61–90.',
      suggestRoute: 'action-plan.html',
    };
  }

  if (q.includes('history') || q.includes('quarter') || q.includes('portal') || q.includes('board')) {
    return {
      text: 'Visit Client Portal for persistent owner access and PDF board packets, or History & Reassessment to compare quarterly scores (Q3 2025 -> Q2 2026) and schedule automated 90-day reassessments.',
      suggestRoute: 'history.html',
    };
  }

  // Themes
  if (q.includes('theme') || q.includes('dark') || q.includes('light') || q.includes('limestone') || q.includes('slate') || q.includes('color')) {
    return {
      text: 'Use the architectural Theme Switcher in the top bar to toggle between three light palettes:\n\n• Classic Light (Deep Navy & Financial Teal)\n• Limestone (Warm Travertine Ivory & Brushed Brass Gold)\n• Slate Steel (Crisp Cool Concrete Mist & Steel Blue)\n\nYou can also customize the primary accent color live under Admin Settings -> Branding.',
    };
  }

  return {
    text: 'I can help analyze your Business Health Score, check KPI trends (cash runway, gross margin, DSO), review cash flow anomaly alerts, launch the spoken Voice Briefing or Predictive Forecast, or navigate to Task Management and Historical Comparisons.',
  };
}

export const AIChatbot: React.FC<AIChatbotProps> = ({
  currentRoute,
  onNavigate,
}) => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const raw = localStorage.getItem(ASSESSMENT_STORAGE_KEYS.CHAT_HISTORY);
      if (raw) {
        const parsed = JSON.parse(raw) as ChatMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore
    }
    return [INITIAL_MESSAGE];
  });
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        ASSESSMENT_STORAGE_KEYS.CHAT_HISTORY,
        JSON.stringify(messages.slice(-24))
      );
    } catch {
      // Ignore
    }
  }, [messages]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, typing]);

  const sendMessage = (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed) return;

    const now = new Date().toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: now,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setTyping(true);

    window.setTimeout(() => {
      const reply = generateAdvisorReply(trimmed, currentRoute);
      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: reply.text,
        timestamp: new Date().toLocaleTimeString([], {
          hour: 'numeric',
          minute: '2-digit',
        }),
      };
      setMessages((prev) => [...prev, botMsg]);
      setTyping(false);
    }, 480);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleReset = () => {
    setMessages([INITIAL_MESSAGE]);
    try {
      localStorage.removeItem(ASSESSMENT_STORAGE_KEYS.CHAT_HISTORY);
    } catch {
      // Ignore
    }
  };

  return (
    <>
      {/* Chat Drawer Panel */}
      {open && (
        <section
          className="ma-chat-panel"
          role="dialog"
          aria-label="Meridian Advisory AI CFO Assistant"
        >
          {/* Header */}
          <header
            className="flex items-center justify-between px-4 py-3 border-b"
            style={{
              backgroundColor: 'var(--ma-navy-900)',
              borderColor: 'rgba(255,255,255,0.1)',
              color: '#ffffff',
            }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--ma-accent-tint-dark)',
                  border: '1px solid rgba(255,255,255,0.16)',
                  color: 'var(--ma-accent-bright)',
                }}
              >
                <IconMessageSquare size={16} />
              </span>
              <div className="min-w-0">
                <div
                  style={{
                    fontSize: '13.5px',
                    fontWeight: 600,
                    lineHeight: 1.2,
                  }}
                >
                  Meridian CFO Assistant
                </div>
                <div
                  style={{
                    fontSize: '11px',
                    color: 'var(--ma-ink-inverse-muted)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    marginTop: '2px',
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
                  Diagnostic-aware AI Advisor
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                title="Clear conversation"
                aria-label="Clear conversation"
                className="ma-sidebar-toggle"
                style={{ width: '30px', height: '30px' }}
              >
                <IconRotateCcw size={13} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close assistant"
                aria-label="Close assistant"
                className="ma-sidebar-toggle"
                style={{ width: '30px', height: '30px' }}
              >
                <IconClose size={15} />
              </button>
            </div>
          </header>

          {/* Message Feed */}
          <div
            className="flex-1 overflow-y-auto p-4 flex flex-col gap-3"
            style={{ backgroundColor: 'var(--ma-bg-surface)' }}
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`ma-chat-msg ${
                    msg.role === 'user'
                      ? 'ma-chat-msg--user'
                      : 'ma-chat-msg--assistant'
                  }`}
                >
                  {msg.text}
                </div>
                <span
                  style={{
                    fontSize: '10px',
                    color: 'var(--ma-ink-muted)',
                    marginTop: '3px',
                    padding: '0 4px',
                  }}
                >
                  {msg.timestamp}
                </span>
              </div>
            ))}

            {typing && (
              <div className="ma-chat-msg ma-chat-msg--assistant">
                <div className="flex items-center gap-2">
                  <div
                    className="ma-spinner"
                    style={{ width: '14px', height: '14px', borderWidth: '2px' }}
                  />
                  <span style={{ fontSize: '12px', color: 'var(--ma-ink-muted)' }}>
                    Reviewing diagnostic context…
                  </span>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Prompt Suggestions & Quick Jump (Horizontal Scroll on Mobile) */}
          <div
            className="px-3 py-2 border-t ma-ai-pill-bar no-scrollbar"
            style={{
              backgroundColor: 'var(--ma-bg-canvas)',
              borderColor: 'var(--ma-border-light)',
            }}
          >
            {QUICK_PROMPTS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => sendMessage(chip)}
                className="ma-chat-chip shrink-0"
              >
                {chip}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onNavigate('ai-intelligence.html', 'Opening AI CFO Suite…');
              }}
              className="ma-chat-chip shrink-0"
              style={{
                borderColor: 'var(--ma-accent-border)',
                color: 'var(--ma-accent)',
              }}
            >
              Open AI Suite
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onNavigate('quick-assessment.html', 'Opening Quick Assessment…');
              }}
              className="ma-chat-chip shrink-0"
            >
              Start Assessment
            </button>
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="p-3 border-t flex items-center gap-2"
            style={{
              backgroundColor: 'var(--ma-bg-surface)',
              borderColor: 'var(--ma-border-light)',
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about scores, cash flow, or a pillar..."
              className="ma-input"
              style={{ height: '38px', fontSize: '13px' }}
              aria-label="Message Meridian CFO Assistant"
            />
            <button
              type="submit"
              disabled={!input.trim() || typing}
              className="ma-btn ma-btn-primary"
              style={{ height: '38px', width: '40px', padding: 0, flexShrink: 0 }}
              aria-label="Send message"
            >
              <IconSend size={15} />
            </button>
          </form>
        </section>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="ma-chat-fab"
        aria-expanded={open}
        aria-label={open ? 'Close CFO AI Assistant' : 'Open CFO AI Assistant'}
      >
        <span className="ma-chat-fab-dot" aria-hidden="true" />
        {open ? <IconClose size={17} /> : <IconMessageSquare size={17} />}
        <span className="ma-chat-fab-text">
          {open ? 'Close Advisor' : 'AI CFO Advisor'}
        </span>
      </button>
    </>
  );
};
