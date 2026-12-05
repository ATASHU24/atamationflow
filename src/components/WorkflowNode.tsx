import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { Layers } from 'lucide-react';
import type { WorkflowFlowNode } from '../utils/layoutGraph';
import { NODE_TYPE_SPECS } from '../utils/nodeStyles';

function WorkflowNodeComponent({ data, selected }: NodeProps<WorkflowFlowNode>) {
  const { node, platform } = data;
  const spec = NODE_TYPE_SPECS[node.type];
  const Icon = spec.icon;
  const platformSpec = node.platformSpecs[platform];
  const isRootTrigger = node.type === 'trigger' || node.type === 'schedule';
  const isTerminal = node.type === 'notification' || node.type === 'output';

  return (
    <div
      className={`group relative w-[284px] overflow-hidden rounded-xl border bg-white text-left transition-all duration-150 ${
        selected
          ? `ring-4 shadow-md ${spec.selectedRing}`
          : 'border-slate-200/90 shadow-xs hover:border-slate-300 hover:shadow-sm'
      }`}
    >
      {/* Top semantic accent bar */}
      <div className={`h-1 w-full ${spec.accentTopBar}`} />

      {/* Incoming connection handle */}
      <Handle
        type="target"
        position={Position.Top}
        className={`!h-2.5 !w-2.5 !border-2 !border-white !bg-slate-400 ${
          isRootTrigger ? '!opacity-0 !pointer-events-none' : ''
        }`}
      />

      <div className="p-3.5">
        {/* Top row: Icon + Type badge + Step number */}
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${spec.iconBg} ${spec.iconColor}`}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />
            </span>
            <span
              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap ${spec.badgeBg} ${spec.badgeText} ${spec.badgeBorder}`}
            >
              {spec.label}
            </span>
          </div>

          <span className="font-mono text-[11px] font-medium tabular-nums text-slate-400 whitespace-nowrap shrink-0">
            Step {node.stepNumber}
          </span>
        </div>

        {/* Component Name */}
        <div className="text-[14px] font-semibold leading-snug text-slate-900">
          {node.label}
        </div>

        {/* Dynamic Platform-Specific Tool Subtitle */}
        <div className="mt-2.5 flex items-center gap-1.5 rounded-md border border-slate-200/80 bg-slate-50 px-2 py-1 text-[11px] text-slate-700">
          <Layers className="h-3 w-3 shrink-0 text-blue-600" />
          <span className="truncate font-medium" title={`${platformSpec.tool} — ${platformSpec.operation}`}>
            {platformSpec.tool}
          </span>
        </div>
      </div>

      {/* Outgoing connection handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        className={`!h-2.5 !w-2.5 !border-2 !border-white !bg-slate-400 ${
          isTerminal ? '!opacity-0 !pointer-events-none' : ''
        }`}
      />
    </div>
  );
}

export const WorkflowNode = memo(WorkflowNodeComponent);
