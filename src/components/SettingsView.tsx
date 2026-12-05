import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Info,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  SAVED_WORKFLOWS_STORAGE_KEY,
  storageService,
  type StorageUsageInfo,
} from '../services/storageService';

interface SettingsViewProps {
  onSavedWorkflowsChanged: () => void;
}

export function SettingsView({ onSavedWorkflowsChanged }: SettingsViewProps) {
  const [storageInfo, setStorageInfo] = useState<StorageUsageInfo>(() =>
    storageService.getStorageUsageInfo()
  );
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearedNotice, setClearedNotice] = useState(false);

  useEffect(() => {
    if (!confirmClearOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setConfirmClearOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmClearOpen]);

  const handleConfirmClearAll = () => {
    storageService.clearAllSavedWorkflows();
    setStorageInfo(storageService.getStorageUsageInfo());
    setConfirmClearOpen(false);
    setClearedNotice(true);
    onSavedWorkflowsChanged();
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-14">
      {/* Header */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Application metadata, live Gemini AI status, server-side security
          architecture, and local browser storage management.
        </p>
      </section>

      {/* Cleared Confirmation Notice */}
      {clearedNotice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            All locally saved workflows have been permanently cleared from this
            browser.
          </span>
        </div>
      )}

      {/* 1. Application Information */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-sm font-bold text-slate-900">
            Application Information
          </h2>
        </div>

        <dl className="divide-y divide-slate-100 px-6">
          <div className="grid grid-cols-1 gap-1 py-3.5 text-sm sm:grid-cols-[220px_1fr]">
            <dt className="font-medium text-slate-500">Application Name</dt>
            <dd className="font-display font-bold tracking-tight text-slate-900">
              ATAMATIONFLOW
            </dd>
          </div>
          <div className="grid grid-cols-1 gap-1 py-3.5 text-sm sm:grid-cols-[220px_1fr]">
            <dt className="font-medium text-slate-500">Tagline</dt>
            <dd className="text-slate-800">Describe. Visualize. Automate.</dd>
          </div>
          <div className="grid grid-cols-1 gap-1 py-3.5 text-sm sm:grid-cols-[220px_1fr]">
            <dt className="font-medium text-slate-500">Version</dt>
            <dd className="font-mono text-xs font-semibold tabular-nums text-slate-800 sm:text-sm">
              v1.0.0
            </dd>
          </div>
          <div className="grid grid-cols-1 gap-1 py-3.5 text-sm sm:grid-cols-[220px_1fr]">
            <dt className="font-medium text-slate-500">Architecture</dt>
            <dd className="font-medium text-slate-800">
              React Frontend + Netlify Serverless Functions
            </dd>
          </div>
        </dl>
      </section>

      {/* 2. AI Configuration & Live Status */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-sm font-bold text-slate-900">
            AI Configuration &amp; Live Status
          </h2>
        </div>

        <div className="space-y-4 p-6">
          <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 px-4">
            <div className="grid grid-cols-1 gap-1 py-3.5 text-sm sm:grid-cols-[220px_1fr]">
              <dt className="font-medium text-slate-500">
                AI Configuration Status
              </dt>
              <dd className="font-semibold text-emerald-700">
                Connected — Gemini AI via Netlify Function
              </dd>
            </div>
            <div className="grid grid-cols-1 gap-1 py-3.5 text-sm
