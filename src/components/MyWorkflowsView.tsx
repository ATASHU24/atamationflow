import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  FolderKanban,
  Info,
  LayoutGrid,
  Pencil,
  PlusCircle,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { PLATFORM_OPTIONS } from '../data/demoWorkflows';
import { storageService } from '../services/storageService';
import type { AutomationPlatform, SavedWorkflowRecord } from '../types/workflow';

interface MyWorkflowsViewProps {
  onOpenWorkflow: (record: SavedWorkflowRecord) => void;
  onSavedWorkflowsChanged: () => void;
  onGoToNewWorkflow: () => void;
  onGoToTemplates: () => void;
}

type PlatformFilter = 'all' | AutomationPlatform;

const PLATFORM_BADGE_STYLES: Record<AutomationPlatform, string> = {
  zapier: 'border-orange-200 bg-orange-50 text-orange-800',
  make: 'border-purple-200 bg-purple-50 text-purple-800',
  n8n: 'border-rose-200 bg-rose-50 text-rose-800',
  'platform-independent': 'border-blue-200 bg-blue-50 text-blue-800',
};

function getPlatformName(platform: AutomationPlatform): string {
  return (
    PLATFORM_OPTIONS.find((item) => item.id === platform)?.name ??
    'Platform Independent'
  );
}

function formatDateTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'Unknown date';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(parsed);
}

export function MyWorkflowsView({
  onOpenWorkflow,
  onSavedWorkflowsChanged,
  onGoToNewWorkflow,
  onGoToTemplates,
}: MyWorkflowsViewProps) {
  const [records, setRecords] = useState<SavedWorkflowRecord[]>(() =>
    storageService.getAllSavedWorkflows()
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>('all');

  // Inline rename state
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  // Delete confirmation modal state
  const [pendingDeleteRecord, setPendingDeleteRecord] =
    useState<SavedWorkflowRecord | null>(null);

  const refreshRecords = () => {
    setRecords(storageService.getAllSavedWorkflows());
    onSavedWorkflowsChanged();
  };

  useEffect(() => {
    if (!pendingDeleteRecord) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPendingDeleteRecord(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pendingDeleteRecord]);

  const platformCounts = useMemo(() => {
    const counts: Record<PlatformFilter, number> = {
      all: records.length,
      zapier: 0,
      make: 0,
      n8n: 0,
      'platform-independent': 0,
    };
    for (const record of records) {
      counts[record.platform] += 1;
    }
    return counts;
  }, [records]);

  const filteredRecords = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return records.filter((record) => {
      if (platformFilter !== 'all' && record.platform !== platformFilter) {
        return false;
      }
      if (!query) return true;
      return (
        record.title.toLowerCase().includes(query) ||
        record.brief.toLowerCase().includes(query)
      );
    });
  }, [records, searchQuery, platformFilter]);

  const handleStartRename = (record: SavedWorkflowRecord) => {
    setRenamingId(record.id);
    setRenameDraft(record.title);
  };

  const handleCancelRename = () => {
    setRenamingId(null);
    setRenameDraft('');
  };

  const handleCommitRename = (id: string) => {
    const trimmed = renameDraft.trim();
    if (!trimmed) return;
    const updated = storageService.renameWorkflow(id, trimmed);
    if (updated) {
      refreshRecords();
    }
    setRenamingId(null);
    setRenameDraft('');
  };

  const handleConfirmDelete = () => {
    if (!pendingDeleteRecord) return;
    storageService.deleteWorkflow(pendingDeleteRecord.id);
    setPendingDeleteRecord(null);
    refreshRecords();
  };

  const filterButtons: Array<{ id: PlatformFilter; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'zapier', label: 'Zapier' },
    { id: 'make', label: 'Make.com' },
    { id: 'n8n', label: 'n8n' },
    { id: 'platform-independent', label: 'Platform Independent' },
  ];

  return (
    <div className="mx-auto max-w-[1320px] space-y-6 pb-14">
      {/* Honest Browser-Local Persistence Notice */}
      <div
        role="status"
        className="flex flex-col gap-2 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-4 py-3.5 text-sm text-indigo-950 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-2.5 sm:items-center">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 sm:mt-0" />
          <p className="text-xs leading-snug sm:text-[13px]">
            <span className="font-semibold">Local Browser Storage:</span> Saved
            workflows persist complete diagrams, briefs, platforms, and build
            guides in your browser’s localStorage so you can reopen and continue
            anytime without an account.
          </p>
        </div>
        <span className="font-mono text-[11px] font-medium tabular-nums text-indigo-700 whitespace-nowrap shrink-0">
          {records.length} {records.length === 1 ? 'Workflow' : 'Workflows'} Saved
        </span>
      </div>

      {/* Header + Search + Platform Filter Controls */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              My Workflows
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Reopen saved workflow diagrams directly into the editor, rename
              projects, or clean up old drafts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title or brief..."
                aria-label="Search saved workflows"
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:w-64"
              />
            </div>

            <button
              type="button"
              onClick={onGoToNewWorkflow}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>New Workflow</span>
            </button>
          </div>
        </div>

        {/* Platform Filter Pills */}
        <div
          role="group"
          aria-label="Filter saved workflows by platform"
          className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-4"
        >
          {filterButtons.map((btn) => {
            const isSelected = platformFilter === btn.id;
            const count = platformCounts[btn.id];
            return (
              <button
                key={btn.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setPlatformFilter(btn.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  isSelected
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span>{btn.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    isSelected ? 'text-blue-100' : 'text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Saved Workflows List / Empty States */}
      {records.length === 0 ? (
        <section className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <FolderKanban className="h-6 w-6" strokeWidth={2} />
          </div>
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            No saved workflows yet
          </h2>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-500">
            Generate a workflow diagram from a project brief or starter
            template, then click{' '}
            <span className="font-medium text-slate-700">Save Workflow</span> in
            the diagram toolbar to keep it here.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onGoToNewWorkflow}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
            >
              <PlusCircle className="h-4 w-4" />
              <span>New Workflow</span>
            </button>
            <button
              type="button"
              onClick={onGoToTemplates}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 whitespace-nowrap"
            >
              <LayoutGrid className="h-4 w-4 text-slate-500" />
              <span>Browse Templates</span>
            </button>
          </div>
        </section>
      ) : filteredRecords.length === 0 ? (
        <section className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <p className="text-sm font-semibold text-slate-900">
            No saved workflows match your current filter
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try clearing your search query or switching back to All platforms.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setPlatformFilter('all');
            }}
            className="mt-4 inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredRecords.map((record) => {
            const isRenaming = renamingId === record.id;
            const nodeCount = record.workflow.nodes.length;
            const branchCount = record.workflow.branches.length;

            return (
              <article
                key={record.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
              >
                <div>
                  {/* Top Meta Row: Platform Badge + Node & Branch Count */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
                        PLATFORM_BADGE_STYLES[record.platform]
                      }`}
                    >
                      {getPlatformName(record.platform)}
                    </span>

                    <span className="font-mono text-[11px] tabular-nums text-slate-500 whitespace-nowrap">
                      {nodeCount} {nodeCount === 1 ? 'node' : 'nodes'} ·{' '}
                      {branchCount} {branchCount === 1 ? 'branch' : 'branches'}
                    </span>
                  </div>

                  {/* Title or Inline Rename Form */}
                  {isRenaming ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleCommitRename(record.id);
                      }}
                      className="mt-3 space-y-2"
                    >
                      <input
                        type="text"
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') handleCancelRename();
                        }}
                        autoFocus
                        aria-label="Rename workflow title"
                        className="h-9 w-full rounded-lg border border-blue-500 bg-white px-3 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-4 focus:ring-blue-500/15"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={!renameDraft.trim()}
                          className="inline-flex h-8 items-center gap-1 rounded-md bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Save Name</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleCancelRename}
                          className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Cancel</span>
                        </button>
                      </div>
                    </form>
                  ) : (
                    <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">
                      {record.title}
                    </h2>
                  )}

                  {/* Project Brief Preview */}
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600">
                    {record.brief}
                  </p>

                  {/* Created & Last Updated Dates */}
                  <div className="mt-4 space-y-1 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                    <div className="flex items-center justify-between gap-2">
                      <span>Created</span>
                      <span className="font-mono tabular-nums text-slate-600">
                        {formatDateTime(record.createdAt)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span>Last updated</span>
                      <span className="font-mono tabular-nums text-slate-700">
                        {formatDateTime(record.updatedAt)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => onOpenWorkflow(record)}
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap"
                  >
                    <span>Open / Continue</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStartRename(record)}
                    aria-label={`Rename ${record.title}`}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Rename</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPendingDeleteRecord(record)}
                    aria-label={`Delete ${record.title}`}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-red-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 whitespace-nowrap"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Permanent Delete Confirmation Dialog */}
      {pendingDeleteRecord && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-workflow-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setPendingDeleteRecord(null)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2
                  id="delete-workflow-dialog-title"
                  className="text-base font-bold text-slate-900"
                >
                  Delete Saved Workflow?
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Are you sure you want to permanently delete this workflow?
                </p>
                <p className="mt-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900">
                  {pendingDeleteRecord.title}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingDeleteRecord(null)}
                className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-red-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Permanently</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
