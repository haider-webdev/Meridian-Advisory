================================================================================
MERIDIAN ADVISORY — BUSINESS HEALTH DIAGNOSTIC
Interactive Frontend Prototype · README & Proposal Architecture Guide
================================================================================

1. IMPORTANT PROTOTYPE DISCLAIMER
--------------------------------------------------------------------------------
This application is a FRONTEND-ONLY interactive prototype designed to
demonstrate the complete user experience, visual design system, scoring logic,
and advisory workflows for Meridian Advisory.

There is NO real backend server, NO database connection, and NO live email or
authentication service attached. All lead captures, diagnostic progress,
completed reports, editable recommendations, theme preferences, and branding
customizations are simulated and persisted locally inside your browser using
localStorage.

To reset demo data at any time, open the Admin Dashboard -> Settings ->
"Reset Leads Data", or clear localStorage in your browser developer tools.


2. DEMO LOGIN CREDENTIALS
--------------------------------------------------------------------------------
Use the one-click "Autofill Admin" or "Autofill Client" buttons on the login
screen (index.html), or enter these credentials manually:

  Admin Account (Advisory Practice Console):
    Email:    admin@meridianadvisory.com
    Password: Demo1234
    Routes:   #/admin-dashboard.html

  Client Account (Executive Diagnostic Flow):
    Email:    client@demo.com
    Password: Demo1234
    Routes:   #/lead-capture.html -> #/assessment-start.html ->
              #/quick-assessment.html -> #/report.html


3. END-TO-END NAVIGATION FLOW
--------------------------------------------------------------------------------
  1. index.html                   Split-screen Login Page with demo autofill,
                                  trust badges, and architectural theme switcher.
  2. lead-capture.html            Company profile & attribution onboarding form
                                  (required + email validation). Saves new lead
                                  directly to localStorage.
  3. assessment-start.html        Diagnostic Hub with Quick (24 Q) & Comprehensive
                                  (88 Q placeholder) cards, 8-category icon grid,
                                  and saved-progress "Resume" banner.
  4. quick-assessment.html        24-question, 1-to-10 rating experience with
                                  live collapsible scorecard, auto-save pill,
                                  encouragement microcopy, and analyzing overlay.
  5. report.html                  Executive Business Health Score, Chart.js radar
                                  chart vs. peer benchmark, horizontal bar
                                  breakdowns, dynamic Strengths / Priority Areas,
                                  dynamic 90-Day Roadmap, jsPDF report download,
                                  and Consultation Booking modal.
  6. admin-dashboard.html         Full Advisory Console featuring live Overview
                                  KPI cards, Chart.js Trend & Source Donut charts,
                                  sortable/searchable Leads table with CSV export
                                  and slide-over Detail Panel ("View Full Report"),
                                  Incomplete Assessments reminder queue, editable
                                  Recommendations Library (8 categories), Branding
                                  & Settings (live accent color picker + wordmark
                                  style preview), and Phase 2 roadmap preview.
  7. sidebar-preview.html         Isolated Design System & Reusable Sidebar Lab.

Additional Persistent Features:
  - Architectural Theme Switcher (Classic Light, Limestone & Brass, Slate Steel)
  - Device-Responsive AI CFO Advisory Chatbot (reads live diagnostic context)
  - Fully responsive layouts verified at 375px (mobile), 768px (tablet), 1440px+


4. PROJECT FILE GUIDE
--------------------------------------------------------------------------------
Root Shared Modules & Styles:
  index.html                      Entry HTML loading Google Fonts (Inter) & app.
  styles.css                      Complete shared design system CSS tokens,
                                  light themes, buttons, cards, badges, sidebar,
                                  slide-over drawer, modals, chatbot, and print/
                                  responsive breakpoints.
  script.js                       Standalone login validation, autofill, sidebar
                                  persistence, and page-transition helper.
  assessment.js                   Standalone Quick Assessment helper module
                                  (8 categories, scoring math, localStorage sync).
  report.js                       Standalone dynamic 90-Day Roadmap & ranking
                                  generator across all 8 diagnostic pillars.
  admin.js                        Standalone Admin metrics, source attribution,
                                  incomplete queue filter, and CSV exporter.
  README.txt                      This documentation & client-proposal summary.

Application Components (src/):
  src/App.tsx                     Client-side hash router, branding/theme state,
                                  session logout handler, and persistent AI chat.
  src/lib/meridian.ts             Lead CRM schema, 8 seeded leads, CSV export,
                                  recommendations library & branding settings.
  src/lib/diagnosticData.ts       8 categories, 24 CFO questions, benchmark data,
                                  radar scoring engine, and theme persistence.
  src/components/Sidebar.tsx      Reusable fixed-left traditional-modern sidebar
                                  (240px <-> 64px collapse, tooltips, mobile drawer).
  src/components/Wordmark.tsx     Styled text-based logo wordmark (no image file).
  src/components/ThemeSwitcher.tsx Three light architectural palette toggles.
  src/components/AIChatbot.tsx    Floating / mobile-sheet CFO Assistant chatbot.
  src/components/LoginPage.tsx    Split-screen login page with Pexels hero photo.
  src/components/LeadCapturePage.tsx  Lead onboarding form with full validation.
  src/components/AssessmentStartPage.tsx  Diagnostic selection & 8-pillar grid.
  src/components/QuickAssessmentPage.tsx  One-at-a-time 24-question diagnostic.
  src/components/ReportPage.tsx   Radar chart, PDF export & booking modal.
  src/components/AdminDashboard.tsx  KPIs, charts, CRM table, Library & Settings.
  src/components/ComprehensivePlaceholder.tsx  Phase 2 88-question teaser page.
  src/components/DesignSystemPreview.tsx  Isolated sidebar & token showcase.
  src/components/AppFooter.tsx    Consistent Meridian Advisory institutional footer.
  src/components/Icons.tsx        Minimal line-style SVG icon library (no emojis).


5. PRODUCTION IMPLEMENTATION PATH (CLIENT PROPOSAL READY)
--------------------------------------------------------------------------------
Moving Meridian Advisory's Business Health Diagnostic from this interactive
frontend prototype to a secure, revenue-ready production platform would retain
the entire validated UI/UX architecture above while connecting four core cloud
services:

  - Relational Database & API (PostgreSQL + Node.js/REST or Supabase):
    Replace localStorage with encrypted, multi-tenant database tables storing
    organizations, leads, assessment responses, custom benchmarks, and editable
    recommendations with full audit trails and role-based access control (RBAC).

  - Enterprise Authentication (Auth0 / Clerk / Supabase Auth):
    Implement SSO/SAML, MFA, magic-link passwordless client onboarding, and
    secure HTTP-only session tokens protecting admin consoles and client reports.

  - Automated PDF Generation & Transactional Email (Resend / Postmark + Server PDF):
    Generate branded executive PDF scorecards server-side upon diagnostic
    completion and deliver automated report emails, incomplete-assessment reminder
    sequences, and partner alerts using the configured sender identity.

  - CRM & Calendar Integration (HubSpot / Salesforce + Calendly / Google Calendar):
    Synchronize newly captured leads, diagnostic pillar scores, and attribution
    tags directly into the advisory firm's CRM pipeline in real time, and wire
    the consultation booking modal to live partner availability with automated
    calendar invites and video conferencing links.

================================================================================
Meridian Advisory Group LLC · Confidential Prototype Deliverable
================================================================================
