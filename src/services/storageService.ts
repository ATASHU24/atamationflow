import type {
  AutomationPlatform,
  SavedWorkflowRecord,
  WorkflowDefinition,
} from '../types/workflow';

export const SAVED_WORKFLOWS_STORAGE_KEY = 'atamationflow_saved_workflows_v1';

export interface SaveWorkflowInput {
  title: string;
  brief: string;
  platform: AutomationPlatform;
  workflow: WorkflowDefinition;
}

export interface UpdateWorkflowInput {
  title?: string;
  brief?: string;
  platform?: AutomationPlatform;
  workflow?: WorkflowDefinition;
}

export interface WorkflowStorageService {
  getAllSavedWorkflows(): SavedWorkflowRecord[];
  getSavedWorkflowById(id: string): SavedWorkflowRecord | null;
  saveWorkflow(input: SaveWorkflowInput): SavedWorkflowRecord;
  updateWorkflow(
    id: string,
    updates: UpdateWorkflowInput
  ): SavedWorkflowRecord | null;
  renameWorkflow(id: string, newTitle: string): SavedWorkflowRecord | null;
  deleteWorkflow(id: string): boolean;
}

const VALID_PLATFORMS: ReadonlySet<AutomationPlatform> = new Set([
  'zapier',
  'make',
  'n8n',
  'platform-independent',
]);

function generateRecordId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return `wf_${crypto.randomUUID()}`;
  }
  return `wf_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

function isValidSavedRecord(candidate: unknown): candidate is SavedWorkflowRecord {
  if (!candidate || typeof candidate !== 'object') return false;
  const record = candidate as Record<string, unknown>;

  if (
    typeof record.id !== 'string' ||
    !record.id.trim() ||
    typeof record.title !== 'string' ||
    typeof record.brief !== 'string' ||
    typeof record.createdAt !== 'string' ||
    typeof record.updatedAt !== 'string'
  ) {
    return false;
  }

  if (
    typeof record.platform !== 'string' ||
    !VALID_PLATFORMS.has(record.platform as AutomationPlatform)
  ) {
    return false;
  }

  const wf = record.workflow as Record<string, unknown> | undefined;
  if (
    !wf ||
    typeof wf !== 'object' ||
    !Array.isArray(wf.nodes) ||
    !Array.isArray(wf.edges) ||
    !wf.platformGuides ||
    typeof wf.platformGuides !== 'object'
  ) {
    return false;
  }

  return true;
}

function readRecordsFromStorage(): SavedWorkflowRecord[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return [];
    }
    const raw = window.localStorage.getItem(SAVED_WORKFLOWS_STORAGE_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter(isValidSavedRecord)
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
  } catch {
    // Gracefully handle corrupted JSON or restricted browser storage without crashing
    return [];
  }
}

function writeRecordsToStorage(records: SavedWorkflowRecord[]): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    window.localStorage.setItem(
      SAVED_WORKFLOWS_STORAGE_KEY,
      JSON.stringify(records)
    );
    return true;
  } catch {
    // Gracefully handle quota exceeded or disabled localStorage
    return false;
  }
}

export function getAllSavedWorkflows(): SavedWorkflowRecord[] {
  return readRecordsFromStorage();
}

export function getSavedWorkflowById(id: string): SavedWorkflowRecord | null {
  const records = readRecordsFromStorage();
  return records.find((record) => record.id === id) ?? null;
}

export function saveWorkflow(input: SaveWorkflowInput): SavedWorkflowRecord {
  const now = new Date().toISOString();
  const cleanTitle = input.title.trim() || input.workflow.title || 'Untitled Workflow';
  const cleanBrief = input.brief.trim() || input.workflow.sourceBrief;

  const syncedWorkflow: WorkflowDefinition = {
    ...input.workflow,
    title: cleanTitle,
    platform: input.platform,
    sourceBrief: cleanBrief,
  };

  const newRecord: SavedWorkflowRecord = {
    id: generateRecordId(),
    title: cleanTitle,
    brief: cleanBrief,
    platform: input.platform,
    workflow: syncedWorkflow,
    createdAt: now,
    updatedAt: now,
  };

  const existing = readRecordsFromStorage();
  writeRecordsToStorage([newRecord, ...existing]);
  return newRecord;
}

export function updateWorkflow(
  id: string,
  updates: UpdateWorkflowInput
): SavedWorkflowRecord | null {
  const existing = readRecordsFromStorage();
  const index = existing.findIndex((record) => record.id === id);
  if (index === -1) return null;

  const current = existing[index];
  const nextTitle =
    updates.title !== undefined
      ? updates.title.trim() || current.title
      : current.title;
  const nextBrief =
    updates.brief !== undefined ? updates.brief : current.brief;
  const nextPlatform = updates.platform ?? current.platform;
  const baseWorkflow = updates.workflow ?? current.workflow;

  const updatedRecord: SavedWorkflowRecord = {
    ...current,
    title: nextTitle,
    brief: nextBrief,
    platform: nextPlatform,
    workflow: {
      ...baseWorkflow,
      title: nextTitle,
      platform: nextPlatform,
      sourceBrief: nextBrief,
    },
    updatedAt: new Date().toISOString(),
  };

  const nextRecords = [...existing];
  nextRecords[index] = updatedRecord;
  nextRecords.sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
  writeRecordsToStorage(nextRecords);
  return updatedRecord;
}

export function renameWorkflow(
  id: string,
  newTitle: string
): SavedWorkflowRecord | null {
  const trimmed = newTitle.trim();
  if (!trimmed) return null;
  return updateWorkflow(id, { title: trimmed });
}

export function deleteWorkflow(id: string): boolean {
  const existing = readRecordsFromStorage();
  const filtered = existing.filter((record) => record.id !== id);
  if (filtered.length === existing.length) {
    return false;
  }
  writeRecordsToStorage(filtered);
  return true;
}

export interface StorageUsageInfo {
  count: number;
  bytes: number;
  formattedSize: string;
}

export function formatByteSize(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getStorageUsageInfo(): StorageUsageInfo {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { count: 0, bytes: 0, formattedSize: '0 B' };
    }
    const records = readRecordsFromStorage();
    const raw = window.localStorage.getItem(SAVED_WORKFLOWS_STORAGE_KEY) ?? '';
    const bytes =
      typeof Blob !== 'undefined' ? new Blob([raw]).size : raw.length * 2;
    return {
      count: records.length,
      bytes,
      formattedSize: formatByteSize(bytes),
    };
  } catch {
    return { count: 0, bytes: 0, formattedSize: '0 B' };
  }
}

export function clearAllSavedWorkflows(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    window.localStorage.removeItem(SAVED_WORKFLOWS_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export const storageService: WorkflowStorageService & {
  getStorageUsageInfo: typeof getStorageUsageInfo;
  clearAllSavedWorkflows: typeof clearAllSavedWorkflows;
} = {
  getAllSavedWorkflows,
  getSavedWorkflowById,
  saveWorkflow,
  updateWorkflow,
  renameWorkflow,
  deleteWorkflow,
  getStorageUsageInfo,
  clearAllSavedWorkflows,
};
