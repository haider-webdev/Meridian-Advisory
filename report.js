/**
 * Meridian Advisory — Business Health Diagnostic
 * Report Generation & Roadmap Logic (report.js)
 *
 * Dynamically ranks strengths (top 3), priority areas (bottom 3),
 * and builds the 3-phase 90-Day Improvement Roadmap from completed
 * scores stored in localStorage.
 */
(function (global) {
  'use strict';

  const ROADMAP_ACTIONS = {
    strategy: {
      p1: 'Document a 12-month strategic scorecard linking top 3 revenue priorities to quarterly KPIs.',
      p2: 'Conduct a margin-by-segment review to reallocate capital away from low-return initiatives.',
      p3: 'Establish a rolling 3-year growth and capital plan with executive scenario cases.',
    },
    operations: {
      p1: 'Map core order-to-cash workflow to isolate manual handoffs and delivery bottlenecks.',
      p2: 'Standardize SOPs and weekly capacity utilization reporting across operational leads.',
      p3: 'Embed continuous improvement cycles tied directly to gross margin expansion.',
    },
    financial: {
      p1: 'Launch a 13-week rolling direct cash flow forecast reconciling AR, AP, and debt service.',
      p2: 'Shorten month-end close to 5–7 business days with assigned checklists and variance notes.',
      p3: 'Deploy automated contribution margin dashboards by customer and service line.',
    },
    leadership: {
      p1: 'Institute a weekly executive review focused on forward-looking KPIs and roadblocks.',
      p2: 'Assign single-point accountability owners for every critical P&L line.',
      p3: 'Develop a formal bench-strength and succession matrix for key roles.',
    },
    risk: {
      p1: 'Audit top-10 customer concentration, vendor risks, and active debt covenant headroom.',
      p2: 'Implement dual-approval controls for treasury disbursements and review coverage limits.',
      p3: 'Deliver a quarterly risk register with downside stress-test scenarios.',
    },
    sales: {
      p1: 'Cleanse CRM pipeline stages with strict exit criteria for 90-day forecast accuracy.',
      p2: 'Introduce pricing guardrails and margin approval thresholds on discounts.',
      p3: 'Build repeatable account-expansion playbooks focused on highest-LTV clients.',
    },
    customer: {
      p1: 'Instrument post-onboarding NPS pulses and exit interviews for churned accounts.',
      p2: 'Standardize a 30-day onboarding milestone tracker to lower early friction.',
      p3: 'Launch quarterly executive business reviews (EBRs) to drive renewals and expansion.',
    },
    technology: {
      p1: 'Inventory SaaS/ERP tools to cut duplicate spend and isolate broken spreadsheet bridges.',
      p2: 'Automate high-volume AP/AR reconciliation and integrate CRM bookings with finance.',
      p3: 'Establish role-based data governance, MFA enforcement, and an automation roadmap.',
    },
  };

  function buildDynamicReportModel(categoryScores) {
    const desc = [...categoryScores].sort((a, b) => b.scoreOutOf100 - a.scoreOutOf100);
    const asc = [...categoryScores].sort((a, b) => a.scoreOutOf100 - b.scoreOutOf100);
    const strengths = desc.slice(0, 3);
    const priorities = asc.slice(0, 3);

    return {
      strengths,
      priorities,
      roadmap: {
        days1to30: priorities.map((c) => ({
          category: c.name,
          score: c.scoreOutOf100,
          action: ROADMAP_ACTIONS[c.id]?.p1 || '',
        })),
        days31to60: priorities.map((c) => ({
          category: c.name,
          score: c.scoreOutOf100,
          action: ROADMAP_ACTIONS[c.id]?.p2 || '',
        })),
        days61to90: priorities.map((c) => ({
          category: c.name,
          score: c.scoreOutOf100,
          action: ROADMAP_ACTIONS[c.id]?.p3 || '',
        })),
      },
    };
  }

  global.MeridianReport = {
    ROADMAP_ACTIONS,
    buildDynamicReportModel,
  };
})(window);
