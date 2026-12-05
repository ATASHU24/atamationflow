import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  GitFork,
} from 'lucide-react';
import type {
  AutomationPlatform,
  WorkflowDefinition,
  WorkflowValidationResult,
} from '../types/workflow';
import { NODE_TYPE_SPECS } from '../utils/nodeStyles';

interface UnderstandWorkflowSectionProps {
  workflow: WorkflowDefinition;
  platform: AutomationPlatform;
  validation: WorkflowValidationResult | null;
}

export function UnderstandWorkflowSection({
  workflow,
  platform,
  validation,
}: UnderstandWorkflowSectionProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set(workflow.nodes.map((n) => n.id))
  );
  const [showJson, setShowJson] = useState(false);

  // Reset expanded steps whenever a different workflow is loaded
  useEffect(() => {
    setExpandedIds(new Set(workflow.nodes.map((n) => n.id)));
  }, [workflow.id, workflow.nodes]);

  const allExpanded = expandedIds.size === workflow.nodes.length;

  const toggleStep = (nodeId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  };

  const toggleAllSteps = () => {
    if (allExpanded) {
      setExpandedIds(new Set());
    } else {
      setExpandedIds(new Set(workflow.nodes.map((n) => n.id)));
    }
  };

  const triggerCount = workflow.nodes.filter(
    (n) => n.type === 'trigger' || n.type === 'schedule'
  ).length;
  const conditionCount = workflow.nodes.filter(
    (n) => n.type === 'condition'
  ).length;
  const outcomeCount = workflow.nodes.filter(
    (n) => n.type === 'notification' || n.type === 'output'
  ).length;

  return (
    <section
      aria-labelledby="understand-workflow-heading"
      className="print-card rounded-xl border border-slate-200 bg-white"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
        <div className="min-w-0 max-w-3xl">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700">
              <BookOpen className="h-3.5 w-3.5" />
              <span>Understand Your Workflow</span>
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>
                {validation?.valid ? 'Structure Validated' : 'Validated'}
              </span>
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-mono tabular-nums">
              {triggerCount} trigger · {workflow.branches.length}{' '}
              {workflow.branches.length === 1 ? 'branch' : 'branches'} ·{' '}
              {conditionCount} {conditionCount === 1 ? 'condition' : 'conditions'} ·{' '}
              {outcomeCount} {outcomeCount === 1 ? 'outcome' : 'outcomes'}
            </span>
          </div>

          <h2
            id="understand-workflow-heading"
            className="mt-2 text-xl font-bold tracking-tight text-slate-900"
          >
            {workflow.title}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            <span className="font-semibold text-slate-800">Objective: </span>
            {workflow.objective}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowJson((prev) => !prev)}
          className="no-print inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <Code2 className="h-3.5 w-3.5" />
          <span>{showJson ? 'Hide Workflow JSON' : 'Inspect Workflow JSON'}</span>
        </button>
      </div>

      {/* Branches + Assumptions / Missing Info */}
      <div className="grid grid-cols-1 divide-y divide-slate-200 border-b border-slate-200 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        {/* Branching & Execution Logic */}
        <div className="p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <GitFork className="h-4 w-4 text-blue-600" />
            <span>How the Branches Work</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {workflow.branchExplanation}
          </p>

          {workflow.branches.length > 0 && (
            <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
              {workflow.branches.map((branch, index) => (
                <div key={branch.id} className="text-xs leading-relaxed">
                  <div className="font-semibold text-slate-900">
                    <span className="mr-1.5 font-mono tabular-nums text-blue-600">
                      0{index + 1}.
                    </span>
                    {branch.name}
                  </div>
                  <p className="mt-0.5 text-slate-600">{branch.summary}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Assumptions & Missing Information */}
        <div className="space-y-5 p-6">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Planning Assumptions
            </h3>
            <ul className="mt-2.5 space-y-2">
              {workflow.assumptions.map((assumption) => (
                <li
                  key={assumption.id}
                  className="text-xs leading-relaxed text-slate-700"
                >
                  <span className="font-semibold text-slate-900">
                    {assumption.category}
                  </span>
                  <span className="mx-1.5 text-slate-400" aria-hidden="true">
                    ·
                  </span>
                  <span>{assumption.statement}</span>
                </li>
              ))}
            </ul>
          </div>

          {workflow.missingInfo.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-950">
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                <span>Missing Info to Confirm Before Building</span>
              </div>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-amber-900">
                {workflow.missingInfo.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Step-by-Step Plain-English Breakdown */}
      <div className="p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Step-by-Step Breakdown ({workflow.nodes.length} Steps)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Plain-English explanation of what each step does, why it is
              needed, and how data moves through your automation.
            </p>
          </div>

          <button
            type="button"
            onClick={toggleAllSteps}
            className="no-print inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            {allExpanded ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>Collapse All</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span>Expand All</span>
              </>
            )}
          </button>
        </div>

        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200">
          {workflow.nodes.map((node) => {
            const spec = NODE_TYPE_SPECS[node.type];
            const Icon = spec.icon;
            const isOpen = expandedIds.has(node.id);
            const platformSpec = node.platformSpecs[platform];

            return (
              <div
                key={node.id}
                className="print-avoid-break bg-white first:rounded-t-xl last:rounded-b-xl"
              >
                <button
                  type="button"
                  onClick={() => toggleStep(node.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${spec.iconBg} ${spec.iconColor}`}
                    >
                      <Icon className="h-4 w-4" strokeWidth={2.2} />
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span className="font-mono font-semibold tabular-nums text-slate-700">
                          Step {node.stepNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-semibold ${spec.badgeBg} ${spec.badgeText} ${spec.badgeBorder}`}
                        >
                          {spec.label}
                        </span>
                        {node.branchName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-indigo-700">
                              {node.branchName}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="truncate text-slate-500">
                          {platformSpec.tool}
                        </span>
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-900">
                        {node.label}
                      </div>
                    </div>
                  </div>

                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                  )}
                </button>

                {isOpen && (
                  <div className="border-t border-slate-100 bg-slate-50/40 px-5 pb-5 pt-4">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <h4 className="text-xs font-semibold text-slate-500">
                          What It Does
                        </h4>
                        <p className="mt-1 text-sm leading-relaxed text-slate-700">
                          {node.description}
                        </p>
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-slate-500">
                          Why It Is Needed
                        </h4>
                        <p className="mt-1 text-sm leading-relaxed text-slate-700">
                          {node.whyNeeded}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-200/70 pt-4 md:grid-cols-2">
                      <div>
                        <h4 className="text-xs font-semibold text-slate-500">
                          Information Received (Inputs)
                        </h4>
                        <ul className="mt-1.5 space-y-1">
                          {node.inputs.map((input) => (
                            <li
                              key={input}
                              className="flex items-start gap-2 text-xs text-slate-700"
                            >
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                              <span className="font-mono leading-relaxed">
                                {input}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-slate-500">
                          Information Produced (Outputs)
                        </h4>
                        <ul className="mt-1.5 space-y-1">
                          {node.outputs.map((output) => (
                            <li
                              key={output}
                              className="flex items-start gap-2 text-xs text-slate-800"
                            >
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                              <span className="font-mono leading-relaxed">
                                {output}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="mt-4 flex items-start gap-2 border-t border-slate-200/70 pt-3.5 text-xs text-slate-700">
                      <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                      <div>
                        <span className="font-semibold text-slate-900">
                          Next Connection:{' '}
                        </span>
                        <span>{node.connectionSummary}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Optional Validated JSON Drawer */}
      {showJson && (
        <div className="border-t border-slate-200 bg-slate-950 p-5 text-slate-100 rounded-b-xl">
          <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
            <span className="font-medium text-slate-200">
              Validated Workflow JSON (Demonstration Mode Fixture)
            </span>
            <span className="font-mono tabular-nums">
              {workflow.nodes.length} nodes · {workflow.edges.length} edges
            </span>
          </div>
          <pre className="max-h-80 overflow-auto rounded-lg bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-200">
            {JSON.stringify(workflow, null, 2)}
          </pre>
        </div>
      )}
    </section>
  );
}
