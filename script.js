/**
 * Meridian Advisory — Business Health Diagnostic
 * Core Prototype Logic (script.js)
 *
 * Includes:
 * - Demo credentials & authentication validation (no real backend)
 * - Autofill helpers for Admin and Client accounts
 * - Sidebar collapse/expand state persistence via localStorage
 * - Mobile drawer toggle logic (< 1024px)
 * - App-wide page transition shimmer/spinner helper (< 1 second)
 * - Seeded localStorage stores for leads, assessments, and diagnostic progress
 */

(function (global) {
  'use strict';

  const STORAGE_KEYS = {
    SIDEBAR_COLLAPSED: 'meridian_sidebar_collapsed',
    REMEMBERED_EMAIL: 'meridian_remembered_email',
    CURRENT_USER: 'meridian_current_user',
    LEADS: 'meridian_leads_v1',
    DIAGNOSTIC_PROGRESS: 'meridian_diagnostic_progress_v1',
    LAST_REDIRECT: 'meridian_last_redirect',
  };

  const DEMO_ACCOUNTS = {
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
      redirectTarget: 'assessment-start.html',
    },
  };

  function validateLogin(email, password) {
    const normalizedEmail = (email || '').trim().toLowerCase();
    const rawPassword = password || '';

    if (!normalizedEmail || !rawPassword) {
      return {
        ok: false,
        error: 'Please enter both your email address and password.',
      };
    }

    if (
      normalizedEmail === DEMO_ACCOUNTS.admin.email &&
      rawPassword === DEMO_ACCOUNTS.admin.password
    ) {
      return { ok: true, user: DEMO_ACCOUNTS.admin };
    }

    if (
      normalizedEmail === DEMO_ACCOUNTS.client.email &&
      rawPassword === DEMO_ACCOUNTS.client.password
    ) {
      return { ok: true, user: DEMO_ACCOUNTS.client };
    }

    return {
      ok: false,
      error:
        'Invalid email or password. Use the demo credentials provided below or click an autofill button.',
    };
  }

  function getSidebarCollapsed() {
    try {
      return localStorage.getItem(STORAGE_KEYS.SIDEBAR_COLLAPSED) === 'true';
    } catch {
      return false;
    }
  }

  function setSidebarCollapsed(collapsed) {
    try {
      localStorage.setItem(STORAGE_KEYS.SIDEBAR_COLLAPSED, String(Boolean(collapsed)));
    } catch {
      // Ignore storage quota errors in restricted frames
    }
  }

  function runPageTransition(targetRoute, callback, durationMs) {
    const delay = typeof durationMs === 'number' ? Math.min(durationMs, 850) : 420;
    try {
      localStorage.setItem(STORAGE_KEYS.LAST_REDIRECT, targetRoute);
    } catch {
      // Ignore
    }

    setTimeout(() => {
      if (typeof callback === 'function') {
        callback(targetRoute);
      }
    }, delay);
  }

  function seedDefaultLeads() {
    return [
      {
        id: 'LD-4091',
        company: 'Northbridge Logistics LLC',
        contact: 'David Callahan',
        email: 'client@demo.com',
        revenue: '$18.4M',
        score: 74,
        status: 'In Review',
        updated: '2 hours ago',
        isNew: true,
      },
      {
        id: 'LD-4088',
        company: 'Harborview Precision Mfg.',
        contact: 'Elena Rostova',
        email: 'erostova@harborviewmfg.com',
        revenue: '$31.2M',
        score: 61,
        status: 'Follow-Up',
        updated: 'Yesterday',
        isNew: true,
      },
      {
        id: 'LD-4084',
        company: 'Alder Creek Medical Group',
        contact: 'Dr. Thomas Reid',
        email: 'treid@aldercreekmed.com',
        revenue: '$12.8M',
        score: 86,
        status: 'Qualified',
        updated: 'May 14, 2026',
        isNew: false,
      },
      {
        id: 'LD-4079',
        company: 'Kestrel Supply Chain Co.',
        contact: 'Priya Nair',
        email: 'pnair@kestrelscc.com',
        revenue: '$44.0M',
        score: 52,
        status: 'Priority',
        updated: 'May 12, 2026',
        isNew: false,
      },
      {
        id: 'LD-4072',
        company: 'Bramwell Architectural',
        contact: 'Jonathan Hayes',
        email: 'jhayes@bramwellarch.com',
        revenue: '$9.6M',
        score: 79,
        status: 'Qualified',
        updated: 'May 9, 2026',
        isNew: false,
      },
    ];
  }

  global.MeridianAdvisory = {
    STORAGE_KEYS,
    DEMO_ACCOUNTS,
    validateLogin,
    getSidebarCollapsed,
    setSidebarCollapsed,
    runPageTransition,
    seedDefaultLeads,
  };
})(window);
