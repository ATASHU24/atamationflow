import type {
  WorkflowDefinition,
  WorkflowNodeType,
  WorkflowValidationIssue,
  WorkflowValidationResult,
} from '../types/workflow';

const VALID_NODE_TYPES: ReadonlySet<WorkflowNodeType> = new Set([
  'trigger',
  'schedule',
  'action',
  'condition',
  'filter',
  'delay',
  'transform',
  'notification',
  'output',
]);

/**
 * Validates a structured workflow definition before rendering it on the diagram canvas.
 * Ensures node IDs are unique, edge endpoints exist, there are no cycles,
 * at least one trigger/schedule node exists, and condition nodes branch cleanly.
 */
export function validateWorkflow(
  workflow: WorkflowDefinition
): WorkflowValidationResult {
  const issues: WorkflowValidationIssue[] = [];

  if (!workflow.nodes || workflow.nodes.length === 0) {
    issues.push({
      severity: 'error',
      code: 'EMPTY_NODES',
      message: 'Workflow must contain at least one node.',
    });
    return { valid: false, issues };
  }

  const nodeIds = new Set<string>();
  for (const node of workflow.nodes) {
    if (!node.id || !node.label.trim()) {
      issues.push({
        severity: 'error',
        code: 'INVALID_NODE_FIELDS',
        message: `Node "${node.id || 'unknown'}" is missing an id or label.`,
      });
    }
    if (nodeIds.has(node.id)) {
      issues.push({
        severity: 'error',
        code: 'DUPLICATE_NODE_ID',
        message: `Duplicate node ID detected: "${node.id}".`,
      });
    }
    nodeIds.add(node.id);

    if (!VALID_NODE_TYPES.has(node.type)) {
      issues.push({
        severity: 'error',
        code: 'UNKNOWN_NODE_TYPE',
        message: `Node "${node.id}" has unsupported type "${String(node.type)}".`,
      });
    }
  }

  if (!nodeIds.has(workflow.triggerNodeId)) {
    issues.push({
      severity: 'error',
      code: 'MISSING_TRIGGER',
      message: `Declared trigger node "${workflow.triggerNodeId}" does not exist in nodes.`,
    });
  }

  const edgeIds = new Set<string>();
  const adjacency = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  for (const id of nodeIds) {
    adjacency.set(id, []);
    inDegree.set(id, 0);
  }

  for (const edge of workflow.edges) {
    if (edgeIds.has(edge.id)) {
      issues.push({
        severity: 'error',
        code: 'DUPLICATE_EDGE_ID',
        message: `Duplicate edge ID detected: "${edge.id}".`,
      });
    }
    edgeIds.add(edge.id);

    if (!nodeIds.has(edge.source)) {
      issues.push({
        severity: 'error',
        code: 'ORPHAN_EDGE_SOURCE',
        message: `Edge "${edge.id}" references missing source node "${edge.source}".`,
      });
      continue;
    }

    if (!nodeIds.has(edge.target)) {
      issues.push({
        severity: 'error',
        code: 'ORPHAN_EDGE_TARGET',
        message: `Edge "${edge.id}" references missing target node "${edge.target}".`,
      });
      continue;
    }

    if (edge.source === edge.target) {
      issues.push({
        severity: 'error',
        code: 'SELF_LOOP',
        message: `Edge "${edge.id}" creates a self-loop on node "${edge.source}".`,
      });
      continue;
    }

    adjacency.get(edge.source)?.push(edge.target);
    inDegree.set(edge.target, (inDegree.get(edge.target) ?? 0) + 1);
  }

  // Kahn's topological sort check to detect cycles (DAG requirement for Dagre)
  const queue: string[] = [];
  const remainingInDegree = new Map(inDegree);
  for (const [id, deg] of remainingInDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  let visitedCount = 0;
  while (queue.length > 0) {
    const current = queue.shift()!;
    visitedCount += 1;
    for (const next of adjacency.get(current) ?? []) {
      const nextDeg = (remainingInDegree.get(next) ?? 1) - 1;
      remainingInDegree.set(next, nextDeg);
      if (nextDeg === 0) queue.push(next);
    }
  }

  if (visitedCount !== nodeIds.size) {
    issues.push({
      severity: 'error',
      code: 'CYCLE_DETECTED',
      message: 'Workflow graph contains a cycle and cannot be laid out as a DAG.',
    });
  }

  // Check reachability from triggerNodeId
  if (nodeIds.has(workflow.triggerNodeId)) {
    const reachable = new Set<string>();
    const stack = [workflow.triggerNodeId];
    while (stack.length > 0) {
      const curr = stack.pop()!;
      if (reachable.has(curr)) continue;
      reachable.add(curr);
      for (const next of adjacency.get(curr) ?? []) {
        stack.push(next);
      }
    }

    for (const node of workflow.nodes) {
      if (!reachable.has(node.id)) {
        issues.push({
          severity: 'warning',
          code: 'UNREACHABLE_NODE',
          message: `Node "${node.label}" is not reachable from the root trigger.`,
        });
      }
    }
  }

  // Ensure condition nodes have at least two outgoing edges
  for (const node of workflow.nodes) {
    if (node.type === 'condition') {
      const outgoing = adjacency.get(node.id) ?? [];
      if (outgoing.length < 2) {
        issues.push({
          severity: 'warning',
          code: 'INCOMPLETE_CONDITION',
          message: `Condition node "${node.label}" has fewer than two outgoing outcome paths.`,
        });
      }
    }
  }

  const hasErrors = issues.some((issue) => issue.severity === 'error');
  return {
    valid: !hasErrors,
    issues,
  };
}
