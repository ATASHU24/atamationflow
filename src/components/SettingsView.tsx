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
          Application metadata, Demonstration Mode status, future server-side AI
          architecture guidance, and local browser storage management.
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
              Pure Frontend — Netlify Ready
            </dd>
          </div>
        </dl>
      </section>

      {/* 2. AI Configuration & Demonstration Mode Status */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-sm font-bold text-slate-900">
            AI Configuration &amp; Demonstration Mode
          </h2>
        </div>

        <div className="space-y-4 p-6">
          <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 px-4">
            <div className="grid grid-cols-1 gap-1 py-3.5 text-sm sm:grid-cols-[220px_1fr]">
              <dt className="font-medium text-slate-500">
                AI Configuration Status
              </dt>
              <dd className="font-semibold text-slate-900">
                Not Connected (Ready for Server-Side Integration)
              </dd>
            </div>
            <div className="grid grid-cols-1 gap-1 py-3.5 text-sm sm:grid-cols-[220px_1fr]">
              <dt className="font-medium text-slate-500">
                Demonstration Mode Status
              </dt>
              <dd className="font-semibold text-indigo-800">
                Active — Using Validated Local Sample Workflows
              </dd>
            </div>
          </dl>

          {/* Secure API Configuration Guidance (No browser API key input!) */}
          <div className="rounded-lg border border-blue-200/80 bg-blue-50/60 p-4">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
              <div className="space-y-1.5 text-xs leading-relaxed text-slate-700">
                <div className="font-semibold text-slate-900">
                  API Configuration Guidance (Security First)
                </div>
                <p>
                  ATAMATIONFLOW intentionally never asks for or stores AI API
                  keys in your browser. When you are ready to enable live brief
                  parsing with Gemini, connect{' '}
                  <span className="font-mono font-medium text-slate-900">
                    src/services/workflowService.ts
                  </span>{' '}
                  to a secure server-side endpoint—such as a Netlify Serverless
                  Function—where your{' '}
                  <span className="font-mono font-medium text-slate-900">
                    GEMINI_API_KEY
                  </span>{' '}
                  remains protected in server environment variables.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Workflow Storage Information */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b border-slate-200 px-6 py-4">
          <Database className="h-4 w-4 text-blue-600" />
          <h2 className="text-sm font-bold text-slate-900">
            Workflow Storage Information
          </h2>
        </div>

        <div className="space-y-5 p-6">
          <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 px-4">
            <div className="grid grid-cols-1 gap-1 py-3.5 text-sm sm:grid-cols-[220px_1fr]">
              <dt className="font-medium text-slate-500">Storage Engine</dt>
              <dd className="text-slate-900">
                Browser localStorage{' '}
                <span className="font-mono text-xs text-slate-500">
                  ({SAVED_WORKFLOWS_STORAGE_KEY})
                </span>
              </dd>
            </div>
            <div className="grid grid-cols-1 gap-1 py-3.5 text-sm sm:grid-cols-[220px_1fr]">
              <dt className="font-medium text-slate-500">
                Saved Workflows Stored
              </dt>
              <dd className="font-mono font-semibold tabular-nums text-slate-900">
                {storageInfo.count}
              </dd>
            </div>
            <div className="grid grid-cols-1 gap-1 py-3.5 text-sm sm:grid-cols-[220px_1fr]">
              <dt className="font-medium text-slate-500">
                Approximate Storage Used
              </dt>
              <dd className="font-mono font-semibold tabular-nums text-slate-900">
                {storageInfo.formattedSize}
              </dd>
            </div>
          </dl>

          <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-600">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
              <span>
                Clearing storage permanently removes all saved workflows from
                this browser. Built-in starter templates are never affected.
              </span>
            </div>

            <button
              type="button"
              disabled={storageInfo.count === 0}
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 text-xs font-semibold text-red-700 transition-colors hover:border-red-300 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear All Saved Workflows</span>
            </button>
          </div>
        </div>
      </section>

      {/* Clear All Saved Workflows Confirmation Dialog */}
      {confirmClearOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-all-workflows-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setConfirmClearOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2
                  id="clear-all-workflows-title"
                  className="text-base font-bold text-slate-900"
                >
                  Clear All Saved Workflows?
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Are you sure you want to permanently delete all{' '}
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {storageInfo.count}
                  </span>{' '}
                  saved {storageInfo.count === 1 ? 'workflow' : 'workflows'} from
                  this browser? This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmClearAll}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-red-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear All Permanently</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
