import React, { useState } from 'react';
import {
  IconBell,
  IconCheck,
  IconClose,
  IconEdit,
  IconPlus,
  IconTrash,
} from './Icons';
import {
  loadCoachingRecords,
  loadReminderConfig,
  saveCoachingRecords,
  saveReminderConfig,
  type CoachingRecord,
  type QuarterlyReminderConfig,
} from '../lib/phase2Data';

interface CoachingRecordsViewProps {
  onToast: (msg: string) => void;
}

export const CoachingRecordsView: React.FC<CoachingRecordsViewProps> = ({
  onToast,
}) => {
  const [records, setRecords] = useState<CoachingRecord[]>(() =>
    loadCoachingRecords()
  );
  const [reminder, setReminder] = useState<QuarterlyReminderConfig>(() =>
    loadReminderConfig()
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRec, setEditingRec] = useState<CoachingRecord | null>(null);
  const [newCommitText, setNewCommitText] = useState<Record<string, string>>({});

  const [draft, setDraft] = useState({
    weekLabel: 'Week 21 · May 2026',
    clientAttendee: 'David Callahan, CEO',
    accountabilityScore: 9,
    summary: '',
    blocker: '',
    commitmentText: '',
  });

  const handleToggleCommitment = (recordId: string, commitId: string) => {
    const updated = records.map((r) =>
      r.id === recordId
        ? {
            ...r,
            commitments: r.commitments.map((c) =>
              c.id === commitId ? { ...c, done: !c.done } : c
            ),
          }
        : r
    );
    setRecords(updated);
    saveCoachingRecords(updated);
  };

  const handleAddCommitment = (recordId: string) => {
    const txt = (newCommitText[recordId] || '').trim();
    if (!txt) return;
    const updated = records.map((r) =>
      r.id === recordId
        ? {
            ...r,
            commitments: [
              ...r.commitments,
              {
                id: `c-${Date.now()}`,
                text: txt,
                owner: r.clientAttendee.split(',')[0] || 'Client',
                done: false,
              },
            ],
          }
        : r
    );
    setRecords(updated);
    saveCoachingRecords(updated);
    setNewCommitText((p) => ({ ...p, [recordId]: '' }));
    onToast('Commitment added.');
  };

  const handleDeleteCommitment = (recordId: string, commitId: string) => {
    const updated = records.map((r) =>
      r.id === recordId
        ? { ...r, commitments: r.commitments.filter((c) => c.id !== commitId) }
        : r
    );
    setRecords(updated);
    saveCoachingRecords(updated);
  };

  const openAdd = () => {
    setEditingRec(null);
    setDraft({
      weekLabel: 'Week 21 · May 2026',
      clientAttendee: 'David Callahan, CEO',
      accountabilityScore: 9,
      summary: '',
      blocker: '',
      commitmentText: '',
    });
    setModalOpen(true);
  };

  const openEdit = (rec: CoachingRecord) => {
    setEditingRec(rec);
    setDraft({
      weekLabel: rec.weekLabel,
      clientAttendee: rec.clientAttendee,
      accountabilityScore: rec.accountabilityScore,
      summary: rec.summary,
      blocker: rec.blocker,
      commitmentText: rec.commitments.map((c) => c.text).join('\n'),
    });
    setModalOpen(true);
  };

  const handleDeleteRecord = (id: string) => {
    const updated = records.filter((r) => r.id !== id);
    setRecords(updated);
    saveCoachingRecords(updated);
    onToast('Coaching record deleted.');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.summary.trim()) return;
    if (editingRec) {
      const updated = records.map((r) =>
        r.id === editingRec.id
          ? {
              ...r,
              weekLabel: draft.weekLabel.trim(),
              clientAttendee: draft.clientAttendee.trim(),
              accountabilityScore: Number(draft.accountabilityScore) || 8,
              summary: draft.summary.trim(),
              blocker: draft.blocker.trim() || 'None flagged.',
            }
          : r
      );
      setRecords(updated);
      saveCoachingRecords(updated);
      onToast(`Updated "${draft.weekLabel.trim()}".`);
    } else {
      const newRec: CoachingRecord = {
        id: `CHK-${Math.floor(205 + Math.random() * 500)}`,
        weekLabel: draft.weekLabel.trim() || 'Weekly Review',
        date: new Date().toISOString().slice(0, 10),
        advisor: 'Margaret Vance, CFO',
        clientAttendee: draft.clientAttendee.trim() || 'Executive Lead',
        accountabilityScore: Number(draft.accountabilityScore) || 8,
        summary: draft.summary.trim(),
        blocker: draft.blocker.trim() || 'None flagged.',
        commitments: draft.commitmentText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
          .map((text, idx) => ({
            id: `c-${Date.now()}-${idx}`,
            text,
            owner: draft.clientAttendee.split(',')[0] || 'Client',
            done: false,
          })),
      };
      const updated = [newRec, ...records];
      setRecords(updated);
      saveCoachingRecords(updated);
      onToast(`Logged ${newRec.weekLabel}.`);
    }
    setModalOpen(false);
  };

  const avgAccountability =
    records.length > 0
      ? (records.reduce((acc, r) => acc + r.accountabilityScore, 0) / records.length).toFixed(1)
      : '—';

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-7 ma-card flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="ma-badge ma-badge-teal mb-1.5">Full CRUD Check-Ins</span>
              <h2 className="text-[17px] font-bold m-0">Weekly Accountability Log</h2>
              <p className="text-[12.5px] m-0 mt-1" style={{ color: 'var(--ma-ink-secondary)' }}>
                Add, edit, or delete sessions and manage inline commitments.
              </p>
            </div>
            <button type="button" onClick={openAdd} className="ma-btn ma-btn-primary ma-btn-sm">
              <IconPlus size={14} /><span>Log Check-In</span>
            </button>
          </div>
          <div className="grid grid-cols-3 gap-3 pt-2 border-t" style={{ borderColor: 'var(--ma-border-light)' }}>
            <div><div className="text-[11px]" style={{ color: 'var(--ma-ink-muted)' }}>Sessions</div><div className="ma-tabular text-[22px] font-bold">{records.length}</div></div>
            <div><div className="text-[11px]" style={{ color: 'var(--ma-ink-muted)' }}>Avg Score</div><div className="ma-tabular text-[22px] font-bold" style={{ color: 'var(--ma-accent)' }}>{avgAccountability}/10</div></div>
            <div><div className="text-[11px]" style={{ color: 'var(--ma-ink-muted)' }}>Open Items</div><div className="ma-tabular text-[22px] font-bold">{records.reduce((s, r) => s + r.commitments.filter((c) => !c.done).length, 0)}</div></div>
          </div>
        </section>

        <section className="lg:col-span-5 ma-card flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="ma-badge ma-badge-navy inline-flex items-center gap-1"><IconBell size={11} />Quarterly Reminder</span>
              <button
                type="button"
                role="switch"
                aria-checked={reminder.enabled}
                onClick={() => {
                  const next = { ...reminder, enabled: !reminder.enabled };
                  setReminder(next);
                  saveReminderConfig(next);
                  onToast(next.enabled ? 'Auto-reminder enabled.' : 'Auto-reminder paused.');
                }}
                className={`ma-switch ${reminder.enabled ? 'is-on' : ''}`}
              >
                <span className="ma-switch-thumb" />
              </button>
            </div>
            <h3 className="text-[15px] font-bold m-0 mb-1">Next Check-In: {reminder.nextDueDate}</h3>
            <p className="text-[12.5px] m-0" style={{ color: 'var(--ma-ink-secondary)' }}>Auto-sent every {reminder.cadenceDays} days to {reminder.recipientEmail}.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              const next = { ...reminder, lastSentAt: new Date().toISOString() };
              setReminder(next);
              saveReminderConfig(next);
              onToast(`Quarterly reminder sent to ${reminder.recipientEmail}.`);
            }}
            className="ma-btn ma-btn-secondary ma-btn-sm"
          >
            Send Reminder Now
          </button>
        </section>
      </div>

      <div className="flex flex-col gap-4">
        {records.map((rec) => (
          <article key={rec.id} className="ma-card flex flex-col gap-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="ma-badge ma-badge-navy">{rec.weekLabel}</span>
                  <span className="ma-tabular text-[12px]" style={{ color: 'var(--ma-ink-muted)' }}>{rec.date}</span>
                  <span className="ma-badge ma-badge-teal ma-tabular">{rec.accountabilityScore}/10</span>
                </div>
                <h3 className="text-[15px] font-bold m-0">{rec.advisor} · {rec.clientAttendee}</h3>
              </div>
              <div className="flex gap-1.5">
                <button type="button" onClick={() => openEdit(rec)} className="ma-btn ma-btn-secondary ma-btn-sm" aria-label={`Edit ${rec.weekLabel}`}><IconEdit size={13} /></button>
                <button type="button" onClick={() => handleDeleteRecord(rec.id)} className="ma-btn ma-btn-danger ma-btn-sm" aria-label={`Delete ${rec.weekLabel}`}><IconTrash size={13} /></button>
              </div>
            </div>

            <p className="text-[13.5px] m-0" style={{ color: 'var(--ma-ink-primary)', lineHeight: 1.55 }}>{rec.summary}</p>
            <div className="p-3 rounded-lg border text-[12.5px]" style={{ backgroundColor: 'var(--ma-bg-canvas)', borderColor: 'var(--ma-border-light)' }}>
              <strong style={{ color: '#b45309' }}>Blocker: </strong>
              <span style={{ color: 'var(--ma-ink-secondary)' }}>{rec.blocker}</span>
            </div>

            <div className="flex flex-col gap-2">
              {rec.commitments.map((c) => (
                <div key={c.id} className="flex items-center gap-2 p-2.5 rounded-lg border" style={{ backgroundColor: c.done ? 'var(--ma-bg-subtle)' : 'var(--ma-bg-surface)', borderColor: 'var(--ma-border-light)' }}>
                  <button
                    type="button"
                    onClick={() => handleToggleCommitment(rec.id, c.id)}
                    className="w-4 h-4 rounded flex items-center justify-center shrink-0 cursor-pointer"
                    style={{ border: c.done ? '1.5px solid var(--ma-accent)' : '1.5px solid var(--ma-border-medium)', backgroundColor: c.done ? 'var(--ma-accent)' : 'transparent', color: '#fff' }}
                  >
                    {c.done && <IconCheck size={10} />}
                  </button>
                  <span className="flex-1 text-[13px]" style={{ textDecoration: c.done ? 'line-through' : 'none', color: c.done ? 'var(--ma-ink-muted)' : 'var(--ma-ink-primary)' }}>{c.text}</span>
                  <button type="button" onClick={() => handleDeleteCommitment(rec.id, c.id)} className="ma-btn ma-btn-ghost ma-btn-sm" style={{ padding: '2px 6px', color: 'var(--ma-danger-ink)' }} aria-label="Remove commitment">
                    <IconTrash size={12} />
                  </button>
                </div>
              ))}
              <div className="flex gap-2 mt-1">
                <input
                  className="ma-input"
                  style={{ height: '36px', fontSize: '12.5px' }}
                  placeholder="Add commitment…"
                  value={newCommitText[rec.id] || ''}
                  onChange={(e) => setNewCommitText((p) => ({ ...p, [rec.id]: e.target.value }))}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddCommitment(rec.id); } }}
                />
                <button type="button" onClick={() => handleAddCommitment(rec.id)} className="ma-btn ma-btn-secondary ma-btn-sm shrink-0">
                  <IconPlus size={13} /><span>Add</span>
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {modalOpen && (
        <div className="ma-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setModalOpen(false)}>
          <form onSubmit={handleSave} className="ma-modal-dialog flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-bold m-0">{editingRec ? 'Edit Coaching Check-In' : 'Log Weekly Check-In'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="ma-btn ma-btn-ghost ma-btn-sm" style={{ padding: '6px' }}><IconClose size={18} /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="ma-field sm:col-span-2"><label className="ma-label" htmlFor="ch-w">Week Label</label><input id="ch-w" className="ma-input" required value={draft.weekLabel} onChange={(e) => setDraft((d) => ({ ...d, weekLabel: e.target.value }))} /></div>
              <div className="ma-field"><label className="ma-label" htmlFor="ch-s">Score (1–10)</label><input id="ch-s" type="number" min={1} max={10} className="ma-input ma-tabular" value={draft.accountabilityScore} onChange={(e) => setDraft((d) => ({ ...d, accountabilityScore: Number(e.target.value) }))} /></div>
            </div>
            <div className="ma-field"><label className="ma-label" htmlFor="ch-a">Client Attendee</label><input id="ch-a" className="ma-input" value={draft.clientAttendee} onChange={(e) => setDraft((d) => ({ ...d, clientAttendee: e.target.value }))} /></div>
            <div className="ma-field"><label className="ma-label" htmlFor="ch-sum">Summary *</label><textarea id="ch-sum" className="ma-textarea" required value={draft.summary} onChange={(e) => setDraft((d) => ({ ...d, summary: e.target.value }))} /></div>
            <div className="ma-field"><label className="ma-label" htmlFor="ch-b">Blocker</label><input id="ch-b" className="ma-input" value={draft.blocker} onChange={(e) => setDraft((d) => ({ ...d, blocker: e.target.value }))} /></div>
            {!editingRec && (
              <div className="ma-field"><label className="ma-label" htmlFor="ch-c">Commitments (one per line)</label><textarea id="ch-c" className="ma-textarea" value={draft.commitmentText} onChange={(e) => setDraft((d) => ({ ...d, commitmentText: e.target.value }))} /></div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="ma-btn ma-btn-secondary">Cancel</button>
              <button type="submit" className="ma-btn ma-btn-primary">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
