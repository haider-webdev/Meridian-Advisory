/**
 * Meridian Advisory — Business Health Diagnostic
 * Quick Assessment Module (assessment.js)
 *
 * Manages:
 * - 8 Business Health Categories & 24 diagnostic questions (3 per category)
 * - Auto-save & resume state persistence in localStorage
 * - Live per-category running averages
 * - Completion report generation redirecting to report.html
 */
(function (global) {
  'use strict';

  const STORAGE_KEYS = {
    PROGRESS: 'meridian_quick_assessment_v1',
    COMPLETED_REPORT: 'meridian_completed_report_v1',
    THEME: 'meridian_theme_v1',
  };

  const CATEGORIES = [
    { id: 'strategy', name: 'Strategy', benchmark: 71 },
    { id: 'operations', name: 'Operations', benchmark: 68 },
    { id: 'financial', name: 'Financial Performance', benchmark: 66 },
    { id: 'leadership', name: 'Leadership', benchmark: 73 },
    { id: 'risk', name: 'Risk', benchmark: 63 },
    { id: 'sales', name: 'Sales', benchmark: 70 },
    { id: 'customer', name: 'Customer Experience', benchmark: 74 },
    { id: 'technology', name: 'Technology', benchmark: 64 },
  ];

  function saveProgress(answers, currentIndex, completed) {
    const payload = {
      answers: answers || {},
      currentIndex: currentIndex || 0,
      updatedAt: new Date().toISOString(),
      completed: Boolean(completed),
    };
    try {
      localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(payload));
    } catch {
      // Ignore restricted frame storage errors
    }
    return payload;
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.PROGRESS);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function computeCategoryAverage(answers, questionIds) {
    const vals = questionIds
      .map((id) => answers[id])
      .filter((v) => typeof v === 'number' && v >= 1 && v <= 10);
    if (vals.length === 0) return { avg10: 0, score100: 0, answered: 0 };
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    return {
      avg10: Number(avg.toFixed(1)),
      score100: Math.round(avg * 10),
      answered: vals.length,
    };
  }

  function classifyHealthScore(score100) {
    if (score100 >= 75) return 'Good';
    if (score100 >= 50) return 'Needs Attention';
    return 'Critical';
  }

  global.MeridianAssessment = {
    STORAGE_KEYS,
    CATEGORIES,
    saveProgress,
    loadProgress,
    computeCategoryAverage,
    classifyHealthScore,
  };
})(window);
