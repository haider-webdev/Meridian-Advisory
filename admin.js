/**
 * Meridian Advisory — Business Health Diagnostic
 * Admin Dashboard Helper Module (admin.js)
 *
 * Exposes reusable plain-JS utilities for:
 * - Overview metrics calculation (Total, Completed, In Progress, Consultations, Conversion %)
 * - Filtering Incomplete Assessments
 * - RFC 4180 CSV generation & browser download from localStorage lead records
 * - Lead Source Attribution breakdown
 * - Recommendations & Branding persistence helpers
 */
(function (global) {
  'use strict';

  const STORAGE_KEYS = {
    LEADS: 'meridian_leads_v2',
    RECOMMENDATIONS: 'meridian_recommendations_v2',
    SETTINGS: 'meridian_settings_v2',
    VIEWING_REPORT_ID: 'meridian_viewing_lead_report_id',
  };

  function loadLeads() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.LEADS);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function calculateOverviewStats(leads) {
    const list = Array.isArray(leads) ? leads : loadLeads();
    const total = list.length;
    const completed = list.filter(
      (l) => l.status === 'Completed' || l.status === 'Consultation Scheduled'
    ).length;
    const inProgress = list.filter((l) => l.status === 'In Progress').length;
    const consultations = list.filter(
      (l) => l.status === 'Consultation Scheduled'
    ).length;
    const conversionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { total, completed, inProgress, consultations, conversionRate };
  }

  function getIncompleteAssessments(leads) {
    const list = Array.isArray(leads) ? leads : loadLeads();
    return list.filter((l) => l.status === 'In Progress');
  }

  function getSourceBreakdown(leads) {
    const list = Array.isArray(leads) ? leads : loadLeads();
    const counts = {
      Google: 0,
      Referral: 0,
      LinkedIn: 0,
      'Social Media': 0,
      Other: 0,
    };
    list.forEach((l) => {
      if (Object.prototype.hasOwnProperty.call(counts, l.source)) {
        counts[l.source] += 1;
      } else {
        counts.Other += 1;
      }
    });
    return counts;
  }

  function buildCsvString(leads) {
    const list = Array.isArray(leads) ? leads : loadLeads();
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
    const esc = (v) => {
      const s = String(v == null ? '' : v);
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const lines = [headers.join(',')];
    list.forEach((l) => {
      lines.push(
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
          (l.questionsAnswered || 0) + '/24',
          l.score == null ? '' : l.score,
          l.date,
        ]
          .map(esc)
          .join(',')
      );
    });
    return lines.join('\r\n');
  }

  function exportLeadsCsv(leads) {
    const csv = buildCsvString(leads);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download =
      'meridian-advisory-leads-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  global.MeridianAdmin = {
    STORAGE_KEYS,
    loadLeads,
    calculateOverviewStats,
    getIncompleteAssessments,
    getSourceBreakdown,
    buildCsvString,
    exportLeadsCsv,
  };
})(window);
