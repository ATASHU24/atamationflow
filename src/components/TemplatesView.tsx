import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Info, Search } from 'lucide-react';
import { PLATFORM_OPTIONS, WORKFLOW_TEMPLATES } from '../data/demoWorkflows';
import type { AutomationPlatform, WorkflowTemplate } from '../types/workflow';

interface TemplatesViewProps {
  onUseTemplate: (template: WorkflowTemplate) => void;
}

type ComplexityFilter = 'all' | 'Beginner' | 'Multi-Branch';

function formatPlatformLabel(id: AutomationPlatform): string {
  return PLATFORM_OPTIONS.find((item) => item.id === id)?.name ?? id;
}

export function TemplatesView({ onUseTemplate }: TemplatesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [complexityFilter, setComplexityFilter] =
    useState<ComplexityFilter>('all');

  const filteredTemplates = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return WORKFLOW_TEMPLATES.filter((template) => {
      if (
        complexityFilter !== 'all' &&
        template.complexity !== complexityFilter
      ) {
        return false;
      }
      if (!query) return true;
      return (
        template.title.toLowerCase().includes(query) ||
        template.category.toLowerCase().includes(query) ||
        template.shortDescription.toLowerCase().includes(query) ||
        template.expectedOutcome.toLowerCase().includes(query)
      );
    });
  }, [searchQuery, complexityFilter]);

  return (
    <div className="mx-auto max-w-[1320px] space-y-6 pb-12">
      {/* Honest Demonstration Mode Notice */}
      <div
        role="status"
        className="flex flex-col gap-2 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-4 py-3.5 text-sm text-indigo-950 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-2.5 sm:items-center">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 sm:mt-0" />
          <p className="text-xs leading-snug sm:text-[13px]">
            <span className="font-semibold">Demonstration Mode Library:</span>{' '}
            All 7 starter templates below are backed by validated local workflow
            diagrams with Zapier, Make.com, n8n, and Platform Independent build
            guides.
          </p>
        </div>
        <span className="font-mono text-[11px] font-medium tabular-nums text-indigo-700 whitespace-nowrap shrink-0">
          {WORKFLOW_TEMPLATES.length} Ready Templates
        </span>
      </div>

      {/* Header + Search / Complexity Filter */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
            Beginner Automation Templates
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            Select any template to pre-fill the project brief on New Workflow,
            visualize its exact step-by-step diagram, and inspect tailored build
            instructions for your platform.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search templates..."
              aria-label="Search templates"
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:w-52"
            />
          </div>

          <div
            role="group"
            aria-label="Filter templates by complexity"
            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 self-start sm:self-auto"
          >
            {(
              [
                { id: 'all', label: 'All (7)' },
                { id: 'Beginner', label: 'Beginner' },
                { id: 'Multi-Branch', label: 'Multi-Branch' },
              ] as const
            ).map((tab) => {
              const active = complexityFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setComplexityFilter(tab.id)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Templates Grid */}
      {filteredTemplates.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredTemplates.map((template, index) => (
            <article
              key={template.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-slate-300"
            >
              <div>
                {/* Clean Unboxed Metadata Kicker */}
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold tabular-nums text-slate-400">
                    0{index + 1}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-blue-700">
                    {template.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{template.complexity}</span>
                </div>

                {/* Title */}
                <h2 className="mt-2.5 text-base font-bold leading-snug text-slate-900">
                  {template.title}
                </h2>

                {/* Short Description */}
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {template.shortDescription}
                </p>

                {/* Expected Outcome */}
                <div className="mt-4 border-t border-slate-100 pt-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>Expected Outcome</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {template.expectedOutcome}
                  </p>
                </div>
              </div>

              {/* Suitable Platforms + Use Template CTA */}
              <div className="mt-5 border-t border-slate-100 pt-4">
                <div className="text-[11px] text-slate-500">
                  <span className="font-semibold text-slate-700">
                    Platforms:{' '}
                  </span>
                  <span>
                    {template.suitablePlatforms
                      .map(formatPlatformLabel)
                      .join(' · ')}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onUseTemplate(template)}
                  className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 whitespace-nowrap"
                >
                  <span>Use Template</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <p className="text-sm font-semibold text-slate-800">
            No templates match "{searchQuery}"
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try clearing your search or switching back to All templates.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setComplexityFilter('all');
            }}
            className="mt-4 inline-flex items-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
}
