import {
  WORKFLOW_TEMPLATES,
  buildAbujaJosWeatherWorkflow,
  getTemplateById,
} from '../data/demoWorkflows';
import type {
  AutomationPlatform,
  WorkflowGenerationResponse,
  WorkflowTemplate,
} from '../types/workflow';
import { validateWorkflow } from '../utils/validateWorkflow';

/**
 * Abstraction interface for workflow generation providers.
 * Pass 1 & 2 use DemonstrationWorkflowService with validated local templates.
 * A future pass can plug in a server-side Gemini endpoint here without rewriting UI components.
 */
export interface WorkflowService {
  readonly mode: 'demonstration' | 'live';
  generateFromBrief(
    brief: string,
    platform: AutomationPlatform,
    selectedTemplateId?: string | null
  ): Promise<WorkflowGenerationResponse>;
  loadDemoWorkflow(platform: AutomationPlatform): WorkflowGenerationResponse;
  loadTemplateWorkflow(
    templateId: string,
    platform: AutomationPlatform
  ): WorkflowGenerationResponse;
}

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

function isBriefTooShort(brief: string): boolean {
  const cleaned = normalizeText(brief);
  if (cleaned.length < 24) return true;
  const wordCount = cleaned.split(' ').filter(Boolean).length;
  return wordCount < 6;
}

function findMatchingTemplate(
  brief: string,
  selectedTemplateId?: string | null
): WorkflowTemplate | null {
  const normalized = normalizeText(brief);

  // 1. Exact brief match across all 7 templates
  for (const template of WORKFLOW_TEMPLATES) {
    if (normalizeText(template.brief) === normalized) {
      return template;
    }
  }

  // 2. If the user came from "Use Template" and lightly edited the brief, check if their
  //    edited text still matches that template's keyword groups first.
  if (selectedTemplateId) {
    const hinted = getTemplateById(selectedTemplateId);
    if (
      hinted &&
      hinted.matchKeywords.some((group) =>
        group.every((kw) => normalized.includes(kw))
      )
    ) {
      return hinted;
    }
  }

  // 3. Keyword group match across all 7 validated templates
  for (const template of WORKFLOW_TEMPLATES) {
    const matched = template.matchKeywords.some((group) =>
      group.every((kw) => normalized.includes(kw))
    );
    if (matched) {
      return template;
    }
  }

  return null;
}

class DemonstrationWorkflowService implements WorkflowService {
  readonly mode = 'demonstration' as const;

  loadDemoWorkflow(platform: AutomationPlatform): WorkflowGenerationResponse {
    const workflow = buildAbujaJosWeatherWorkflow(platform);
    const validation = validateWorkflow(workflow);

    if (!validation.valid) {
      return {
        status: 'validation_error',
        validation,
        message:
          'The demonstration workflow failed structural validation and could not be rendered.',
        source: 'demonstration-mode',
      };
    }

    return {
      status: 'success',
      workflow,
      validation,
      message:
        'Loaded validated Demonstration Mode workflow: Daily Abuja & Jos Weather Alert Automation.',
      source: 'demonstration-mode',
    };
  }

  loadTemplateWorkflow(
    templateId: string,
    platform: AutomationPlatform
  ): WorkflowGenerationResponse {
    const template = getTemplateById(templateId);
    if (!template) {
      return {
        status: 'validation_error',
        message: `Template "${templateId}" could not be found in local demonstration data.`,
        source: 'demonstration-mode',
      };
    }

    const workflow = template.buildWorkflow(platform);
    const validation = validateWorkflow(workflow);

    if (!validation.valid) {
      return {
        status: 'validation_error',
        validation,
        message: `Template "${template.title}" failed structural validation and could not be rendered.`,
        source: 'demonstration-mode',
      };
    }

    return {
      status: 'success',
      workflow,
      validation,
      message: `Loaded validated Demonstration Mode workflow: ${workflow.title}.`,
      source: 'demonstration-mode',
    };
  }

  async generateFromBrief(
    brief: string,
    platform: AutomationPlatform,
    selectedTemplateId?: string | null
  ): Promise<WorkflowGenerationResponse> {
    const trimmed = brief.trim();

    if (!trimmed) {
      return {
        status: 'clarification_needed',
        message:
          'Please describe your automation brief before generating a workflow.',
        suggestions: [
          'What event or schedule should trigger the automation (e.g., every morning at 7 AM or new form submission)?',
          'Which actions or lookups should run next?',
          'Are there any conditions, thresholds, or parallel branches?',
          'Who should receive the final output or notification?',
        ],
        source: 'demonstration-mode',
      };
    }

    if (isBriefTooShort(trimmed)) {
      return {
        status: 'clarification_needed',
        message:
          'Your brief is too short to map into a reliable automation diagram. Add a trigger, at least one action or condition, and the expected final result.',
        suggestions: [
          'Specify when the workflow starts (schedule, webhook, form submission, or incoming email).',
          'List each step or decision rule clearly (if/otherwise outcomes).',
          'Or pick one of the 7 ready-to-use workflows from the Templates library.',
        ],
        source: 'demonstration-mode',
      };
    }

    const matchedTemplate = findMatchingTemplate(trimmed, selectedTemplateId);
    if (matchedTemplate) {
      return this.loadTemplateWorkflow(matchedTemplate.id, platform);
    }

    return {
      status: 'demo_mismatch',
      message:
        'Live AI brief parsing is not connected yet in Demonstration Mode. Rather than inventing a fake workflow from your custom brief, ATAMATIONFLOW only renders validated local sample workflows right now.',
      suggestions: [
        'Load the Abuja & Jos Weather demonstration workflow below to inspect parallel branching, conditions, and platform guides.',
        'Or open the Templates page to explore 7 complete beginner-friendly automation workflows.',
      ],
      source: 'demonstration-mode',
    };
  }
}

export const workflowService: WorkflowService =
  new DemonstrationWorkflowService();
