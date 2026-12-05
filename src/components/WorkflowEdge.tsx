import { memo } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type EdgeProps,
} from '@xyflow/react';
import type { WorkflowFlowEdge } from '../utils/layoutGraph';
import type { EdgeOutcomeVariant } from '../types/workflow';

function getLabelClasses(variant: EdgeOutcomeVariant): string {
  switch (variant) {
    case 'yes':
      return 'border-emerald-300 bg-emerald-50 text-emerald-800 shadow-xs';
    case 'no':
      return 'border-slate-300 bg-slate-100 text-slate-700 shadow-xs';
    case 'branch':
      return 'border-indigo-200 bg-indigo-50 text-indigo-800 shadow-xs';
    default:
      return 'border-slate-200 bg-white text-slate-600 shadow-xs';
  }
}

function WorkflowEdgeComponent({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
  markerEnd,
  data,
}: EdgeProps<WorkflowFlowEdge>) {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 16,
  });

  const label = data?.label;
  const variant: EdgeOutcomeVariant = data?.variant ?? 'default';

  return (
    <>
      <BaseEdge id={id} path={edgePath} markerEnd={markerEnd} style={style} />
      {label && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: 'all',
            }}
            className="nodrag nopan"
          >
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap ${getLabelClasses(
                variant
              )}`}
            >
              {label}
            </span>
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

export const WorkflowEdge = memo(WorkflowEdgeComponent);
