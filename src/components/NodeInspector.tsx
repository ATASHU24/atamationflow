import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpLeft,
  Info,
  Layers,
  X,
} from 'lucide-react';
import { PLATFORM_OPTIONS } from '../data/demoWorkflows';
import type {
  AutomationPlatform,
  WorkflowDefinition,
  WorkflowNodeData,
} from '../types/workflow';
import { NODE_TYPE_SPECS } from '../utils/nodeStyles';

interface NodeInspectorProps {
  workflow: WorkflowDefinition;
  node: WorkflowNodeData;
  platform: AutomationPlatform;
  onClose: () => void;
  onSelectNode: (nodeId: string) => void;
}

export function NodeInspector({
  workflow,
  node,
  platform,
  onClose,
  onSelectNode,
}: NodeInspectorProps) {
  const spec = NODE_TYPE_SPECS[node.type];
  const Icon = spec.icon;
  const platformSpec = node.platformSpecs[platform];

  const platformInfo =
    PLATFORM_OPTIONS.find((item) => item.id === platform) ?? PLATFORM_OPTIONS[3];

  const outgoingEdges = workflow.edges.filter((edge) => edge.source === node.id);
  const incomingEdges = workflow.edges.filter((edge) => edge.target === node.id);

  const nodeMap = new Map(workflow.nodes.map((item) => [item.id, item]));

  return (
    <aside
      aria-label="Node Inspector"
      className="flex h-full w-full flex-col border-l border-slate-200 bg-white sm:w-[372px]"
    >
      {/* Inspector Header */}
      <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-mono font-medium tabular-nums text-slate-700">
              Step {node.stepNumber}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-slate-600">{spec.label}</span>
            {node.branchName && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate text-indigo-700">{node.branchName}</span>
              </>
            )}
          </div>
          <div className="mt-2 flex items-start gap-2.5">
            <span
              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${spec.iconBg} ${spec.iconColor}`}
            >
              <Icon className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <h3 className="text-[16px] font-semibold leading-snug text-slate-900">
              {node.label}
            </h3>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close Node Inspector"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Inspector Details */}
      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
        {/* Platform-Specific Tool, Event & Config Tip */}
        <section className="space-y-2.5 rounded-lg border border-blue-200/80 bg-blue-50/50 p-3.5">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-blue-900">
            <span className="flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-blue-600" />
              <span>{platformInfo.name} Tool Mapping</span>
            </span>
          </div>

          <div className="space-y-1.5 text-xs">
            <div>
              <span className="font-medium text-slate-500">App / Tool: </span>
              <span className="font-semibold text-slate-900">
                {platformSpec.tool}
              </span>
            </div>
            <div>
              <span className="font-medium text-slate-500">
                Event / Operation:{' '}
              </span>
              <span className="font-medium text-slate-800">
                {platformSpec.operation}
              </span>
            </div>
          </div>

          <div className="border-t border-blue-200/60 pt-2 text-xs leading-relaxed text-slate-700">
            <span className="font-semibold text-slate-800">Config Tip: </span>
            {platformSpec.configTip}
          </div>

          {platformSpec.verifyInPlatform && (
            <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] leading-relaxed text-amber-900">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>{platformSpec.verifyInPlatform}</span>
            </div>
          )}

          {platformSpec.limitationNote && (
            <div className="flex items-start gap-2 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-2 text-[11px] leading-relaxed text-indigo-900">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600" />
              <span>{platformSpec.limitationNote}</span>
            </div>
          )}
        </section>

        {/* What it does */}
        <section>
          <h4 className="text-xs font-semibold text-slate-500">What It Does</h4>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
            {node.description}
          </p>
        </section>

        {/* Why it is needed */}
        <section>
          <h4 className="text-xs font-semibold text-slate-500">
            Why It Is Needed
          </h4>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
            {node.whyNeeded}
          </p>
        </section>

        {/* Inputs */}
        <section>
          <h4 className="text-xs font-semibold text-slate-500">
            Inputs ({node.inputs.length})
          </h4>
          {node.inputs.length > 0 ? (
            <ul className="mt-2 space-y-1.5">
              {node.inputs.map((input) => (
                <li
                  key={input}
                  className="flex items-start gap-2 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-700"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                  <span className="font-mono leading-relaxed">{input}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-xs text-slate-500">No external inputs.</p>
          )}
        </section>

        {/* Outputs */}
        <section>
          <h4 className="text-xs font-semibold text-slate-500">
            Outputs ({node.outputs.length})
          </h4>
          {node.outputs.length > 0 ? (
            <ul className="mt-2 space-y-1.5">
              {node.outputs.map((output) => (
                <li
                  key={output}
                  className="flex items-start gap-2 rounded-md bg-blue-50/50 px-3 py-2 text-xs text-slate-800"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
                  <span className="font-mono leading-relaxed">{output}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-xs text-slate-500">No structured outputs.</p>
          )}
        </section>

        {/* Next Connections */}
        <section className="border-t border-slate-100 pt-4">
          <h4 className="text-xs font-semibold text-slate-500">
            Next Connections ({outgoingEdges.length})
          </h4>
          {outgoingEdges.length > 0 ? (
            <div className="mt-2 space-y-2">
              {outgoingEdges.map((edge) => {
                const targetNode = nodeMap.get(edge.target);
                if (!targetNode) return null;
                const targetSpec = NODE_TYPE_SPECS[targetNode.type];
                return (
                  <button
                    key={edge.id}
                    type="button"
                    onClick={() => onSelectNode(targetNode.id)}
                    className="flex w-full items-start justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                        <ArrowDownRight className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                        {edge.label ? (
                          <span className="font-semibold text-slate-800">
                            {edge.label}
                          </span>
                        ) : (
                          <span>Next step</span>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          Step {targetNode.stepNumber}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs font-semibold text-slate-900">
                        {targetNode.label}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {targetSpec.label}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="mt-2 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
              Terminal step — this branch completes after executing this action.
            </p>
          )}
        </section>

        {/* Previous Connection */}
        {incomingEdges.length > 0 && (
          <section className="border-t border-slate-100 pt-4">
            <h4 className="text-xs font-semibold text-slate-500">
              Triggered By ({incomingEdges.length})
            </h4>
            <div className="mt-2 space-y-2">
              {incomingEdges.map((edge) => {
                const sourceNode = nodeMap.get(edge.source);
                if (!sourceNode) return null;
                return (
                  <button
                    key={edge.id}
                    type="button"
                    onClick={() => onSelectNode(sourceNode.id)}
                    className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-left text-xs transition-colors hover:border-slate-300 hover:bg-slate-100/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <ArrowUpLeft className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                    <span className="font-mono tabular-nums text-slate-500">
                      {sourceNode.stepNumber}
                    </span>
                    <span className="truncate font-medium text-slate-800">
                      {sourceNode.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </aside>
  );
}
