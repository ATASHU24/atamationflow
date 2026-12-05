import {
  AlertTriangle,
  ArrowRight,
  Info,
  Lightbulb,
  Wrench,
} from 'lucide-react';
import { PLATFORM_OPTIONS } from '../data/demoWorkflows';
import type {
  AutomationPlatform,
  WorkflowDefinition,
} from '../types/workflow';

interface PlatformImplementationGuideProps {
  workflow: WorkflowDefinition;
  platform: AutomationPlatform;
  onPlatformChange: (platform: AutomationPlatform) => void;
}

export function PlatformImplementationGuide({
  workflow,
  platform,
  onPlatformChange,
}: PlatformImplementationGuideProps) {
  const guide = workflow.platformGuides[platform];
  const platformMeta =
    PLATFORM_OPTIONS.find((item) => item.id === platform) ?? PLATFORM_OPTIONS[3];

  return (
    <section
      aria-labelledby="platform-guide-heading"
      className="print-card rounded-xl border border-slate-200 bg-white"
    >
      {/* Header + Synced Platform Switcher Tabs */}
      <div className="flex flex-col gap-4 border-b border-slate-200 px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-purple-700">
            <Wrench className="h-3.5 w-3.5" />
            <span>Platform-Specific Implementation Guide</span>
          </div>
          <h2
            id="platform-guide-heading"
            className="mt-1.5 text-xl font-bold tracking-tight text-slate-900"
          >
            How to Build This in {platformMeta.name}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            {guide.overview}
          </p>
        </div>

        {/* Synced Platform Tabs */}
        <div
          role="tablist"
          aria-label="Implementation Guide Platform"
          className="no-print inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-100/80 p-1 shrink-0 self-start lg:self-center"
        >
          {PLATFORM_OPTIONS.map((option) => {
            const isSelected = platform === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onPlatformChange(option.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  isSelected
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {option.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Platform Architecture Note */}
      <div className="border-b border-slate-200 bg-slate-50/70 px-6 py-4">
        <div className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
          <div>
            <span className="font-semibold text-slate-900">
              {platformMeta.name} Architecture Note:{' '}
            </span>
            <span>{guide.architectureNote}</span>
          </div>
        </div>
      </div>

      {/* Step-by-Step Build Instructions */}
      <div className="space-y-4 p-6">
        {guide.steps.map((step) => (
          <article
            key={`${platform}-${step.stepNumber}-${step.title}`}
            className="print-avoid-break rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                  <span className="font-mono font-semibold tabular-nums text-blue-700">
                    Step {step.stepNumber}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-slate-800">
                    {step.appOrService}
                  </span>
                </div>
                <h3 className="mt-1 text-base font-semibold text-slate-900">
                  {step.title}
                </h3>
              </div>

              <div className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
                {step.triggerOrActionName}
              </div>
            </div>

            {step.verifyModuleName && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs leading-relaxed text-amber-950">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>
                  <span className="font-semibold">Verify in {platformMeta.name}: </span>
                  {step.verifyModuleName}
                </span>
              </div>
            )}

            {/* Configuration Fields & Data Mapping Table */}
            <div className="mt-4 overflow-hidden rounded-lg border border-slate-200">
              <div className="grid grid-cols-1 divide-y divide-slate-200">
                {step.configurationFields.map((cfg) => (
                  <div
                    key={`${cfg.field}-${cfg.valueExample}`}
                    className="grid grid-cols-1 gap-1 bg-slate-50/40 px-3.5 py-2.5 text-xs sm:grid-cols-[200px_1fr] sm:gap-4"
                  >
                    <div className="font-semibold text-slate-700">
                      {cfg.field}
                    </div>
                    <div className="font-mono leading-relaxed text-slate-900 break-words">
                      {cfg.valueExample}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Connection & Tip */}
            <div className="mt-3.5 space-y-2 text-xs">
              <div className="flex items-start gap-2 text-slate-700">
                <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                <div>
                  <span className="font-semibold text-slate-900">
                    Connect Next:{' '}
                  </span>
                  <span>{step.nextConnection}</span>
                </div>
              </div>

              {step.tip && (
                <div className="flex items-start gap-2 text-slate-600">
                  <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-purple-600" />
                  <span>{step.tip}</span>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>

      {/* Verification Notices & Platform Limitations / Alternatives */}
      {(guide.verificationNotices.length > 0 ||
        guide.limitationsAndAlternatives.length > 0) && (
        <div className="grid grid-cols-1 gap-5 border-t border-slate-200 bg-slate-50/50 p-6 lg:grid-cols-2">
          {guide.verificationNotices.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-950">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                <span>Items to Verify Inside {platformMeta.name}</span>
              </div>
              <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-amber-900">
                {guide.verificationNotices.map((notice) => (
                  <li key={notice} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                    <span>{notice}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {guide.limitationsAndAlternatives.length > 0 && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-indigo-950">
                <Info className="h-4 w-4 shrink-0 text-indigo-600" />
                <span>Platform Limitations &amp; Realistic Alternatives</span>
              </div>
              <div className="mt-2.5 space-y-3">
                {guide.limitationsAndAlternatives.map((item) => (
                  <div
                    key={item.title}
                    className="border-t border-indigo-200/60 pt-2.5 text-xs leading-relaxed first:border-t-0 first:pt-0"
                  >
                    <div className="font-semibold text-indigo-950">
                      {item.title}
                    </div>
                    <p className="mt-0.5 text-indigo-900">{item.detail}</p>
                    <p className="mt-1 text-slate-800">
                      <span className="font-semibold text-indigo-950">
                        Alternative:{' '}
                      </span>
                      {item.alternative}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
