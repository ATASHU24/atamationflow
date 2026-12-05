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

          {savedWorkflows.length >
