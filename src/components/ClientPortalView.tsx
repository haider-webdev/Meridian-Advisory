import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  IconArrowRight,
  IconClose,
  IconDownload,
  IconEdit,
  IconFileText,
  IconLock,
  IconPlus,
  IconShield,
  IconTrash,
} from './Icons';
import {
  loadBoardPackets,
  loadHistorySnapshots,
  saveBoardPackets,
  type BoardPacket,
} from '../lib/phase2Data';
import type { AppRoute, UserSession } from '../lib/meridian';

interface ClientPortalViewProps {
  user: UserSession;
  onNavigate: (route: AppRoute, label?: string) => void;
  onToast: (msg: string) => void;
}

export const ClientPortalView: React.FC<ClientPortalViewProps> = ({
  user,
  onNavigate,
  onToast,
}) => {
  const [packets, setPackets] = useState<BoardPacket[]>(() => loadBoardPackets());
  const history = loadHistorySnapshots();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPkt, setEditingPkt] = useState<BoardPacket | null>(null);
  const [draft, setDraft] = useState({
    title: '',
    period: 'Q2 2026',
    preparedBy: 'Margaret Vance, Managing Partner',
    pages: 12,
    highlights: '',
    sharedWith: 'Board of Directors',
  });

  const openAdd = () => {
    setEditingPkt(null);
    setDraft({
      title: '',
      period: 'Q2 2026',
      preparedBy: 'Margaret Vance, Managing Partner',
      pages: 12,
      highlights: '',
      sharedWith: 'Board of Directors',
    });
    setModalOpen(true);
  };

  const openEdit = (p: BoardPacket) => {
    setEditingPkt(p);
    setDraft({
      title: p.title,
      period: p.period,
      preparedBy: p.preparedBy,
      pages: p.pages,
      highlights: p.highlights,
      sharedWith: p.sharedWith,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) return;
    if (editingPkt) {
      const next = packets.map((p) =>
        p.id === editingPkt.id ? { ...p, ...draft, title: draft.title.trim() } : p
      );
      setPackets(next);
      saveBoardPackets(next);
      onToast(`Updated board packet "${draft.title.trim()}".`);
    } else {
      const created: BoardPacket = {
        id: `BP-${Date.now().toString().slice(-4)}`,
        title: draft.title.trim(),
        period: draft.period.trim(),
        preparedBy: draft.preparedBy.trim(),
        date: new Date().toISOString().slice(0, 10),
        pages: Number(draft.pages) || 10,
        highlights: draft.highlights.trim() || 'Executive summary attached.',
        sharedWith: draft.sharedWith.trim() || 'Board of Directors',
      };
      const next = [created, ...packets];
      setPackets(next);
      saveBoardPackets(next);
      onToast(`Added board packet "${created.title}".`);
    }
    setModalOpen(false);
  };

  const handleDelete = (id: string) => {
    const next = packets.filter((p) => p.id !== id);
    setPackets(next);
    saveBoardPackets(next);
    onToast('Board packet removed.');
  };

  const handleDownloadPacket = (pkt: BoardPacket) => {
    setDownloadingId(pkt.id);
    try {
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'letter' });
      const w = pdf.internal.pageSize.getWidth();
      pdf.setFillColor(11, 19, 34);
      pdf.rect(0, 0, w, 92, 'F');
      pdf.setTextColor(255, 255, 255);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(17);
      pdf.text('MERIDIAN ADVISORY · BOARD PACKET', 44, 42);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(11);
      pdf.text(`${pkt.title}  |  ${pkt.period}`, 44, 65);
      pdf.setTextColor(15, 23, 42);
      pdf.setFontSize(10.5);
      const body = pdf.splitTextToSize(
        `Prepared by: ${pkt.preparedBy}\nDate: ${pkt.date}\nShared With: ${pkt.sharedWith}\nOwner: ${user.name} (${user.email})\n\nHighlights:\n${pkt.highlights}`,
        w - 88
      );
      pdf.text(body, 44, 130);
      pdf.save(`${pkt.id}-Meridian-Board-Packet.pdf`);
      onToast(`Downloaded "${pkt.title}".`);
    } finally {
      window.setTimeout(() => setDownloadingId(null), 300);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <section className="ma-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 font-bold text-white" style={{ background: 'var(--ma-sidebar-bg)' }}>
            {user.initials}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 mb-1">
              <span className="ma-badge ma-badge-teal inline-flex items-center gap-1"><IconShield size={11} />Verified Owner</span>
              <span className="ma-badge ma-badge-navy inline-flex items-center gap-1"><IconLock size={10} />MFA Ready</span>
            </div>
            <h2 className="text-[17px] font-bold m-0 truncate">{user.name} — Client Portal</h2>
            <p className="text-[12.5px] m-0" style={{ color: 'var(--ma-ink-secondary)' }}>{user.title} · {user.email}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onNavigate('report.html', 'Opening Report…')} className="ma-btn ma-btn-secondary ma-btn-sm">
            <IconFileText size={13} /><span>Latest Report</span>
          </button>
          <button type="button" onClick={openAdd} className="ma-btn ma-btn-primary ma-btn-sm">
            <IconPlus size={14} /><span>Add Packet</span>
          </button>
        </div>
      </section>

      <section className="ma-card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[16px] font-bold m-0">Board Packets Vault (CRUD)</h3>
          <span className="ma-badge ma-badge-neutral ma-tabular">{packets.length} files</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {packets.map((pkt) => (
            <article key={pkt.id} className="p-4 rounded-xl border flex flex-col justify-between gap-3" style={{ backgroundColor: 'var(--ma-bg-canvas)', borderColor: 'var(--ma-border-light)' }}>
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="ma-badge ma-badge-navy ma-tabular">{pkt.period}</span>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => openEdit(pkt)} className="ma-btn ma-btn-ghost ma-btn-sm" style={{ padding: '4px 6px' }} aria-label="Edit packet"><IconEdit size={13} /></button>
                    <button type="button" onClick={() => handleDelete(pkt.id)} className="ma-btn ma-btn-ghost ma-btn-sm" style={{ padding: '4px 6px', color: 'var(--ma-danger-ink)' }} aria-label="Delete packet"><IconTrash size={13} /></button>
                  </div>
                </div>
                <h4 className="text-[14.5px] font-bold m-0 mb-1.5">{pkt.title}</h4>
                <p className="text-[12.5px] m-0 mb-2" style={{ color: 'var(--ma-ink-secondary)', lineHeight: 1.45 }}>{pkt.highlights}</p>
                <div className="text-[11px]" style={{ color: 'var(--ma-ink-muted)' }}>{pkt.pages} pages · {pkt.sharedWith}</div>
              </div>
              <button type="button" disabled={downloadingId === pkt.id} onClick={() => handleDownloadPacket(pkt)} className="ma-btn ma-btn-secondary ma-btn-sm ma-btn-block">
                <IconDownload size={13} /><span>{downloadingId === pkt.id ? 'Exporting…' : 'Download PDF'}</span>
              </button>
            </article>
          ))}
        </div>
      </section>

      <section className="ma-card">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[15.5px] font-bold m-0">Diagnostic Archive</h3>
          <button type="button" onClick={() => onNavigate('history.html', 'Opening History…')} className="ma-btn ma-btn-ghost ma-btn-sm">
            <span>Compare</span><IconArrowRight size={13} />
          </button>
        </div>
        <div className="flex flex-col gap-2">
          {history.map((snap) => (
            <div key={snap.id} className="p-3 rounded-xl border flex items-center justify-between gap-3" style={{ backgroundColor: 'var(--ma-bg-surface)', borderColor: 'var(--ma-border-light)' }}>
              <div className="min-w-0">
                <div className="font-semibold text-[13.5px] truncate">{snap.quarterLabel} Diagnostic</div>
                <div className="text-[11.5px] truncate" style={{ color: 'var(--ma-ink-muted)' }}>{snap.date}</div>
              </div>
              <span className="ma-badge ma-badge-teal ma-tabular">{snap.overallScore}/100</span>
            </div>
          ))}
        </div>
      </section>

      {modalOpen && (
        <div className="ma-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setModalOpen(false)}>
          <form onSubmit={handleSave} className="ma-modal-dialog flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-bold m-0">{editingPkt ? 'Edit Board Packet' : 'Add Board Packet'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="ma-btn ma-btn-ghost ma-btn-sm" style={{ padding: '6px' }}><IconClose size={18} /></button>
            </div>
            <div className="ma-field"><label className="ma-label" htmlFor="bp-t">Title *</label><input id="bp-t" className="ma-input" required value={draft.title} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="ma-field"><label className="ma-label" htmlFor="bp-p">Period</label><input id="bp-p" className="ma-input" value={draft.period} onChange={(e) => setDraft((d) => ({ ...d, period: e.target.value }))} /></div>
              <div className="ma-field"><label className="ma-label" htmlFor="bp-pg">Pages</label><input id="bp-pg" type="number" className="ma-input ma-tabular" value={draft.pages} onChange={(e) => setDraft((d) => ({ ...d, pages: Number(e.target.value) }))} /></div>
            </div>
            <div className="ma-field"><label className="ma-label" htmlFor="bp-sh">Shared With</label><input id="bp-sh" className="ma-input" value={draft.sharedWith} onChange={(e) => setDraft((d) => ({ ...d, sharedWith: e.target.value }))} /></div>
            <div className="ma-field"><label className="ma-label" htmlFor="bp-hl">Executive Highlights</label><textarea id="bp-hl" className="ma-textarea" value={draft.highlights} onChange={(e) => setDraft((d) => ({ ...d, highlights: e.target.value }))} /></div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="ma-btn ma-btn-secondary">Cancel</button>
              <button type="submit" className="ma-btn ma-btn-primary">Save Packet</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
