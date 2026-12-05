import dagre from 'dagre';
import {
  MarkerType,
  Position,
  type Edge,
  type Node,
} from '@xyflow/react';
import type {
  AutomationPlatform,
  EdgeOutcomeVariant,
  WorkflowDefinition,
  WorkflowNodeData,
} from '../types/workflow';

export const WORKFLOW_NODE_WIDTH = 284;
export const WORKFLOW_NODE_HEIGHT = 138;

export interface WorkflowFlowNodeData extends Record<string, unknown> {
  node: WorkflowNodeData;
  platform: AutomationPlatform;
}

export interface WorkflowFlowEdgeData extends Record<string, unknown> {
  label?: string;
  variant: EdgeOutcomeVariant;
  description?: string;
}

export type WorkflowFlowNode = Node<WorkflowFlowNodeData, 'workflowNode'>;
export type WorkflowFlowEdge = Edge<WorkflowFlowEdgeData, 'workflowEdge'>;

function getEdgeStrokeColor(variant: EdgeOutcomeVariant): string {
  switch (variant) {
    case 'yes':
      return '#16a34a';
    case 'no':
      return '#64748b';
    case 'branch':
      return '#4f46e5';
    default:
      return '#94a3b8';
  }
}

/**
 * Computes clean, non-overlapping top-to-bottom coordinates for a workflow DAG
 * using Dagre and returns React Flow nodes and edges ready for rendering.
 */
export function buildLayoutedGraph(
  workflow: WorkflowDefinition
): {
  nodes: WorkflowFlowNode[];
  edges: WorkflowFlowEdge[];
} {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  dagreGraph.setGraph({
    rankdir: 'TB',
    align: undefined,
    nodesep: 82,
    ranksep: 118,
    edgesep: 38,
    marginx: 48,
    marginy: 48,
  });

  for (const node of workflow.nodes) {
    dagreGraph.setNode(node.id, {
      width: WORKFLOW_NODE_WIDTH,
      height: WORKFLOW_NODE_HEIGHT,
    });
  }

  for (const edge of workflow.edges) {
    dagreGraph.setEdge(edge.source, edge.target);
  }

  dagre.layout(dagreGraph);

  const nodes: WorkflowFlowNode[] = workflow.nodes.map((node) => {
    const pos = dagreGraph.node(node.id);
    return {
      id: node.id,
      type: 'workflowNode',
      position: {
        x: Math.round(pos.x - WORKFLOW_NODE_WIDTH / 2),
        y: Math.round(pos.y - WORKFLOW_NODE_HEIGHT / 2),
      },
      sourcePosition: Position.Bottom,
      targetPosition: Position.Top,
      draggable: true,
      selectable: true,
      data: {
        node,
        platform: workflow.platform,
      },
    };
  });

  const edges: WorkflowFlowEdge[] = workflow.edges.map((edge) => {
    const variant: EdgeOutcomeVariant = edge.variant ?? 'default';
    const stroke = getEdgeStrokeColor(variant);

    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      type: 'workflowEdge',
      animated: false,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        width: 18,
        height: 18,
        color: stroke,
      },
      style: {
        stroke,
        strokeWidth: variant === 'default' ? 2 : 2.25,
      },
      data: {
        label: edge.label,
        variant,
        description: edge.description,
      },
    };
  });

  return { nodes, edges };
}
