import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/common/PageHeader';
import Modal from '../components/common/Modal';
import { SelectField, TextAreaField, TextField } from '../components/common/FormFields';
import { formatDateTime } from '../utils/helpers';

export default function Handovers() {
  const { handovers, staff, patients, getPatient, currentUser, addHandover, acknowledge } = useApp();
  const [open, setOpen] = useState(false);
  const [mine, setMine] = useState(false);
  const [patientId, setPatient] = useState('');
  const [ownerId, setOwner] = useState('');
  const [task, setTask] = useState('');
  const [due, setDue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const rows = handovers.filter(row => !mine || row.ownerId === currentUser?.id);
  const staffName = (id: string) => staff.find(s => s.id === id)?.name ?? id;
  async function write(action: () => Promise<void>) {
    setBusy(true); setError('');
    try { await action(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to save. Try again.'); }
    finally { setBusy(false); }
  }
  const feedback = error && <p role="alert" className="py-2 text-sm text-critical">{error}</p>;
  return <div>
    <PageHeader title="Shift handover" description="Assign the next action and track who has acknowledged it."
      actions={<button className="primary-action" onClick={() => { setOpen(true); setError(''); }}>Add handover</button>} />
    <label className="mb-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={mine} onChange={e => setMine(e.target.checked)} /> Assigned to me</label>
    {!open && feedback}
    <div className="divide-y divide-line rounded-card border border-line bg-surface shadow-panel">
      {!rows.length && <p className="p-6 text-sm text-ink-500">No handovers {mine ? 'assigned to you' : 'recorded'}.</p>}
      {rows.map(row => <article key={row.id} className="grid gap-3 p-5 lg:grid-cols-[minmax(0,1fr)_14rem]">
        <div><h2 className="font-semibold">{getPatient(row.patientId)?.name ?? row.patientId}</h2>
          <p className="my-1 whitespace-pre-wrap break-words text-sm">{row.task}</p>
          <p className="text-xs text-ink-500">From {staffName(row.createdBy)} · {formatDateTime(row.createdAt)}</p></div>
        <div className="text-sm"><p>{staffName(row.ownerId)}</p><p className="text-xs text-ink-500">Due {formatDateTime(row.dueAt)}</p>
          {row.acknowledgedAt ? <p className="mt-2 text-xs text-success">Acknowledged {formatDateTime(row.acknowledgedAt)}</p>
            : row.ownerId === currentUser?.id ? <button disabled={busy} className="mt-2 font-semibold text-brand-700" onClick={() => void write(() => acknowledge(row.id))}>Acknowledge</button>
            : <p className="mt-2 text-xs text-warning">Awaiting acknowledgment</p>}
        </div></article>)}
    </div>
    <Modal open={open} onClose={() => setOpen(false)} title="Add handover">
      <form className="space-y-4" onSubmit={e => {
        e.preventDefault();
        if (!patientId || !ownerId || !task.trim() || !due) { setError('Complete all fields.'); return; }
        void write(async () => {
          await addHandover({ patientId, ownerId, task: task.trim(), dueAt: new Date(due).toISOString() });
          setOpen(false); setTask(''); setDue(''); setPatient(''); setOwner('');
        });
      }}>
        <SelectField label="Patient" required value={patientId} onChange={setPatient} options={patients.map(p => ({value:p.id,label:p.name + ' · ' + p.id}))} />
        <SelectField label="Assign to" required value={ownerId} onChange={setOwner} options={staff.map(s => ({value:s.id,label:s.name + ' · ' + s.role}))} />
        <TextField label="Due time" type="datetime-local" required value={due} onChange={setDue} />
        <TextAreaField label="Next action" required value={task} onChange={setTask} />
        {feedback}<button className="primary-action" disabled={busy}>{busy ? 'Saving…' : 'Save handover'}</button>
      </form>
    </Modal>
  </div>;
}
