export type AutomationPlatform =
  | 'zapier'
  | 'make'
  | 'n8n'
  | 'platform-independent';

export type WorkflowNodeType =
  | 'trigger'
  | 'schedule'
  | 'action'
  | 'condition'
  | 'filter'
  | 'delay'
  | 'transform'
  | 'notification'
  | 'output';

export type EdgeOutcomeVariant = 'default' | 'branch' | 'yes' | 'no';

export interface PlatformNodeSpec {
  tool: string;
  operation: string;
  configTip: string;
  verifyInPlatform?: string;
  limitationNote?: string;
}

export type PlatformSpecMap = Record<AutomationPlatform, PlatformNodeSpec>;

export interface WorkflowNodeData {
  id: string;
  stepNumber: string;
  label: string;
  type: WorkflowNodeType;
  subtitle?: string;
  description: string;
  whyNeeded: string;
  connectionSummary: string;
  branchId?: string;
  branchName?: string;
  inputs: string[];
  outputs: string[];
  platformSpecs: PlatformSpecMap;
}

export interface WorkflowEdgeData {
  id: string;
  source: string;
  target: string;
  label?: string;
  variant?: EdgeOutcomeVariant;
  description?: string;
}

export interface WorkflowBranch {
  id: string;
  name: string;
  summary: string;
  accentColor: 'blue' | 'purple' | 'emerald' | 'amber';
  entryNodeId: string;
}

export interface WorkflowAssumption {
  id: string;
  category: 'Schedule' | 'Data Source' | 'Delivery' | 'Logic' | 'Missing Info';
  statement: string;
}

export interface ImplementationConfigField {
  field: string;
  valueExample: string;
}

export interface PlatformImplementationStep {
  stepNumber: string;
  title: string;
  appOrService: string;
  triggerOrActionName: string;
  verifyModuleName?: string;
  configurationFields: ImplementationConfigField[];
  nextConnection: string;
  tip?: string;
}

export interface PlatformLimitationNote {
  title: string;
  detail: string;
  alternative: string;
}

export interface PlatformImplementationGuide {
  platform: AutomationPlatform;
  overview: string;
  architectureNote: string;
  verificationNotices: string[];
  limitationsAndAlternatives: PlatformLimitationNote[];
  steps: PlatformImplementationStep[];
}

export interface WorkflowDefinition {
  id: string;
  templateId?: string;
  title: string;
  objective: string;
  summary: string;
  branchExplanation: string;
  sourceBrief: string;
  platform: AutomationPlatform;
  isDemoData: boolean;
  triggerNodeId: string;
  branches: WorkflowBranch[];
  nodes: WorkflowNodeData[];
  edges: WorkflowEdgeData[];
  assumptions: WorkflowAssumption[];
  missingInfo: string[];
  platformGuides: Record<AutomationPlatform, PlatformImplementationGuide>;
}

export interface WorkflowTemplate {
  id: string;
  title: string;
  category: string;
  complexity: 'Beginner' | 'Multi-Branch';
  shortDescription: string;
  expectedOutcome: string;
  suitablePlatforms: AutomationPlatform[];
  brief: string;
  matchKeywords: string[][];
  buildWorkflow: (platform: AutomationPlatform) => WorkflowDefinition;
}

export interface WorkflowValidationIssue {
  severity: 'error' | 'warning';
  code: string;
  message: string;
}

export interface WorkflowValidationResult {
  valid: boolean;
  issues: WorkflowValidationIssue[];
}

export type WorkflowGenerationStatus =
  | 'success'
  | 'clarification_needed'
  | 'demo_mismatch'
  | 'validation_error';

export interface WorkflowGenerationResponse {
  status: WorkflowGenerationStatus;
  workflow?: WorkflowDefinition;
  validation?: WorkflowValidationResult;
  message: string;
  suggestions?: string[];
  source: 'demonstration-mode' | 'live-ai';
}

export interface SavedWorkflowRecord {
  id: string;
  title: string;
  brief: string;
  platform: AutomationPlatform;
  workflow: WorkflowDefinition;
  createdAt: string;
  updatedAt: string;
}

export type SidebarSectionId =
  | 'dashboard'
  | 'new-workflow'
  | 'my-workflows'
  | 'templates'
  | 'how-it-works'
  | 'settings';
