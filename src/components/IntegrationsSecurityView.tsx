import React, { useState } from 'react';
import {
  IconCheckCircle,
  IconClose,
  IconEdit,
  IconLock,
  IconPlug,
  IconPlus,
  IconRefreshCw,
  IconShield,
  IconTrash,
} from './Icons';
import {
  loadIntegrations,
  loadWorkflows,
  saveIntegrations,
  saveWorkflows,
  type AutomationWorkflow,
  type IntegrationConnector,
} from '../lib/phase2Data';

interface IntegrationsSecurityViewProps {
  onToast: (msg: string) => void;
}

const RBAC_MATRIX = [
  { capability: 'Take Diagnostics & View Own Report', owner: true, partner: true, analyst: false, board: true },
  { capability: 'Download Shared Board Packets (PDF)', owner: true, partner: true, analyst: true, board: true },
  { capability: 'CRM Leads CRUD & CSV Export', owner: false, partner: true, analyst: true, board: false },
  { capability: 'Edit Recommendations & Branding', owner: false, partner: true, analyst: false, board: false },
  { capability: 'Sync Accounting & CRM Webhooks', owner: true, partner: true, analyst: false, board: false },
  { capability: 'Run AI Forecasts & Anomaly Scans', owner: true, partner: true, analyst: true, board: false },
];

export const IntegrationsSecurityView: React.FC<IntegrationsSecurityViewProps> = ({
  onToast,
}) => {
  const [connectors, setConnectors] = useState<IntegrationConnector[]>(() => loadIntegrations());
  const [workflows, setWorkflows] = useState<AutomationWorkflow[]>(() => loadWorkflows());

  // Connector CRUD Modal
  const [intModal, setIntModal] = useState(false);
  const [editInt, setEditInt] = useState<IntegrationConnector | null>(null);
  const [intDraft, setIntDraft] = useState({
    name: '',
    category: 'Accounting' as IntegrationConnector['category'],
    description: '',
  });

  // Workflow CRUD Modal
  const [wfModal, setWfModal] = useState(false);
  const [editWf, setEditWf] = useState<AutomationWorkflow | null>(null);
  const [wfDraft, setWfDraft] = useState({
    name: '',
    trigger: '',
    channel: 'Email' as AutomationWorkflow['channel'],
  });

  const toggleConnector = (id: string) => {
    const updated = connectors.map((c) => {
      if (c.id !== id) return c;
      const nextConnected = !c.connected;
      onToast(nextConnected ? `Connected ${c.name}.` : `Disconnected ${c.name}.`);
      return {
        ...c,
        connected: nextConnected,
        lastSync: nextConnected ? 'Just now' : 'Disconnected',
        recordsSynced: nextConnected ? Math.max(c.recordsSynced, 42) : c.recordsSynced,
      };
    });
    setConnectors(updated);
    saveIntegrations(updated);
  };

  const openAddInt = () => {
    setEditInt(null);
    setIntDraft({ name: '', category: 'CRM', description: '' });
    setIntModal(true);
  };

  const openEditInt = (c: IntegrationConnector) => {
    setEditInt(c);
    setIntDraft({ name: c.name, category: c.category, description: c.description });
    setIntModal(true);
  };

  const saveInt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!intDraft.name.trim()) return;
    if (editInt) {
      const next = connectors.map((c) => (c.id === editInt.id ? { ...c, ...intDraft, name: intDraft.name.trim() } : c));
      setConnectors(next);
      saveIntegrations(next);
      onToast(`Updated ${intDraft.name.trim()}.`);
    } else {
      const created: IntegrationConnector = {
        id: `int-${Date.now().toString().slice(-4)}`,
        name: intDraft.name.trim(),
        category: intDraft.category,
        description: intDraft.description.trim() || 'Custom API connector.',
        connected: true,
        lastSync: 'Just now',
        recordsSynced: 12,
      };
      const next = [created, ...connectors];
      setConnectors(next);
      saveIntegrations(next);
      onToast(`Added connector ${created.name}.`);
    }
    setIntModal(false);
  };

  const deleteInt = (id: string) => {
    const next = connectors.filter((c) => c.id !== id);
    setConnectors(next);
    saveIntegrations(next);
    onToast('Connector deleted.');
  };

  const toggleWorkflow = (id: string) => {
    const updated = workflows.map((w) => (w.id === id ? { ...w, enabled: !w.enabled } : w));
    setWorkflows(updated);
    saveWorkflows(updated);
  };

  const testWorkflow = (wf: AutomationWorkflow) => {
    const updated = workflows.map((w) =>
      w.id === wf.id ? { ...w, runsThisMonth: w.runsThisMonth + 1, lastRunLabel: 'Just now' } : w
    );
    setWorkflows(updated);
    saveWorkflows(updated);
    onToast(`Triggered "${wf.name}" (${wf.channel}).`);
  };

  const openAddWf = () => {
    setEditWf(null);
    setWfDraft({ name: '', trigger: '', channel: 'Email' });
    setWfModal(true);
  };

  const openEditWf = (wf: AutomationWorkflow) => {
    setEditWf(wf);
    setWfDraft({ name: wf.name, trigger: wf.trigger, channel: wf.channel });
    setWfModal(true);
  };

  const saveWf = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wfDraft.name.trim() || !wfDraft.trigger.trim()) return;
    if (editWf) {
      const next = workflows.map((w) => (w.id === editWf.id ? { ...w, ...wfDraft } : w));
      setWorkflows(next);
      saveWorkflows(next);
      onToast(`Updated "${wfDraft.name.trim()}".`);
    } else {
      const created: AutomationWorkflow = {
        id: `wf-${Date.now().toString().slice(-4)}`,
        name: wfDraft.name.trim(),
        trigger: wfDraft.trigger.trim(),
        channel: wfDraft.channel,
        enabled: true,
        runsThisMonth: 0,
        lastRunLabel: 'Never',
      };
      const next = [created, ...workflows];
      setWorkflows(next);
      saveWorkflows(next);
      onToast(`Created workflow "${created.name}".`);
    }
    setWfModal(false);
  };

  const deleteWf = (id: string) => {
    const next = workflows.filter((w) => w.id !== id);
    setWorkflows(next);
    saveWorkflows(next);
    onToast('Workflow deleted.');
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Integrations CRUD */}
      <section className="ma-card">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-[16px] font-bold m-0">CRM &amp; API Integrations (CRUD)</h2>
            <p className="text-[12.5px] m-0 mt-0.5" style={{ color: 'var(--ma-ink-secondary)' }}>
              {connectors.filter((c) => c.connected).length} of {connectors.length} connected
            </p>
          </div>
          <button type="button" onClick={openAddInt} className="ma-btn ma-btn-primary ma-btn-sm">
            <IconPlus size={14} /><span>Add Integration</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {connectors.map((c) => (
            <article key={c.id} className="p-4 rounded-xl border flex flex-col justify-between gap-3" style={{ backgroundColor: 'var(--ma-bg-canvas)', borderColor: c.connected ? 'var(--ma-accent-border)' : 'var(--ma-border-light)' }}>
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="ma-badge ma-badge-navy">{c.category}</span>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => openEditInt(c)} className="ma-btn ma-btn-ghost ma-btn-sm" style={{ padding: '3px 6px' }} aria-label={`Edit ${c.name}`}><IconEdit size={12} /></button>
                    <button type="button" onClick={() => deleteInt(c.id)} className="ma-btn ma-btn-ghost ma-btn-sm" style={{ padding: '3px 6px', color: 'var(--ma-danger-ink)' }} aria-label={`Delete ${c.name}`}><IconTrash size={12} /></button>
                  </div>
                </div>
                <div className="flex items-center gap-2 mb-1">
                  <IconPlug size={15} style={{ color: 'var(--ma-accent)' }} />
                  <h3 className="text-[14px] font-bold m-0">{c.name}</h3>
                </div>
                <p className="text-[12px] m-0 mb-2" style={{ color: 'var(--ma-ink-secondary)', lineHeight: 1.45 }}>{c.description}</p>
                <div className="ma-tabular text-[11px]" style={{ color: 'var(--ma-ink-muted)' }}>{c.connected ? `Synced: ${c.lastSync}` : 'Disconnected'}</div>
              </div>
              <button type="button" onClick={() => toggleConnector(c.id)} className={`ma-btn ma-btn-sm ma-btn-block ${c.connected ? 'ma-btn-secondary' : 'ma-btn-primary'}`}>
                <IconRefreshCw size={12} /><span>{c.connected ? 'Disconnect' : 'Connect'}</span>
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* Workflows CRUD */}
      <section className="ma-card">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-[16px] font-bold m-0">Workflow &amp; Email Automations (CRUD)</h2>
          <button type="button" onClick={openAddWf} className="ma-btn ma-btn-primary ma-btn-sm">
            <IconPlus size={14} /><span>Add Workflow</span>
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          {workflows.map((wf) => (
            <div key={wf.id} className="p-3.5 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-3" style={{ backgroundColor: 'var(--ma-bg-canvas)', borderColor: 'var(--ma-border-light)' }}>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-0.5">
                  <strong className="text-[13.5px]">{wf.name}</strong>
                  <span className="ma-badge ma-badge-neutral">{wf.channel}</span>
                </div>
                <div className="text-[12px]" style={{ color: 'var(--ma-ink-secondary)' }}>{wf.trigger} · {wf.runsThisMonth} runs</div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button type="button" onClick={() => testWorkflow(wf)} className="ma-btn ma-btn-secondary ma-btn-sm">Test</button>
                <button type="button" onClick={() => openEditWf(wf)} className="ma-btn ma-btn-secondary ma-btn-sm" aria-label="Edit workflow"><IconEdit size={12} /></button>
                <button type="button" onClick={() => deleteWf(wf.id)} className="ma-btn ma-btn-danger ma-btn-sm" aria-label="Delete workflow"><IconTrash size={12} /></button>
                <button type="button" role="switch" aria-checked={wf.enabled} onClick={() => toggleWorkflow(wf.id)} className={`ma-switch ${wf.enabled ? 'is-on' : ''}`}>
                  <span className="ma-switch-thumb" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* RBAC Matrix */}
      <section className="ma-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="px-5 py-4 border-b flex flex-wrap items-center justify-between gap-2" style={{ borderColor: 'var(--ma-border-light)' }}>
          <div className="flex items-center gap-2">
            <IconShield size={16} style={{ color: 'var(--ma-accent)' }} />
            <h2 className="text-[15px] font-bold m-0">RBAC Security Matrix</h2>
          </div>
          <span className="ma-badge ma-badge-navy inline-flex items-center gap-1"><IconLock size={10} />SOC 2 Ready</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse" style={{ minWidth: '520px' }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--ma-bg-subtle)', borderBottom: '1px solid var(--ma-border-light)', fontSize: '11px', fontWeight: 700, color: 'var(--ma-ink-muted)', textTransform: 'uppercase' }}>
                <th className="py-3 px-5">Scope</th>
                <th className="py-3 px-3 text-center">Owner</th>
                <th className="py-3 px-3 text-center">Partner</th>
                <th className="py-3 px-3 text-center">Analyst</th>
                <th className="py-3 px-4 text-center">Board</th>
              </tr>
            </thead>
            <tbody>
              {RBAC_MATRIX.map((r) => (
                <tr key={r.capability} style={{ borderBottom: '1px solid var(--ma-border-light)', fontSize: '12.5px' }}>
                  <td className="py-2.5 px-5 font-medium">{r.capability}</td>
                  {[r.owner, r.partner, r.analyst, r.board].map((ok, i) => (
                    <td key={i} className="py-2.5 px-3 text-center">
                      {ok ? <IconCheckCircle size={15} style={{ color: 'var(--ma-accent)', display: 'inline' }} /> : <span style={{ color: '#cbd5e1' }}>—</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Connector Modal */}
      {intModal && (
        <div className="ma-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setIntModal(false)}>
          <form onSubmit={saveInt} className="ma-modal-dialog flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-bold m-0">{editInt ? 'Edit Integration' : 'Add Integration'}</h2>
              <button type="button" onClick={() => setIntModal(false)} className="ma-btn ma-btn-ghost ma-btn-sm" style={{ padding: '6px' }}><IconClose size={18} /></button>
            </div>
            <div className="ma-field"><label className="ma-label" htmlFor="in-n">Integration Name *</label><input id="in-n" className="ma-input" required placeholder="NetSuite ERP" value={intDraft.name} onChange={(e) => setIntDraft((d) => ({ ...d, name: e.target.value }))} /></div>
            <div className="ma-field"><label className="ma-label" htmlFor="in-c">Category</label><select id="in-c" className="ma-select" value={intDraft.category} onChange={(e) => setIntDraft((d) => ({ ...d, category: e.target.value as IntegrationConnector['category'] }))}><option value="Accounting">Accounting</option><option value="CRM">CRM</option><option value="Email">Email</option><option value="Messaging">Messaging</option><option value="Calendar">Calendar</option></select></div>
            <div className="ma-field"><label className="ma-label" htmlFor="in-d">Description</label><textarea id="in-d" className="ma-textarea" value={intDraft.description} onChange={(e) => setIntDraft((d) => ({ ...d, description: e.target.value }))} /></div>
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setIntModal(false)} className="ma-btn ma-btn-secondary">Cancel</button><button type="submit" className="ma-btn ma-btn-primary">Save</button></div>
          </form>
        </div>
      )}

      {/* Workflow Modal */}
      {wfModal && (
        <div className="ma-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setWfModal(false)}>
          <form onSubmit={saveWf} className="ma-modal-dialog flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-bold m-0">{editWf ? 'Edit Workflow' : 'Add Automation Workflow'}</h2>
              <button type="button" onClick={() => setWfModal(false)} className="ma-btn ma-btn-ghost ma-btn-sm" style={{ padding: '6px' }}><IconClose size={18} /></button>
            </div>
            <div className="ma-field"><label className="ma-label" htmlFor="wf-n">Workflow Name *</label><input id="wf-n" className="ma-input" required placeholder="Board Packet Auto-Send" value={wfDraft.name} onChange={(e) => setWfDraft((d) => ({ ...d, name: e.target.value }))} /></div>
            <div className="ma-field"><label className="ma-label" htmlFor="wf-t">Trigger Rule *</label><input id="wf-t" className="ma-input" required placeholder="Every 1st business day of month" value={wfDraft.trigger} onChange={(e) => setWfDraft((d) => ({ ...d, trigger: e.target.value }))} /></div>
            <div className="ma-field"><label className="ma-label" htmlFor="wf-c">Channel</label><select id="wf-c" className="ma-select" value={wfDraft.channel} onChange={(e) => setWfDraft((d) => ({ ...d, channel: e.target.value as AutomationWorkflow['channel'] }))}><option value="Email">Email</option><option value="Slack">Slack</option><option value="CRM Webhook">CRM Webhook</option><option value="PDF Generator">PDF Generator</option></select></div>
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setWfModal(false)} className="ma-btn ma-btn-secondary">Cancel</button><button type="submit" className="ma-btn ma-btn-primary">Save</button></div>
          </form>
        </div>
      )}
    </div>
  );
};
