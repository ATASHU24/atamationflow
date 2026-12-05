import {
  ArrowRight,
  BookOpen,
  FileText,
  GitBranch,
  Info,
  Layers,
  LayoutGrid,
  PlusCircle,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

interface HowItWorksViewProps {
  onGoToNewWorkflow: () => void;
  onGoToTemplates: () => void;
}

interface GuideStep {
  number: string;
  label: string;
  headline: string;
  description: string;
  example: string;
  icon: LucideIcon;
  iconStyle: string;
}

const FIVE_STEPS: GuideStep[] = [
  {
    number: '01',
    label: 'Step 1 – Describe',
    headline: 'Write your automation brief in plain English',
    description:
      'Start by describing what should trigger your workflow, what lookups or actions need to happen, any if/otherwise conditions, and the expected final outcome. No technical jargon required.',
    example:
      'Example: "Every morning at 7 AM, check the weather for Abuja and Jos, then alert Joshua or Grace if temperatures drop below their thresholds."',
    icon: FileText,
    iconStyle: 'bg-blue-600 text-white',
  },
  {
    number: '02',
    label: 'Step 2 – Select',
    headline: 'Choose your target automation platform',
    description:
      'Pick Zapier, Make.com, n8n, or Platform Independent. You can switch platforms anytime—even after generating—to compare how each tool structures triggers, routers, conditions, and actions.',
    example:
      'See native tool mappings such as Schedule by Zapier + Paths, Make.com Routers + Fallback Filters, or n8n direct parallel wires + IF nodes.',
    icon: Layers,
    iconStyle: 'bg-indigo-600 text-white',
  },
  {
    number: '03',
    label: 'Step 3 – Generate',
    headline: 'Validate and render the interactive workflow diagram',
    description:
      'ATAMATIONFLOW checks the workflow graph for structural integrity (no broken connections or loops) and automatically lays out parallel branches and Yes/No paths with zero overlapping nodes.',
    example:
      'Zoom, pan, drag nodes, reset the Dagre layout, or export the diagram directly as a high-resolution PNG or multi-page A4 PDF.',
    icon: GitBranch,
    iconStyle: 'bg-purple-600 text-white',
  },
  {
    number: '04',
    label: 'Step 4 – Understand',
    headline: 'Inspect every step, branch, input, and output',
    description:
      'Click any node to open the Node Inspector or read the "Understand Your Workflow" section below the canvas. Every step explains what it does, why it is needed, what data enters, and what leaves.',
    example:
      'Review explicit planning assumptions and missing details (like exact email addresses or timezones) before touching any live automation tool.',
    icon: BookOpen,
    iconStyle: 'bg-sky-600 text-white',
  },
  {
    number: '05',
    label: 'Step 5 – Recreate',
    headline: 'Follow the platform-specific build guide',
    description:
      'Use the synced "How to Build This in [Platform]" guide to recreate the workflow step by step in Zapier, Make.com, or n8n—complete with field mapping examples, verification reminders, and plan-limit alternatives.',
    example:
      'Copy the plain-text summary, print the guide, or save the blueprint to My Workflows to continue refining later.',
    icon: Wrench,
    iconStyle: 'bg-emerald-600 text-white',
  },
];

export function HowItWorksView({
  onGoToNewWorkflow,
  onGoToTemplates,
}: HowItWorksViewProps) {
  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-14">
      {/* Page Header */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="text-xs font-semibold text-blue-700">
          How It Works · 5-Step Workflow Planning Process
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
          From plain-English idea to build-ready automation blueprint.
        </h1>
        <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600">
          ATAMATIONFLOW helps beginners, operations teams, and automation
          builders map out triggers, parallel branches, and edge cases clearly
          before wiring up live tools.
        </p>

        {/* Honest Scope Note */}
        <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-indigo-200/80 bg-indigo-50/70 px-4 py-3 text-xs leading-relaxed text-indigo-950">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
          <p>
            <span className="font-semibold">Planning &amp; Learning Tool:</span>{' '}
            ATAMATIONFLOW does not execute live automations or connect to your
            private third-party accounts. Instead, it gives you a validated
            visual diagram, plain-English documentation, and exact build steps
            so you can recreate the automation safely inside Zapier, Make.com,
            or n8n.
          </p>
        </div>
      </section>

      {/* 5-Step Editorial Guide */}
      <section aria-label="Five Steps to Use ATAMATIONFLOW" className="space-y-4">
        {FIVE_STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <article
              key={step.number}
              className="rounded-xl border border-slate-200 bg-white p-6"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${step.iconStyle}`}
                >
                  <Icon className="h-5 w-5" strokeWidth={2.2} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold tabular-nums text-blue-700">
                      {step.number}.
                    </span>
                    <span className="font-semibold text-slate-800">
                      {step.label}
                    </span>
                  </div>

                  <h2 className="mt-1 text-base font-bold text-slate-900">
                    {step.headline}
                  </h2>

                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {step.description}
                  </p>

                  <p className="mt-3 rounded-lg border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700">
                    {step.example}
                  </p>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* Call to Action */}
      <section className="flex flex-col items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Ready to visualize your next automation?
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Start from a blank brief or explore 7 validated starter templates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onGoToNewWorkflow}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 whitespace-nowrap"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Try New Workflow</span>
          </button>

          <button
            type="button"
            onClick={onGoToTemplates}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 whitespace-nowrap"
          >
            <LayoutGrid className="h-4 w-4 text-slate-500" />
            <span>Explore Templates</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    </div>
  );
}
