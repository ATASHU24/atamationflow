import { useMemo } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  FolderKanban,
  LayoutGrid,
  PlusCircle,
  Workflow,
} from 'lucide-react';
import { PLATFORM_OPTIONS, WORKFLOW_TEMPLATES } from '../data/demoWorkflows';
import { storageService } from '../services/storageService';
import type {
  AutomationPlatform,
  SavedWorkflowRecord,
  WorkflowTemplate,
} from '../types/workflow';

interface DashboardViewProps {
  onNewWorkflow: () => void;
  onOpenTemplates: () => void;
  onOpenMyWorkflows: () => void;
  onContinueSavedWorkflow: (record: SavedWorkflowRecord) => void;
  onUseTemplate: (template: WorkflowTemplate) => void;
}

const QUICK_START_TEMPLATE_IDS = [
  'daily-weather-email',
  'google-forms-to-sheets',
  'new-customer-welcome-email',
  'new-website-enquiry-notification',
];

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

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function DashboardView({
  onNewWorkflow,
  onOpenTemplates,
  onOpenMyWorkflows,
  onContinueSavedWorkflow,
  onUseTemplate,
}: DashboardViewProps) {
  const savedWorkflows = useMemo(() => storageService.getAllSavedWorkflows(), []);
  const recentWorkflows = savedWorkflows.slice(0, 4);

  const quickStartTemplates = useMemo(
    () =>
      QUICK_START_TEMPLATE_IDS.map((id) =>
        WORKFLOW_TEMPLATES.find((tpl) => tpl.id === id)
      ).filter((tpl): tpl is WorkflowTemplate => Boolean(tpl)),
    []
  );

  return (
    <div className="mx-auto max-w-[1320px] space-y-6 pb-14">
      {/* Welcome Header */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
              <Workflow className="h-4 w-4" />
              <span>ATAMATIONFLOW · Describe. Visualize. Automate.</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
              Plan clear automation workflows before you build them.
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Turn plain-English project briefs into validated interactive
              diagrams, plain-language step breakdowns, and step-by-step build
              guides tailored for Zapier, Make.com, and n8n.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onNewWorkflow}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 whitespace-nowrap"
            >
              <PlusCircle className="h-4 w-4" />
              <span>New Workflow</span>
            </button>
            <button
              type="button"
              onClick={onOpenTemplates}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap"
            >
              <LayoutGrid className="h-4 w-4 text-slate-500" />
              <span>Browse Templates</span>
            </button>
          </div>
        </div>
      </section>

      {/* Real-Data Statistics Strip (Zero Fabricated Metrics) */}
      <section
        aria-label="Workspace Statistics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            Total Saved Workflows
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {savedWorkflows.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Stored locally in browser localStorage
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            Available Starter Templates
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {WORKFLOW_TEMPLATES.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Complete with Zapier, Make.com &amp; n8n guides
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Active Mode</div>
          <div className="mt-2 flex items-center gap-2 text-base font-bold text-emerald-700">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500"
              aria-hidden="true"
            />
            <span>Live AI Mode</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Powered by Gemini AI · Custom briefs &amp; starter templates
          </div>
        </div>
      </section>

      {/* Recently Saved Workflows Section */}
      <section
        aria-labelledby="recent-workflows-heading"
        className="rounded-xl border border-slate-200 bg-white"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <div>
            <h2
              id="recent-workflows-heading"
              className="text-base font-bold text-slate-900"
            >
              Recently Saved Workflows
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Jump straight back into workflows saved in this browser.
            </p>
          </div>

          {savedWorkflows.length > 0 && (
            <button
              type="button"
              onClick={onOpenMyWorkflows}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 transition-colors hover:text-blue-800 whitespace-nowrap"
            >
              <span>View All ({savedWorkflows.length})</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {recentWorkflows.length > 0 ? (
          <div className="divide-y divide-slate-200">
            {recentWorkflows.map((record) => (
              <div
                key={record.id}
                className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-sm font-semibold text-slate-900">
                      {record.title}
                    </h3>
                    <span
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
                        PLATFORM_BADGE_STYLES[record.platform]
                      }`}
                    >
                      {getPlatformName(record.platform)}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                    <span className="font-mono tabular-nums">
                      Updated {formatShortDate(record.updatedAt)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {record.workflow.nodes.length} nodes ·{' '}
                      {record.workflow.branches.length}{' '}
                      {record.workflow.branches.length === 1
                        ? 'branch'
                        : 'branches'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onContinueSavedWorkflow(record)}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 text-xs font-semibold text-blue-700 transition-colors hover:border-blue-300 hover:bg-blue-100/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap shrink-0"
                >
                  <span>Continue Working</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              <FolderKanban className="h-5 w-5" />
            </div>
            <h3 className="mt-3.5 text-sm font-semibold text-slate-900">
              No saved workflows yet
            </h3>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
              Generate a workflow diagram from a project brief or pick a starter
              template, then save it locally so you can return anytime.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onNewWorkflow}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>Create Your First Workflow</span>
              </button>
              <button
                type="button"
                onClick={onOpenTemplates}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
              >
                <LayoutGrid className="h-3.5 w-3.5 text-slate-500" />
                <span>Explore Templates</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Quick-Start Templates Preview Strip */}
      <section aria-labelledby="quick-start-templates-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="quick-start-templates-heading"
              className="text-base font-bold text-slate-900"
            >
              Quick-Start Templates
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Pre-built starter workflows ready to visualize, customize, and
              export.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenTemplates}
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 transition-colors hover:text-blue-800 whitespace-nowrap"
          >
            <span>View All {WORKFLOW_TEMPLATES.length} Templates</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {quickStartTemplates.map((template) => (
            <article
              key={template.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
            >
              <div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <span className="font-medium text-blue-700">
                    {template.complexity}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{template.category}</span>
                </div>
                <h3 className="mt-2 text-sm font-bold leading-snug text-slate-900">
                  {template.title}
                </h3>
                <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-600">
                  {template.shortDescription}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onUseTemplate(template)}
                className="mt-4 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap"
              >
                <span>Use Template</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
