import React, { useState } from 'react';
import { Sparkles, ShieldAlert, RefreshCw } from 'lucide-react';
import type { Patient, ProgressEntry, AIWorkflowAssessment } from '../../types';
import { useApp } from '../../context/AppContext';
import Badge from '../common/Badge';
import { priorityTone, formatDateTime } from '../../utils/helpers';

export default function AIWorkflowPanel({
  patient,
  progress,
}: {
  patient: Patient;
  progress: ProgressEntry[];
}) {
  const [assessment, setAssessment] = useState<AIWorkflowAssessment | null>(null);
  const [running, setRunning] = useState(false);

  const { api } = useApp();
  const [error, setError] = useState('');
  const runAssessment = async () => {
    setRunning(true); setError('');
    try { setAssessment(await api<AIWorkflowAssessment>('/ai/workflow-assessment/' + patient.id)); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to load assessment.'); }
    finally { setRunning(false); }
  };

  return (
    <div className="rounded-card border border-brand-500/30 bg-brand-50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-brand-900">
          <Sparkles size={16} />
          AI-Assisted Patient Support
        </h3>
        <button
          onClick={runAssessment}
          disabled={running}
          className="flex items-center gap-1.5 rounded-md border border-brand-500/40 bg-surface px-3 py-1.5 text-xs font-medium text-brand-800 hover:bg-brand-100 disabled:opacity-60"
        >
          <RefreshCw size={13} className={running ? 'animate-spin' : ''} />
          {assessment ? 'Re-run Assessment' : 'Run AI Workflow Assessment'}
        </button>
      </div>

      {error && <p role="alert" className="text-critical">{error}</p>}
      {!assessment && !running && (
        <p className="mt-3 text-sm text-ink-700">
          Generate a workflow-oriented assessment from this patient's current status and recent
          progress entries — priority, suggested monitoring, and whether staff follow-up is needed.
        </p>
      )}

      {running && <p className="mt-3 text-sm text-ink-500">Analyzing available patient information…</p>}

      {assessment && !running && (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-ink-700">Priority:</span>
            <Badge tone={priorityTone(assessment.priority)}>{assessment.priority}</Badge>
            <span className="text-sm font-medium text-ink-700">Requires follow-up:</span>
            <Badge tone={assessment.requiresFollowUp ? 'warning' : 'success'}>
              {assessment.requiresFollowUp ? 'Yes' : 'No'}
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-md border border-line bg-surface p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-ink-500">Reason</p>
              <p className="mt-1 text-sm text-ink-900">{assessment.reason}</p>
            </div>
            <div className="rounded-md border border-line bg-surface p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-ink-500">Recommended action</p>
              <p className="mt-1 text-sm text-ink-900">{assessment.recommendedAction}</p>
            </div>
            <div className="rounded-md border border-line bg-surface p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-ink-500">Monitoring frequency</p>
              <p className="mt-1 text-sm text-ink-900">{assessment.monitoringFrequency}</p>
            </div>
            <div className="rounded-md border border-line bg-surface p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-ink-500">Follow-up window</p>
              <p className="mt-1 text-sm text-ink-900">{assessment.followUpWindow}</p>
            </div>
          </div>

          {assessment.recommendFacilityReview && (
            <p className="rounded-md border border-warning/30 bg-warning-100 px-3 py-2 text-sm text-warning">
              Recommended: review whether the current facility assignment still fits this patient's needs.
            </p>
          )}

          <p className="text-xs text-ink-500">Generated {formatDateTime(assessment.generatedAt)}</p>
        </div>
      )}

      <div className="mt-4 flex items-start gap-2 rounded-md border border-line bg-surface px-3 py-2.5">
        <ShieldAlert size={15} className="mt-0.5 shrink-0 text-ink-500" />
        <p className="text-xs text-ink-500">
          AI-generated decision support. Final medical decisions must be made by qualified healthcare
          professionals.
        </p>
      </div>
    </div>
  );
}
