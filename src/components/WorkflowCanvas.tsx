import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
} from 'react';
import {
  Background,
  BackgroundVariant,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type NodeMouseHandler,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  BookmarkCheck,
  Maximize2,
  MousePointerClick,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PLATFORM_OPTIONS } from '../data/demoWorkflows';
import type {
  AutomationPlatform,
  WorkflowDefinition,
  WorkflowNodeType,
} from '../types/workflow';
import {
  WORKFLOW_NODE_HEIGHT,
  WORKFLOW_NODE_WIDTH,
  buildLayoutedGraph,
  type WorkflowFlowEdge,
  type WorkflowFlowNode,
} from '../utils/layoutGraph';
import { NODE_TYPE_SPECS } from '../utils/nodeStyles';
import { NodeInspector } from './NodeInspector';
import { WorkflowEdge } from './WorkflowEdge';
import { WorkflowNode } from './WorkflowNode';

export interface WorkflowCanvasExportHandle {
  getExportSnapshot: () => {
    nodes: WorkflowFlowNode[];
    viewportElement: HTMLElement | null;
  };
}

interface WorkflowCanvasProps {
  workflow: WorkflowDefinition;
  platform: AutomationPlatform;
  onPlatformChange: (platform: AutomationPlatform) => void;
  editingSavedTitle?: string | null;
  headerActions?: ReactNode;
  exportErrorBanner?: ReactNode;
  exportHandleRef?: MutableRefObject<WorkflowCanvasExportHandle | null>;
}

const NODE_TYPES = {
  workflowNode: WorkflowNode,
};

const EDGE_TYPES = {
  workflowEdge: WorkflowEdge,
};

function WorkflowCanvasInner({
  workflow,
  platform,
  onPlatformChange,
  editingSavedTitle,
  headerActions,
  exportErrorBanner,
  exportHandleRef,
}: WorkflowCanvasProps) {
  const { fitView, zoomIn, zoomOut, setCenter, getNodes } = useReactFlow<
    WorkflowFlowNode,
    WorkflowFlowEdge
  >();

  const flowWrapperRef = useRef<HTMLDivElement | null>(null);
  const initialGraph = useMemo(() => buildLayoutedGraph(workflow), [workflow]);

  const [nodes, setNodes, onNodesChange] = useNodesState<WorkflowFlowNode>(
    initialGraph.nodes
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState<WorkflowFlowEdge>(
    initialGraph.edges
  );
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  // Expose live nodes + viewport element for crisp PNG/PDF export
  useEffect(() => {
    if (!exportHandleRef) return;
    exportHandleRef.current = {
      getExportSnapshot: () => ({
        nodes: getNodes(),
        viewportElement:
          flowWrapperRef.current?.querySelector<HTMLElement>(
            '.react-flow__viewport'
          ) ?? null,
      }),
    };
    return () => {
      exportHandleRef.current = null;
    };
  }, [exportHandleRef, getNodes]);

  // Sync graph cleanly when workflow structure changes
  useEffect(() => {
    const fresh = buildLayoutedGraph(workflow);
    setNodes(fresh.nodes);
    setEdges(fresh.edges);
    setSelectedNodeId(null);

    const rafId = requestAnimationFrame(() => {
      fitView({ padding: 0.16, duration: 280 });
    });
    return () => cancelAnimationFrame(rafId);
  }, [workflow.id, workflow.nodes, workflow.edges, setNodes, setEdges, fitView]);

  // Update platform metadata inside nodes instantaneously without resetting coordinates
  useEffect(() => {
    setNodes((currentNodes) =>
      currentNodes.map((item) => ({
        ...item,
        data: {
          ...item.data,
          platform,
        },
      }))
    );
  }, [platform, setNodes]);

  // Keep React Flow selected state aligned with Inspector selection
  const displayNodes = useMemo(
    () =>
      nodes.map((n) => ({
        ...n,
        selected: n.id === selectedNodeId,
      })),
    [nodes, selectedNodeId]
  );

  const selectedWorkflowNode = useMemo(
    () => workflow.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [workflow.nodes, selectedNodeId]
  );

  const activeLegendTypes = useMemo(() => {
    const seen = new Set<WorkflowNodeType>();
    const ordered: WorkflowNodeType[] = [];
    for (const node of workflow.nodes) {
      if (!seen.has(node.type)) {
        seen.add(node.type);
        ordered.push(node.type);
      }
    }
    return ordered;
  }, [workflow.nodes]);

  const handleNodeClick: NodeMouseHandler<WorkflowFlowNode> = useCallback(
    (_event, clickedNode) => {
      setSelectedNodeId(clickedNode.id);
    },
    []
  );

  const handlePaneClick = useCallback(() => {
    setSelectedNodeId(null);
  }, []);

  const handleFitView = useCallback(() => {
    fitView({ padding: 0.16, duration: 280 });
  }, [fitView]);

  const handleResetLayout = useCallback(() => {
    const fresh = buildLayoutedGraph({ ...workflow, platform });
    setNodes(fresh.nodes);
    setEdges(fresh.edges);
    requestAnimationFrame(() => {
      fitView({ padding: 0.16, duration: 300 });
    });
  }, [workflow, platform, setNodes, setEdges, fitView]);

  const handleSelectNodeFromInspector = useCallback(
    (nodeId: string) => {
      setSelectedNodeId(nodeId);
      const target = nodes.find((n) => n.id === nodeId);
      if (target) {
        setCenter(
          target.position.x + WORKFLOW_NODE_WIDTH / 2,
          target.position.y + WORKFLOW_NODE_HEIGHT / 2,
          {
            zoom: 1,
            duration: 300,
          }
        );
      }
    },
    [nodes, setCenter]
  );

  return (
    <div className="print-card flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
      {/* Diagram Header Row: Title, Saved Status, and Save + Export Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3.5">
        <div className="min-w-0">
          {editingSavedTitle && (
            <div className="no-print mb-1 inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
              <BookmarkCheck className="h-3.5 w-3.5 shrink-0 text-blue-600" />
              <span className="truncate">
                Editing Saved Workflow: {editingSavedTitle}
              </span>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <h3 className="text-sm font-semibold text-slate-900">
              {workflow.title}
            </h3>
            <span className="text-xs text-slate-400" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-xs tabular-nums text-slate-500">
              {workflow.nodes.length} nodes · {workflow.branches.length}{' '}
              {workflow.branches.length === 1 ? 'path' : 'branches'}
            </span>
          </div>
          <p className="no-print mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
            <MousePointerClick className="h-3.5 w-3.5 shrink-0 text-blue-600" />
            <span>
              Drag nodes to reposition, pan or zoom the canvas, or click any node
              to inspect its platform configuration.
            </span>
          </p>
        </div>

        {/* Save & Export Actions Slot */}
        {headerActions && (
          <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
            {headerActions}
          </div>
        )}
      </div>

      {/* Inline Export Notice or Error Banner */}
      {exportErrorBanner && (
        <div className="no-print border-b border-slate-200">
          {exportErrorBanner}
        </div>
      )}

      {/* Canvas Utility Bar: Platform Switcher + Zoom / Fit / Reset */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-2">
        <div
          role="group"
          aria-label="Switch diagram platform labels"
          className="inline-flex flex-wrap items-center rounded-lg border border-slate-200 bg-white p-0.5"
        >
          {PLATFORM_OPTIONS.map((option) => {
            const isSelected = platform === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onPlatformChange(option.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {option.name}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => zoomIn({ duration: 180 })}
              title="Zoom In"
              aria-label="Zoom In"
              className="flex h-7 w-7 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => zoomOut({ duration: 180 })}
              title="Zoom Out"
              aria-label="Zoom Out"
              className="flex h-7 w-7 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleFitView}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span>Fit to Screen</span>
          </button>

          <button
            type="button"
            onClick={handleResetLayout}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Layout</span>
          </button>
        </div>
      </div>

      {/* Interactive Light Off-White Dotted Diagram + Right-Hand Node Inspector */}
      <div className="print-canvas-wrapper relative flex h-[620px] w-full bg-slate-50 lg:h-[660px]">
        <div
          ref={flowWrapperRef}
          className="relative h-full min-w-0 flex-1 bg-slate-50"
        >
          <ReactFlow
            className="light bg-slate-50"
            style={{ backgroundColor: '#f8fafc' }}
            nodes={displayNodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={handleNodeClick}
            onPaneClick={handlePaneClick}
            nodeTypes={NODE_TYPES}
            edgeTypes={EDGE_TYPES}
            fitView
            fitViewOptions={{ padding: 0.16 }}
            minZoom={0.35}
            maxZoom={1.75}
            proOptions={{ hideAttribution: true }}
            nodesConnectable={false}
            elementsSelectable
            panOnScroll={false}
            zoomOnScroll
          >
            <Background
              variant={BackgroundVariant.Dots}
              bgColor="#f8fafc"
              color="#cbd5e1"
              gap={20}
              size={1.4}
            />
          </ReactFlow>
        </div>

        {/* Right-Hand Node Inspector */}
        {selectedWorkflowNode && (
          <div className="no-print absolute inset-y-0 right-0 z-20 w-full max-w-[372px] shadow-xl lg:static lg:z-auto lg:w-[372px] lg:shrink-0 lg:shadow-none">
            <NodeInspector
              workflow={workflow}
              node={selectedWorkflowNode}
              platform={platform}
              onClose={() => setSelectedNodeId(null)}
              onSelectNode={handleSelectNodeFromInspector}
            />
          </div>
        )}
      </div>

      {/* Dedicated Non-Overlapping Legend Bar Below Canvas */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="text-[11px] font-semibold text-slate-400">
            Node Types
          </span>
          {activeLegendTypes.map((type) => {
            const spec = NODE_TYPE_SPECS[type];
            return (
              <div
                key={type}
                className="flex items-center gap-1.5 text-xs font-medium text-slate-600"
              >
                <span
                  className={`h-2.5 w-2.5 rounded-xs ${spec.accentTopBar}`}
                  aria-hidden="true"
                />
                <span>{spec.label}</span>
              </div>
            );
          })}
        </div>

        <span className="text-xs text-slate-500">
          Active tool labels:{' '}
          <span className="font-semibold text-slate-800">
            {PLATFORM_OPTIONS.find((p) => p.id === platform)?.name}
          </span>
        </span>
      </div>
    </div>
  );
}

export function WorkflowCanvas(props: WorkflowCanvasProps) {
  return (
    <ReactFlowProvider>
      <WorkflowCanvasInner {...props} />
    </ReactFlowProvider>
  );
}
