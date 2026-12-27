import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Chart,
  RadarController,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { jsPDF } from 'jspdf';
import { Sidebar } from './Sidebar';
import { CategoryIcon } from './CategoryIcon';
import { ThemeSwitcher } from './ThemeSwitcher';
import { AppFooter } from './AppFooter';
import { routeForClientNav } from './ClientWorkspaceShell';
import {
  IconArrowRight,
  IconCalendar,
  IconCheck,
  IconCheckCircle,
  IconChevronLeft,
  IconClose,
  IconDownload,
  IconMail,
  IconAlertTriangle,
} from './Icons';
import {
  DIAGNOSTIC_CATEGORIES,
  buildCompletedReport,
  loadCompletedReport,
  saveCompletedReport,
  type CompletedReportData,
  type ThemeId,
} from '../lib/diagnosticData';
import {
  getActiveLeadId,
  getViewingLeadReportId,
  loadLeads,
  saveLeads,
  setViewingLeadReportId,
  type AppRoute,
  type BrandSettings,
  type ClientNavId,
  type LeadRecord,
  type UserSession,
} from '../lib/meridian';

Chart.register(
  RadarController,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

interface ReportPageProps {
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
  branding?: BrandSettings;
}

const SAMPLE_SET_A: Record<string, number> = {
  q1: 8, q2: 8, q3: 9,   // Strategy ~83
  q4: 7, q5: 7, q6: 8,   // Ops ~73
  q7: 3, q8: 4, q9: 3,   // Financials ~33 (low)
  q10: 8, q11: 8, q12: 7,// Leadership ~77
  q13: 4, q14: 4, q15: 3,// Risk ~37 (low)
  q16: 7, q17: 7, q18: 6,// Sales ~67
  q19: 8, q20: 9, q21: 8,// Customer ~83
  q22: 5, q23: 4, q24: 5,// Tech ~47 (low)
};

const SAMPLE_SET_B: Record<string, number> = {
  q1: 4, q2: 5, q3: 4,   // Strategy ~43 (low)
  q4: 4, q5: 3, q6: 4,   // Ops ~37 (low)
  q7: 8, q8: 9, q9: 8,   // Financials ~83
  q10: 7, q11: 6, q12: 7,// Leadership ~67
  q13: 8, q14: 8, q15: 9,// Risk ~83
  q16: 3, q17: 4, q18: 4,// Sales ~37 (low)
  q19: 7, q20: 6, q21: 7,// Customer ~67
  q22: 8, q23: 8, q24: 7,// Tech ~77
};

const CALENDAR_DAYS = [
  { label: 'Tue', date: 'May 19' },
  { label: 'Wed', date: 'May 20' },
  { label: 'Thu', date: 'May 21' },
  { label: 'Fri', date: 'May 22' },
  { label: 'Mon', date: 'May 25' },
];

const TIME_SLOTS = [
  '9:30 AM ET',
  '11:00 AM ET',
  '1:30 PM ET',
  '3:00 PM ET',
  '4:30 PM ET',
];

export const ReportPage: React.FC<ReportPageProps> = ({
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
  const [report, setReport] = useState<CompletedReportData | null>(null);
  const [viewingLead, setViewingLead] = useState<LeadRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState(CALENDAR_DAYS[0].date);
  const [selectedSlot, setSelectedSlot] = useState(TIME_SLOTS[1]);
  const [bookingConfirmed, setBookingConfirmed] = useState(false);
  const [calendarAdded, setCalendarAdded] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstanceRef = useRef<Chart | null>(null);

  useEffect(() => {
    const leadId = getViewingLeadReportId();
    if (leadId) {
      const found = loadLeads().find((l) => l.id === leadId) || null;
      if (found) {
        setViewingLead(found);
        if (found.storedReport) {
          setReport(found.storedReport);
          return;
        }
      }
    }
    const existing = loadCompletedReport();
    if (existing) {
      setReport(existing);
    }
  }, []);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3200);
  };

  const loadSampleProfile = (answers: Record<string, number>, label: string) => {
    const generated = buildCompletedReport(answers);
    saveCompletedReport(generated);
    setReport(generated);
    flashNotice(`Loaded ${label} — charts, strengths, and 90-day roadmap updated.`);
  };

  // Compute sorted strengths, priority areas, and dynamic 90-day roadmap
  const { strengths, priorities, roadmapPhases } = useMemo(() => {
    if (!report) {
      return { strengths: [], priorities: [], roadmapPhases: [] };
    }
    const sortedDesc = [...report.categoryScores].sort(
      (a, b) => b.scoreOutOf100 - a.scoreOutOf100
    );
    const sortedAsc = [...report.categoryScores].sort(
      (a, b) => a.scoreOutOf100 - b.scoreOutOf100
    );

    const top3 = sortedDesc.slice(0, 3);
    const bottom3 = sortedAsc.slice(0, 3);

    const getMeta = (id: string) =>
      DIAGNOSTIC_CATEGORIES.find((c) => c.id === id) || DIAGNOSTIC_CATEGORIES[0];

    const phases = [
      {
        title: 'Days 1–30',
        subtitle: 'Stabilize & Gain Visibility',
        badge: 'Phase 1 · Immediate',
        items: bottom3.map((cat) => ({
          category: cat.name,
          score: cat.scoreOutOf100,
          text: getMeta(cat.id).actions.phase1,
        })),
      },
      {
        title: 'Days 31–60',
        subtitle: 'Standardize Controls & Cadence',
        badge: 'Phase 2 · Execution',
        items: bottom3.map((cat) => ({
          category: cat.name,
          score: cat.scoreOutOf100,
          text: getMeta(cat.id).actions.phase2,
        })),
      },
      {
        title: 'Days 61–90',
        subtitle: 'Scale & Institutionalize',
        badge: 'Phase 3 · Optimization',
        items: bottom3.map((cat) => ({
          category: cat.name,
          score: cat.scoreOutOf100,
          text: getMeta(cat.id).actions.phase3,
        })),
      },
    ];

    return { strengths: top3, priorities: bottom3, roadmapPhases: phases };
  }, [report]);

  // Render & theme-sync Chart.js Radar Chart
  useEffect(() => {
    if (!report || !canvasRef.current) return;

    const styles = getComputedStyle(document.documentElement);
    const gridColor = styles.getPropertyValue('--ma-chart-grid').trim() || 'rgba(15,33,56,0.12)';
    const tickColor = styles.getPropertyValue('--ma-chart-tick').trim() || '#475569';
    const fillColor = styles.getPropertyValue('--ma-chart-fill').trim() || 'rgba(13,122,122,0.18)';
    const strokeColor = styles.getPropertyValue('--ma-chart-stroke').trim() || '#0d7a7a';

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    chartInstanceRef.current = new Chart(ctx, {
      type: 'radar',
      data: {
        labels: report.categoryScores.map((c) => c.shortName),
        datasets: [
          {
            label: 'Your Score',
            data: report.categoryScores.map((c) => c.scoreOutOf100),
            backgroundColor: fillColor,
            borderColor: strokeColor,
            borderWidth: 2.5,
            pointBackgroundColor: strokeColor,
            pointBorderColor: '#ffffff',
            pointBorderWidth: 1.5,
            pointRadius: 4,
            pointHoverRadius: 6,
          },
          {
            label: 'Industry Average',
            data: report.categoryScores.map((c) => c.industryBenchmark),
            backgroundColor: 'rgba(100, 116, 139, 0.08)',
            borderColor: '#64748b',
            borderWidth: 1.5,
            borderDash: [5, 4],
            pointBackgroundColor: '#64748b',
            pointRadius: 2.5,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          r: {
            beginAtZero: true,
            min: 0,
            max: 100,
            ticks: {
              stepSize: 20,
              color: tickColor,
              backdropColor: 'transparent',
              font: { family: 'Inter, sans-serif', size: 10 },
            },
            grid: { color: gridColor },
            angleLines: { color: gridColor },
            pointLabels: {
              color: tickColor,
              font: { family: 'Inter, sans-serif', size: 12, weight: 600 },
            },
          },
        },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: tickColor,
              font: { family: 'Inter, sans-serif', size: 12 },
              boxWidth: 12,
              padding: 16,
            },
          },
          tooltip: {
            backgroundColor: '#0f2138',
            titleFont: { family: 'Inter, sans-serif', size: 12 },
            bodyFont: { family: 'Inter, sans-serif', size: 12 },
            padding: 10,
          },
        },
      },
    });

    return () => {
      chartInstanceRef.current?.destroy();
    };
  }, [report, theme]);

  // Crisp Executive Vector + Radar Image PDF Export via jsPDF
  const handleDownloadPdf = async () => {
    if (!report) return;
    setExportingPdf(true);

    try {
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'letter' });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 44;

      // Page 1 Header Band
      pdf.setFillColor(15, 33, 56);
      pdf.rect(0, 0, pageW, 92, 'F');
      pdf.setTextColor(255, 255, 255);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(18);
      pdf.text('MERIDIAN ADVISORY', margin, 42);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10.5);
      pdf.setTextColor(180, 198, 218);
      pdf.text('Business Health Diagnostic — Executive Summary Report', margin, 60);
      pdf.text(
        `Prepared for: ${user.name} (${user.email})   |   Date: ${new Date(
          report.completedAt
        ).toLocaleDateString()}`,
        margin,
        77
      );

      // Overall Score Card
      let y = 122;
      pdf.setFillColor(245, 247, 250);
      pdf.setDrawColor(215, 224, 234);
      pdf.roundedRect(margin, y, pageW - margin * 2, 74, 8, 8, 'FD');

      pdf.setTextColor(15, 33, 56);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(11);
      pdf.text('OVERALL BUSINESS HEALTH SCORE', margin + 20, y + 26);
      pdf.setFontSize(28);
      pdf.text(`${report.overallScore} / 100`, margin + 20, y + 57);

      const statusColor: [number, number, number] =
        report.statusLabel === 'Good'
          ? [13, 122, 122]
          : report.statusLabel === 'Needs Attention'
          ? [180, 83, 9]
          : [185, 28, 28];

      pdf.setFillColor(statusColor[0], statusColor[1], statusColor[2]);
      pdf.roundedRect(pageW - margin - 150, y + 22, 130, 30, 6, 6, 'F');
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(12);
      pdf.text(report.statusLabel.toUpperCase(), pageW - margin - 85, y + 41, {
        align: 'center',
      });

      y += 98;

      // Embed Chart.js Radar Canvas Image
      if (canvasRef.current) {
        const imgData = canvasRef.current.toDataURL('image/png', 1.0);
        pdf.setTextColor(15, 33, 56);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(13);
        pdf.text('8-Pillar Performance vs. Industry Benchmark', margin, y);
        y += 12;
        pdf.addImage(imgData, 'PNG', margin + 20, y, 250, 220);

        // Category Score Bars next to Radar Chart
        const barX = margin + 290;
        const barW = pageW - margin - barX;
        let barY = y + 18;
        report.categoryScores.forEach((cat) => {
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(9.5);
          pdf.setTextColor(30, 41, 59);
          pdf.text(cat.shortName, barX, barY);
          pdf.setFont('helvetica', 'normal');
          pdf.text(`${cat.scoreOutOf100}/100`, barX + barW, barY, {
            align: 'right',
          });
          pdf.setFillColor(226, 232, 240);
          pdf.rect(barX, barY + 4, barW, 6, 'F');
          if (cat.scoreOutOf100 >= 75) pdf.setFillColor(13, 122, 122);
          else if (cat.scoreOutOf100 >= 50) pdf.setFillColor(180, 83, 9);
          else pdf.setFillColor(185, 28, 28);
          pdf.rect(barX, barY + 4, (barW * cat.scoreOutOf100) / 100, 6, 'F');
          barY += 25;
        });

        y += 248;
      }

      // Strengths & Priority Areas
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(12);
      pdf.setTextColor(13, 122, 122);
      pdf.text('Top Strengths', margin, y);
      pdf.setTextColor(185, 28, 28);
      pdf.text('Priority Areas to Improve', margin + 275, y);
      y += 18;

      pdf.setFontSize(10);
      pdf.setTextColor(30, 41, 59);
      strengths.forEach((s, idx) => {
        pdf.setFont('helvetica', 'bold');
        pdf.text(`• ${s.name}: ${s.scoreOutOf100}/100`, margin, y + idx * 18);
      });
      priorities.forEach((p, idx) => {
        pdf.setFont('helvetica', 'bold');
        pdf.text(`• ${p.name}: ${p.scoreOutOf100}/100`, margin + 275, y + idx * 18);
      });

      // Page 2: Dynamic 90-Day Roadmap
      pdf.addPage();
      pdf.setFillColor(15, 33, 56);
      pdf.rect(0, 0, pageW, 56, 'F');
      pdf.setTextColor(255, 255, 255);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(14);
      pdf.text('90-Day Improvement Roadmap (Tailored to Lowest-Scoring Pillars)', margin, 34);

      let ry = 88;
      roadmapPhases.forEach((phase) => {
        pdf.setFillColor(245, 247, 250);
        pdf.setDrawColor(215, 224, 234);
        pdf.roundedRect(margin, ry, pageW - margin * 2, 178, 6, 6, 'FD');

        pdf.setTextColor(15, 33, 56);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(13);
        pdf.text(`${phase.title} — ${phase.subtitle}`, margin + 16, ry + 26);

        let itemY = ry + 50;
        phase.items.forEach((item) => {
          pdf.setTextColor(13, 122, 122);
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(10);
          pdf.text(`${item.category} (${item.score}/100)`, margin + 16, itemY);
          pdf.setTextColor(51, 65, 85);
          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(9.5);
          const wrapped = pdf.splitTextToSize(item.text, pageW - margin * 2 - 36);
          pdf.text(wrapped, margin + 16, itemY + 13);
          itemY += 13 + wrapped.length * 12 + 8;
        });

        ry += 200;
      });

      // Footer
      pdf.setFontSize(9);
      pdf.setTextColor(100, 116, 139);
      pdf.text(
        'Meridian Advisory Group LLC · Confidential Executive Diagnostic Report',
        margin,
        pageH - 28
      );

      pdf.save(`Meridian-Business-Health-Report-${report.overallScore}.pdf`);
      flashNotice('PDF report downloaded successfully.');
    } catch (err) {
      console.error(err);
      flashNotice('Could not export PDF. Please try again.');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleSidebarSelect = (id: string) => {
    const navId = id as ClientNavId;
    if (navId === 'my-results' || navId === 'resources') return;
    if (navId === 'schedule-consultation') {
      setBookingConfirmed(false);
      setCalendarAdded(false);
      setModalOpen(true);
      return;
    }
    onNavigate(routeForClientNav(navId), 'Opening workspace…');
  };

  const statusBadgeClass =
    report?.statusLabel === 'Good'
      ? 'ma-badge-teal'
      : report?.statusLabel === 'Needs Attention'
      ? 'ma-badge-amber'
      : 'ma-badge-red';

  const statusHexColor =
    report?.statusLabel === 'Good'
      ? 'var(--ma-accent)'
      : report?.statusLabel === 'Needs Attention'
      ? '#b45309'
      : '#b91c1c';

  return (
    <div className="ma-app-shell">
      <Sidebar
        role="client"
        activeId="my-results"
        onSelect={handleSidebarSelect}
        user={user}
        collapsed={collapsed}
        onToggleCollapse={onToggleCollapse}
        mobileOpen={mobileOpen}
        onOpenMobile={onOpenMobile}
        onCloseMobile={onCloseMobile}
        onLogout={onLogout}
        logoText={branding?.logoText}
        logoStyle={branding?.logoStyle}
      />

      <main className={`ma-main ${collapsed ? 'is-sidebar-collapsed' : ''}`}>
        {/* Top Report Bar */}
        <header className="ma-page-header px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-0.5">
              <span className="ma-badge ma-badge-teal">report.html</span>
              <span style={{ fontSize: '12px', color: 'var(--ma-ink-muted)' }}>
                Executive Diagnostic Report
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
              Business Health Score &amp; Roadmap
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ThemeSwitcher theme={theme} onChange={onThemeChange} />
            {report && (
              <>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={exportingPdf}
                  className="ma-btn ma-btn-secondary ma-btn-sm"
                >
                  <IconDownload size={14} />
                  <span>{exportingPdf ? 'Generating PDF…' : 'Download PDF Report'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBookingConfirmed(false);
                    setCalendarAdded(false);
                    setModalOpen(true);
                  }}
                  className="ma-btn ma-btn-primary ma-btn-sm"
                >
                  <IconCalendar size={14} />
                  <span>Schedule a Consultation</span>
                </button>
              </>
            )}
          </div>
        </header>

        <div className="ma-content-pad ma-fade-in">
          {viewingLead && (
            <div
              className="ma-alert ma-alert-info mb-5 max-w-6xl mx-auto flex-wrap items-center justify-between gap-3"
              role="status"
            >
              <span>
                <strong>Admin Report Preview:</strong> Viewing stored diagnostic results for{' '}
                <strong>{viewingLead.company}</strong> ({viewingLead.name}).
              </span>
              <button
                type="button"
                onClick={() => {
                  setViewingLeadReportId(null);
                  onNavigate('admin-dashboard.html', 'Returning to Admin Dashboard…');
                }}
                className="ma-btn ma-btn-secondary ma-btn-sm"
              >
                <IconChevronLeft size={14} />
                <span>Back to Admin Dashboard</span>
              </button>
            </div>
          )}

          {notice && (
            <div className="ma-alert ma-alert-success mb-5 max-w-6xl mx-auto" role="status">
              <IconCheckCircle size={16} style={{ shrink: 0, marginTop: 2 } as React.CSSProperties} />
              <span>{notice}</span>
            </div>
          )}

          {/* Empty State if no assessment completed yet */}
          {!report ? (
            <div className="max-w-3xl mx-auto ma-card flex flex-col gap-5 text-center py-12">
              <div className="mx-auto ma-css-icon">
                <IconAlertTriangle size={22} />
              </div>
              <div>
                <h2 style={{ fontSize: '20px', fontWeight: 700, margin: '0 0 8px' }}>
                  No Completed Assessment Found Yet
                </h2>
                <p
                  style={{
                    fontSize: '14px',
                    color: 'var(--ma-ink-secondary)',
                    margin: '0 auto',
                    maxWidth: '480px',
                    lineHeight: 1.55,
                  }}
                >
                  Complete the 24-question Quick Assessment to generate your live
                  executive scorecard, radar chart, and dynamic 90-day improvement
                  roadmap.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('quick-assessment.html', 'Launching Quick Assessment…')
                  }
                  className="ma-btn ma-btn-primary"
                >
                  <span>Start Quick Assessment</span>
                  <IconArrowRight size={15} />
                </button>
              </div>
              <div
                className="pt-5 mt-2 border-t flex flex-wrap justify-center items-center gap-2"
                style={{ borderColor: 'var(--ma-border-light)' }}
              >
                <span style={{ fontSize: '12px', color: 'var(--ma-ink-muted)' }}>
                  Test dynamic report logic with sample score sets:
                </span>
                <button
                  type="button"
                  onClick={() => loadSampleProfile(SAMPLE_SET_A, 'Sample Set A (Cash & Risk Low)')}
                  className="ma-btn ma-btn-secondary ma-btn-sm"
                >
                  Load Set A (Low Cash/Risk)
                </button>
                <button
                  type="button"
                  onClick={() => loadSampleProfile(SAMPLE_SET_B, 'Sample Set B (Ops & Sales Low)')}
                  className="ma-btn ma-btn-secondary ma-btn-sm"
                >
                  Load Set B (Low Ops/Sales)
                </button>
              </div>
            </div>
          ) : (
            <div className="max-w-6xl mx-auto flex flex-col gap-6">
              {/* Simulated Email Confirmation Strip */}
              <div
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-lg border"
                style={{
                  backgroundColor: 'var(--ma-bg-surface)',
                  borderColor: 'var(--ma-border-light)',
                  fontSize: '12.5px',
                  color: 'var(--ma-ink-secondary)',
                }}
              >
                <span className="inline-flex items-center gap-2">
                  <IconMail size={15} style={{ color: 'var(--ma-accent)' }} />
                  <span>
                    Your report was also sent to your email:{' '}
                    <strong style={{ color: 'var(--ma-ink-primary)' }}>
                      {user.email}
                    </strong>{' '}
                    (simulated)
                  </span>
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <span style={{ fontSize: '11.5px', color: 'var(--ma-ink-muted)' }}>
                    Compare profile:
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      loadSampleProfile(SAMPLE_SET_A, 'Sample Set A (Cash & Risk Low)')
                    }
                    className="ma-btn ma-btn-ghost ma-btn-sm"
                    style={{ fontSize: '11.5px' }}
                  >
                    Test Set A
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      loadSampleProfile(SAMPLE_SET_B, 'Sample Set B (Ops & Sales Low)')
                    }
                    className="ma-btn ma-btn-ghost ma-btn-sm"
                    style={{ fontSize: '11.5px' }}
                  >
                    Test Set B
                  </button>
                </div>
              </div>

              {/* Overall Business Health Score Hero Card + Benchmark Strip */}
              <section
                className="ma-card grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
                style={{ padding: '28px' }}
              >
                <div className="lg:col-span-5 flex flex-col sm:flex-row items-start sm:items-center gap-5">
                  <div
                    className="w-28 h-28 rounded-2xl flex flex-col items-center justify-center shrink-0"
                    style={{
                      backgroundColor: 'var(--ma-navy-900)',
                      color: '#ffffff',
                      boxShadow: 'var(--ma-shadow-md)',
                    }}
                  >
                    <span
                      className="ma-tabular"
                      style={{ fontSize: '38px', fontWeight: 700, lineHeight: 1 }}
                    >
                      {report.overallScore}
                    </span>
                    <span style={{ fontSize: '11px', color: '#9fb2c7', marginTop: '4px' }}>
                      OUT OF 100
                    </span>
                  </div>

                  <div>
                    <span className={`ma-badge ${statusBadgeClass} mb-2`}>
                      {report.statusLabel}
                    </span>
                    <h2
                      style={{
                        fontSize: '20px',
                        fontWeight: 700,
                        color: 'var(--ma-ink-primary)',
                        margin: '0 0 4px',
                      }}
                    >
                      Overall Business Health Score
                    </h2>
                    <p
                      style={{
                        fontSize: '13px',
                        color: 'var(--ma-ink-secondary)',
                        margin: 0,
                        lineHeight: 1.5,
                      }}
                    >
                      Completed{' '}
                      {new Date(report.completedAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}{' '}
                      across 24 CFO diagnostic metrics.
                    </p>
                  </div>
                </div>

                {/* Benchmark Comparison Strip */}
                <div
                  className="lg:col-span-7 flex flex-col gap-3 pt-4 lg:pt-0 lg:pl-6 border-t lg:border-t-0 lg:border-l"
                  style={{ borderColor: 'var(--ma-border-light)' }}
                >
                  <div className="flex items-center justify-between">
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.07em',
                        color: 'var(--ma-ink-muted)',
                      }}
                    >
                      Peer Benchmark Comparison
                    </span>
                    <span
                      className="ma-tabular"
                      style={{
                        fontSize: '12.5px',
                        fontWeight: 600,
                        color:
                          report.overallScore >= report.industryAverageOverall
                            ? 'var(--ma-accent)'
                            : '#b45309',
                      }}
                    >
                      {report.overallScore >= report.industryAverageOverall
                        ? `+${report.overallScore - report.industryAverageOverall} pts vs. industry avg`
                        : `${report.overallScore - report.industryAverageOverall} pts vs. industry avg`}
                    </span>
                  </div>

                  {/* User Score Bar */}
                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between" style={{ fontSize: '12.5px' }}>
                      <span className="font-semibold" style={{ color: 'var(--ma-ink-primary)' }}>
                        Your Organization
                      </span>
                      <span className="ma-tabular font-bold" style={{ color: statusHexColor }}>
                        {report.overallScore} / 100
                      </span>
                    </div>
                    <div className="ma-progress-track" style={{ height: '10px' }}>
                      <div
                        className="ma-progress-fill"
                        style={{
                          width: `${report.overallScore}%`,
                          backgroundColor: statusHexColor,
                        }}
                      />
                    </div>
                  </div>

                  {/* Industry Average Bar */}
                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between" style={{ fontSize: '12.5px' }}>
                      <span style={{ color: 'var(--ma-ink-secondary)' }}>
                        Industry Peer Average ($5M–$100M rev)
                      </span>
                      <span className="ma-tabular font-semibold" style={{ color: 'var(--ma-ink-muted)' }}>
                        {report.industryAverageOverall} / 100
                      </span>
                    </div>
                    <div className="ma-progress-track" style={{ height: '10px' }}>
                      <div
                        className="ma-progress-fill"
                        style={{
                          width: `${report.industryAverageOverall}%`,
                          backgroundColor: '#64748b',
                        }}
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* Radar Chart + Horizontal Bar Breakdowns */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Chart.js Radar */}
                <section className="lg:col-span-6 ma-card flex flex-col">
                  <h3
                    style={{
                      fontSize: '16px',
                      fontWeight: 700,
                      color: 'var(--ma-ink-primary)',
                      margin: '0 0 4px',
                    }}
                  >
                    8-Pillar Radar Profile
                  </h3>
                  <p
                    style={{
                      fontSize: '12.5px',
                      color: 'var(--ma-ink-muted)',
                      margin: '0 0 14px',
                    }}
                  >
                    Visual comparison against peer benchmarks across every category.
                  </p>
                  <div
                    className="relative w-full mx-auto"
                    style={{ height: '320px', maxWidth: '460px' }}
                  >
                    <canvas ref={canvasRef} aria-label="8 category radar chart" />
                  </div>
                </section>

                {/* Horizontal Bar Breakdowns */}
                <section className="lg:col-span-6 ma-card flex flex-col justify-between">
                  <div>
                    <h3
                      style={{
                        fontSize: '16px',
                        fontWeight: 700,
                        color: 'var(--ma-ink-primary)',
                        margin: '0 0 4px',
                      }}
                    >
                      Category Score Breakdown
                    </h3>
                    <p
                      style={{
                        fontSize: '12.5px',
                        color: 'var(--ma-ink-muted)',
                        margin: '0 0 16px',
                      }}
                    >
                      Individual pillar health scores relative to industry averages.
                    </p>
                  </div>

                  <div className="flex flex-col gap-3.5">
                    {report.categoryScores.map((cat) => {
                      const barColor =
                        cat.scoreOutOf100 >= 75
                          ? 'var(--ma-accent)'
                          : cat.scoreOutOf100 >= 50
                          ? '#b45309'
                          : '#b91c1c';
                      const delta = cat.scoreOutOf100 - cat.industryBenchmark;
                      return (
                        <div key={cat.id} className="flex flex-col gap-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="inline-flex items-center gap-1.5"
                              style={{
                                fontSize: '13px',
                                fontWeight: 600,
                                color: 'var(--ma-ink-primary)',
                              }}
                            >
                              <CategoryIcon id={cat.id} size={14} />
                              <span>{cat.name}</span>
                            </span>
                            <div className="flex items-center gap-2 ma-tabular">
                              <span style={{ fontSize: '11.5px', color: 'var(--ma-ink-muted)' }}>
                                {delta >= 0 ? `+${delta}` : delta} vs avg
                              </span>
                              <span
                                style={{
                                  fontSize: '13px',
                                  fontWeight: 700,
                                  color: barColor,
                                }}
                              >
                                {cat.scoreOutOf100}
                              </span>
                            </div>
                          </div>
                          <div className="ma-progress-track" style={{ height: '8px' }}>
                            <div
                              className="ma-scorecard-row-fill"
                              style={{
                                height: '8px',
                                width: `${cat.scoreOutOf100}%`,
                                backgroundColor: barColor,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>

              {/* Strengths & Priority Areas Side-by-Side */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Strengths */}
                <section className="ma-card">
                  <div className="flex items-center justify-between mb-4">
                    <h3 style={{ fontSize: '16px', fontWeight: 700, margin: 0 }}>
                      Key Strengths
                    </h3>
                    <span className="ma-badge ma-badge-teal">Top 3 Pillars</span>
                  </div>
                  <div className="flex flex-col gap-3">
                    {strengths.map((s) => (
                      <div
                        key={s.id}
                        className="p-3.5 rounded-lg border flex items-center justify-between gap-3"
                        style={{
                          backgroundColor: 'var(--ma-bg-canvas)',
                          borderColor: 'var(--ma-border-light)',
                        }}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-8 h-8 rounded-md flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: 'var(--ma-accent-soft)',
                              color: 'var(--ma-accent)',
                            }}
                          >
                            <CategoryIcon id={s.id} size={15} />
                          </span>
                          <div>
                            <div style={{ fontSize: '14px', fontWeight: 600 }}>
                              {s.name}
                            </div>
                            <div style={{ fontSize: '11.5px', color: 'var(--ma-ink-muted)' }}>
                              Peer benchmark: {s.industryBenchmark}/100
                            </div>
                          </div>
                        </div>
                        <span className="ma-badge ma-badge-teal ma-tabular">
                          {s.scoreOutOf100}/100
                        </span>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Priority Areas to Improve */}
                <section className="ma-card">
                  <div className="flex items-center justify-between mb-4">
                    <h3 style={{ fontSize: '16px', fontWeight: 700, margin: 0 }}>
                      Priority Areas to Improve
                    </h3>
                    <span className="ma-badge ma-badge-red">Lowest 3 Pillars</span>
                  </div>
                  <div className="flex flex-col gap-3">
                    {priorities.map((p) => (
                      <div
                        key={p.id}
                        className="p-3.5 rounded-lg border flex items-center justify-between gap-3"
                        style={{
                          backgroundColor: 'var(--ma-bg-canvas)',
                          borderColor: 'var(--ma-border-light)',
                        }}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-8 h-8 rounded-md flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: 'rgba(185, 28, 28, 0.1)',
                              color: '#b91c1c',
                            }}
                          >
                            <CategoryIcon id={p.id} size={15} />
                          </span>
                          <div>
                            <div style={{ fontSize: '14px', fontWeight: 600 }}>
                              {p.name}
                            </div>
                            <div style={{ fontSize: '11.5px', color: 'var(--ma-ink-muted)' }}>
                              Peer benchmark: {p.industryBenchmark}/100
                            </div>
                          </div>
                        </div>
                        <span className="ma-badge ma-badge-red ma-tabular">
                          {p.scoreOutOf100}/100
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Dynamic 90-Day Improvement Roadmap */}
              <section aria-label="90-Day Improvement Roadmap">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                  <div>
                    <h2
                      style={{
                        fontSize: '18px',
                        fontWeight: 700,
                        color: 'var(--ma-ink-primary)',
                        margin: 0,
                      }}
                    >
                      90-Day Improvement Roadmap
                    </h2>
                    <p
                      style={{
                        fontSize: '13px',
                        color: 'var(--ma-ink-secondary)',
                        margin: '2px 0 0',
                      }}
                    >
                      Dynamically assembled from your lowest-scoring categories:{' '}
                      <strong>{priorities.map((p) => p.name).join(', ')}</strong>.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  {roadmapPhases.map((phase) => (
                    <article
                      key={phase.title}
                      className="ma-card ma-card-hover flex flex-col gap-4"
                      style={{ borderTop: '3px solid var(--ma-accent)' }}
                    >
                      <div>
                        <span className="ma-badge ma-badge-navy mb-2">
                          {phase.badge}
                        </span>
                        <h3
                          style={{
                            fontSize: '18px',
                            fontWeight: 700,
                            margin: '0 0 2px',
                          }}
                        >
                          {phase.title}
                        </h3>
                        <div style={{ fontSize: '12.5px', color: 'var(--ma-ink-muted)' }}>
                          {phase.subtitle}
                        </div>
                      </div>

                      <ul className="flex flex-col gap-3 m-0 p-0 list-none">
                        {phase.items.map((item) => (
                          <li
                            key={`${phase.title}-${item.category}`}
                            className="p-3 rounded-lg border"
                            style={{
                              backgroundColor: 'var(--ma-bg-canvas)',
                              borderColor: 'var(--ma-border-light)',
                            }}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span
                                style={{
                                  fontSize: '11.5px',
                                  fontWeight: 700,
                                  color: 'var(--ma-accent)',
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.04em',
                                }}
                              >
                                {item.category}
                              </span>
                              <span
                                className="ma-tabular"
                                style={{
                                  fontSize: '11px',
                                  color: 'var(--ma-ink-muted)',
                                }}
                              >
                                {item.score}/100
                              </span>
                            </div>
                            <p
                              style={{
                                fontSize: '12.5px',
                                color: 'var(--ma-ink-primary)',
                                lineHeight: 1.5,
                                margin: 0,
                              }}
                            >
                              {item.text}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              </section>

              {/* Closing CTA Banner */}
              <section
                className="rounded-xl p-7 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5"
                style={{
                  backgroundColor: 'var(--ma-navy-900)',
                  color: '#ffffff',
                  boxShadow: 'var(--ma-shadow-md)',
                }}
              >
                <div className="max-w-xl">
                  <span
                    className="ma-badge mb-2"
                    style={{
                      backgroundColor: 'var(--ma-accent-tint-dark)',
                      color: 'var(--ma-accent-bright)',
                      borderColor: 'rgba(255,255,255,0.16)',
                    }}
                  >
                    Complimentary Executive Review
                  </span>
                  <h2
                    style={{
                      fontSize: 'clamp(1.25rem, 2.2vw, 1.65rem)',
                      fontWeight: 700,
                      margin: '0 0 6px',
                      lineHeight: 1.25,
                    }}
                  >
                    Ready to fix what’s holding your business back? Book your free
                    strategy session
                  </h2>
                  <p
                    style={{
                      fontSize: '13.5px',
                      color: 'rgba(226, 232, 240, 0.86)',
                      margin: 0,
                    }}
                  >
                    Walk through your {report.overallScore}/100 diagnostic score and
                    prioritize high-leverage cash flow and margin actions with a
                    Meridian Fractional CFO partner.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setBookingConfirmed(false);
                      setCalendarAdded(false);
                      setModalOpen(true);
                    }}
                    className="ma-btn ma-btn-primary ma-btn-lg"
                  >
                    <IconCalendar size={17} />
                    <span>Schedule a Consultation</span>
                  </button>
                </div>
              </section>
            </div>
          )}
        </div>
        <AppFooter companyName={branding?.companyName} />
      </main>

      {/* Consultation Booking Modal */}
      {modalOpen && (
        <div
          className="ma-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Schedule a Consultation"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="ma-modal-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-5">
              <div>
                <span className="ma-badge ma-badge-teal mb-1.5">
                  30-Minute CFO Strategy Call
                </span>
                <h2
                  style={{
                    fontSize: '19px',
                    fontWeight: 700,
                    color: 'var(--ma-ink-primary)',
                    margin: 0,
                  }}
                >
                  {bookingConfirmed
                    ? 'Consultation Request Confirmed'
                    : 'Schedule a Consultation'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="ma-btn ma-btn-ghost ma-btn-sm"
                style={{ padding: '6px' }}
              >
                <IconClose size={18} />
              </button>
            </div>

            {!bookingConfirmed ? (
              <div className="flex flex-col gap-5">
                <div>
                  <div className="ma-label mb-2">1. Select Preferred Day</div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {CALENDAR_DAYS.map((day) => {
                      const active = selectedDay === day.date;
                      return (
                        <button
                          key={day.date}
                          type="button"
                          onClick={() => setSelectedDay(day.date)}
                          className="p-2.5 rounded-lg text-center cursor-pointer transition-all"
                          style={{
                            border: active
                              ? '1.5px solid var(--ma-accent)'
                              : '1px solid var(--ma-border-medium)',
                            backgroundColor: active
                              ? 'var(--ma-accent-soft)'
                              : 'var(--ma-bg-surface)',
                            color: 'var(--ma-ink-primary)',
                          }}
                        >
                          <div style={{ fontSize: '11px', color: 'var(--ma-ink-muted)' }}>
                            {day.label}
                          </div>
                          <div style={{ fontSize: '12.5px', fontWeight: 700 }}>
                            {day.date}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="ma-label mb-2">2. Select Time Slot (Eastern Time)</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {TIME_SLOTS.map((slot) => {
                      const active = selectedSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setSelectedSlot(slot)}
                          className="py-2.5 px-3 rounded-lg text-center cursor-pointer transition-all ma-tabular"
                          style={{
                            border: active
                              ? '1.5px solid var(--ma-accent)'
                              : '1px solid var(--ma-border-medium)',
                            backgroundColor: active
                              ? 'var(--ma-accent)'
                              : 'var(--ma-bg-surface)',
                            color: active ? '#ffffff' : 'var(--ma-ink-primary)',
                            fontSize: '13px',
                            fontWeight: active ? 600 : 500,
                          }}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div
                  className="ma-card-subtle flex items-center justify-between"
                  style={{ fontSize: '13px' }}
                >
                  <span style={{ color: 'var(--ma-ink-secondary)' }}>
                    Advisor: <strong>Margaret Vance, Managing Partner</strong>
                  </span>
                  <span className="ma-tabular font-semibold" style={{ color: 'var(--ma-accent)' }}>
                    {selectedDay} · {selectedSlot}
                  </span>
                </div>

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="ma-btn ma-btn-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = viewingLead?.id || getActiveLeadId();
                      if (targetId) {
                        const all = loadLeads();
                        const next = all.map((l) =>
                          l.id === targetId
                            ? { ...l, status: 'Consultation Scheduled' as const }
                            : l
                        );
                        saveLeads(next);
                      }
                      setBookingConfirmed(true);
                    }}
                    className="ma-btn ma-btn-primary"
                  >
                    <span>Confirm Strategy Session</span>
                    <IconArrowRight size={15} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center text-center gap-4 py-4">
                <span
                  className="w-12 h-12 rounded-full flex items-center justify-center"
                  style={{
                    backgroundColor: 'var(--ma-accent-soft)',
                    color: 'var(--ma-accent)',
                  }}
                >
                  <IconCheckCircle size={26} />
                </span>
                <div>
                  <h3 style={{ fontSize: '17px', fontWeight: 700, margin: '0 0 6px' }}>
                    Session Reserved for {selectedDay} at {selectedSlot}
                  </h3>
                  <p
                    style={{
                      fontSize: '13.5px',
                      color: 'var(--ma-ink-secondary)',
                      margin: 0,
                      lineHeight: 1.5,
                    }}
                  >
                    A calendar invite and pre-read agenda (referencing your{' '}
                    {report?.overallScore}/100 diagnostic score) have been queued
                    for <strong>{user.email}</strong> (UI prototype).
                  </p>
                </div>

                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setCalendarAdded(true)}
                    className={`ma-btn ${
                      calendarAdded ? 'ma-btn-secondary' : 'ma-btn-primary'
                    }`}
                  >
                    {calendarAdded ? <IconCheck size={15} /> : <IconCalendar size={15} />}
                    <span>
                      {calendarAdded ? 'Added to Calendar' : 'Add to Calendar'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="ma-btn ma-btn-ghost"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
