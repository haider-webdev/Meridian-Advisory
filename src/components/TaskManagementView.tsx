import React, { useMemo, useState } from 'react';
import { CategoryIcon } from './CategoryIcon';
import {
  IconCheck,
  IconClose,
  IconEdit,
  IconPlus,
  IconTrash,
} from './Icons';
import {
  loadTasks,
  saveTasks,
  type RoadmapTask,
  type TaskPhase,
  type TaskPriority,
  type TaskStatus,
} from '../lib/phase2Data';
import {
  DIAGNOSTIC_CATEGORIES,
  type CategoryId,
} from '../lib/diagnosticData';

interface TaskManagementViewProps {
  onToast: (msg: string) => void;
}

const PHASES: TaskPhase[] = ['Days 1–30', 'Days 31–60', 'Days 61–90'];
const STATUS_CYCLE: Record<TaskStatus, TaskStatus> = {
  'Not Started': 'In Progress',
  'In Progress': 'Completed',
  Completed: 'Not Started',
};
const STATUS_BADGE: Record<TaskStatus, string> = {
  'Not Started': 'ma-badge-neutral',
  'In Progress': 'ma-badge-blue',
  Completed: 'ma-badge-teal',
};
const PRIORITY_BADGE: Record<TaskPriority, string> = {
  High: 'ma-badge-red',
  Medium: 'ma-badge-amber',
  Low: 'ma-badge-neutral',
};

export const TaskManagementView: React.FC<TaskManagementViewProps> = ({
  onToast,
}) => {
  const [tasks, setTasks] = useState<RoadmapTask[]>(() => loadTasks());
  const [phaseFilter, setPhaseFilter] = useState<'All' | TaskPhase>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | TaskStatus>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<RoadmapTask | null>(null);

  const [draft, setDraft] = useState({
    title: '',
    categoryId: 'financial' as CategoryId,
    phase: 'Days 1–30' as TaskPhase,
    owner: 'Margaret Vance',
    dueDate: '2026-06-30',
    priority: 'High' as TaskPriority,
    status: 'Not Started' as TaskStatus,
    notes: '',
  });

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === 'Completed').length;
    const inProgress = tasks.filter((t) => t.status === 'In Progress').length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, inProgress, pct };
  }, [tasks]);

  const filteredTasks = useMemo(
    () =>
      tasks.filter((t) => {
        if (phaseFilter !== 'All' && t.phase !== phaseFilter) return false;
        if (statusFilter !== 'All' && t.status !== statusFilter) return false;
        return true;
      }),
    [tasks, phaseFilter, statusFilter]
  );

  const handleCycleStatus = (task: RoadmapTask) => {
    const nextStatus = STATUS_CYCLE[task.status];
    const updated = tasks.map((t) =>
      t.id === task.id ? { ...t, status: nextStatus } : t
    );
    setTasks(updated);
    saveTasks(updated);
    onToast(`Moved "${task.title}" to ${nextStatus}.`);
  };

  const handleDelete = (id: string) => {
    const updated = tasks.filter((t) => t.id !== id);
    setTasks(updated);
    saveTasks(updated);
    onToast('Action item deleted.');
  };

  const openAdd = () => {
    setEditingTask(null);
    setDraft({
      title: '',
      categoryId: 'financial',
      phase: 'Days 1–30',
      owner: 'Margaret Vance',
      dueDate: '2026-06-30',
      priority: 'High',
      status: 'Not Started',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (task: RoadmapTask) => {
    setEditingTask(task);
    setDraft({
      title: task.title,
      categoryId: task.categoryId,
      phase: task.phase,
      owner: task.owner,
      dueDate: task.dueDate,
      priority: task.priority,
      status: task.status,
      notes: task.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) return;
    if (editingTask) {
      const updated = tasks.map((t) =>
        t.id === editingTask.id
          ? {
              ...t,
              title: draft.title.trim(),
              categoryId: draft.categoryId,
              phase: draft.phase,
              owner: draft.owner.trim() || 'Executive Team',
              dueDate: draft.dueDate,
              priority: draft.priority,
              status: draft.status,
              notes: draft.notes.trim() || undefined,
            }
          : t
      );
      setTasks(updated);
      saveTasks(updated);
      onToast(`Updated task "${draft.title.trim()}".`);
    } else {
      const item: RoadmapTask = {
        id: `TSK-${Math.floor(200 + Math.random() * 799)}`,
        title: draft.title.trim(),
        categoryId: draft.categoryId,
        phase: draft.phase,
        owner: draft.owner.trim() || 'Executive Team',
        dueDate: draft.dueDate,
        priority: draft.priority,
        status: draft.status,
        notes: draft.notes.trim() || undefined,
      };
      const updated = [item, ...tasks];
      setTasks(updated);
      saveTasks(updated);
      onToast(`Added "${item.title}" to ${item.phase}.`);
    }
    setModalOpen(false);
  };

  return (
    <div className="flex flex-col gap-5">
      <section className="ma-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex-1 max-w-xl">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="ma-badge ma-badge-teal">Full CRUD Plan</span>
            <span className="ma-tabular text-[12px] font-semibold" style={{ color: 'var(--ma-ink-muted)' }}>
              {stats.completed}/{stats.total} done · {stats.inProgress} active
            </span>
          </div>
          <h2 className="text-[17px] font-bold m-0 mb-2">90-Day Action-Item Tracker</h2>
          <div className="flex items-center gap-3">
            <div className="ma-progress-track" style={{ height: '9px' }}>
              <div className="ma-progress-fill" style={{ width: `${stats.pct}%` }} />
            </div>
            <span className="ma-tabular font-bold text-[14px]" style={{ color: 'var(--ma-accent)' }}>{stats.pct}%</span>
          </div>
        </div>
        <button type="button" onClick={openAdd} className="ma-btn ma-btn-primary">
          <IconPlus size={15} /><span>Add Action Item</span>
        </button>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="ma-ai-pill-bar no-scrollbar">
          {(['All', ...PHASES] as const).map((phase) => (
            <button key={phase} type="button" onClick={() => setPhaseFilter(phase)} className={`ma-btn ma-btn-sm ${phaseFilter === phase ? 'ma-btn-navy' : 'ma-btn-secondary'}`}>
              {phase}
            </button>
          ))}
        </div>
        <select className="ma-select w-full sm:w-44" style={{ height: '38px', fontSize: '12.5px' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'All' | TaskStatus)}>
          <option value="All">All Statuses</option>
          <option value="Not Started">Not Started</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {PHASES.filter((p) => phaseFilter === 'All' || phaseFilter === p).map((phase) => {
          const items = filteredTasks.filter((t) => t.phase === phase);
          return (
            <section key={phase} className="ma-card flex flex-col gap-3" style={{ borderTop: '3px solid var(--ma-accent)', padding: '18px' }}>
              <div className="flex items-center justify-between">
                <h3 className="text-[15.5px] font-bold m-0">{phase}</h3>
                <span className="ma-badge ma-badge-neutral ma-tabular">{items.filter((x) => x.status === 'Completed').length}/{items.length}</span>
              </div>
              {items.length === 0 ? (
                <div className="ma-card-subtle text-center py-5 text-[12.5px]" style={{ color: 'var(--ma-ink-muted)' }}>No tasks here.</div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {items.map((task) => {
                    const done = task.status === 'Completed';
                    return (
                      <article key={task.id} className="p-3.5 rounded-xl border flex flex-col gap-2" style={{ backgroundColor: done ? 'var(--ma-bg-subtle)' : 'var(--ma-bg-canvas)', borderColor: 'var(--ma-border-light)' }}>
                        <div className="flex items-start gap-2.5">
                          <button
                            type="button"
                            onClick={() => handleCycleStatus(task)}
                            aria-label={`Toggle status for ${task.title}`}
                            className="mt-0.5 w-5 h-5 rounded-md flex items-center justify-center shrink-0 cursor-pointer"
                            style={{ border: done ? '1.5px solid var(--ma-accent)' : '1.5px solid var(--ma-border-medium)', backgroundColor: done ? 'var(--ma-accent)' : 'var(--ma-bg-surface)', color: '#fff' }}
                          >
                            {done && <IconCheck size={12} />}
                          </button>
                          <div className="flex-1 min-w-0">
                            <div className="text-[13.5px] font-semibold" style={{ textDecoration: done ? 'line-through' : 'none', color: done ? 'var(--ma-ink-muted)' : 'var(--ma-ink-primary)' }}>{task.title}</div>
                            {task.notes && <div className="text-[11.5px] mt-1" style={{ color: 'var(--ma-ink-muted)' }}>{task.notes}</div>}
                            <div className="flex flex-wrap items-center gap-1.5 mt-2">
                              <span className={`ma-badge ${STATUS_BADGE[task.status]}`} style={{ fontSize: '10px', padding: '1px 7px' }}>{task.status}</span>
                              <span className={`ma-badge ${PRIORITY_BADGE[task.priority]}`} style={{ fontSize: '10px', padding: '1px 7px' }}>{task.priority}</span>
                              <span className="inline-flex items-center gap-1 text-[11px]" style={{ color: 'var(--ma-ink-muted)' }}>
                                <CategoryIcon id={task.categoryId} size={11} />
                                {DIAGNOSTIC_CATEGORIES.find((c) => c.id === task.categoryId)?.shortName}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t text-[11.5px]" style={{ borderColor: 'var(--ma-border-light)', color: 'var(--ma-ink-muted)' }}>
                          <span><strong>{task.owner}</strong> · {task.dueDate}</span>
                          <div className="flex gap-1">
                            <button type="button" onClick={() => openEdit(task)} className="ma-btn ma-btn-ghost ma-btn-sm" style={{ padding: '4px 6px' }} aria-label={`Edit ${task.title}`}><IconEdit size={13} /></button>
                            <button type="button" onClick={() => handleDelete(task.id)} className="ma-btn ma-btn-ghost ma-btn-sm" style={{ padding: '4px 6px', color: 'var(--ma-danger-ink)' }} aria-label={`Delete ${task.title}`}><IconTrash size={13} /></button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {modalOpen && (
        <div className="ma-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setModalOpen(false)}>
          <form onSubmit={handleSave} className="ma-modal-dialog flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-bold m-0">{editingTask ? 'Edit Action Item' : 'Add Action Item'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="ma-btn ma-btn-ghost ma-btn-sm" style={{ padding: '6px' }}><IconClose size={18} /></button>
            </div>
            <div className="ma-field"><label className="ma-label" htmlFor="tk-title">Title *</label><input id="tk-title" className="ma-input" required value={draft.title} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} /></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="ma-field"><label className="ma-label" htmlFor="tk-phase">Phase</label><select id="tk-phase" className="ma-select" value={draft.phase} onChange={(e) => setDraft((d) => ({ ...d, phase: e.target.value as TaskPhase }))}>{PHASES.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="ma-field"><label className="ma-label" htmlFor="tk-cat">Category</label><select id="tk-cat" className="ma-select" value={draft.categoryId} onChange={(e) => setDraft((d) => ({ ...d, categoryId: e.target.value as CategoryId }))}>{DIAGNOSTIC_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              <div className="ma-field"><label className="ma-label" htmlFor="tk-st">Status</label><select id="tk-st" className="ma-select" value={draft.status} onChange={(e) => setDraft((d) => ({ ...d, status: e.target.value as TaskStatus }))}><option value="Not Started">Not Started</option><option value="In Progress">In Progress</option><option value="Completed">Completed</option></select></div>
              <div className="ma-field"><label className="ma-label" htmlFor="tk-pr">Priority</label><select id="tk-pr" className="ma-select" value={draft.priority} onChange={(e) => setDraft((d) => ({ ...d, priority: e.target.value as TaskPriority }))}><option value="High">High</option><option value="Medium">Medium</option><option value="Low">Low</option></select></div>
              <div className="ma-field"><label className="ma-label" htmlFor="tk-own">Owner</label><input id="tk-own" className="ma-input" value={draft.owner} onChange={(e) => setDraft((d) => ({ ...d, owner: e.target.value }))} /></div>
              <div className="ma-field"><label className="ma-label" htmlFor="tk-due">Due Date</label><input id="tk-due" type="date" className="ma-input ma-tabular" value={draft.dueDate} onChange={(e) => setDraft((d) => ({ ...d, dueDate: e.target.value }))} /></div>
            </div>
            <div className="ma-field"><label className="ma-label" htmlFor="tk-notes">Notes</label><textarea id="tk-notes" className="ma-textarea" value={draft.notes} onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))} /></div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="ma-btn ma-btn-secondary">Cancel</button>
              <button type="submit" className="ma-btn ma-btn-primary">{editingTask ? 'Save Changes' : 'Create Task'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
