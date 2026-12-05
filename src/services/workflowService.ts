import {
  WORKFLOW_TEMPLATES,
  buildAbujaJosWeatherWorkflow,
  getTemplateById,
} from '../data/demoWorkflows';
import type {
  AutomationPlatform,
  WorkflowDefinition,
  WorkflowGenerationResponse,
  WorkflowTemplate,
} from '../types/workflow';
import { validateWorkflow } from '../utils/validateWorkflow';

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

function findExactTemplate(brief: string): WorkflowTemplate | null {
  const normalized = normalizeText(brief);
  for (const template of WORKFLOW_TEMPLATES) {
    if (normalizeText(template.brief) === normalized) {
      return template;
    }
  }
  return null;
}

class HybridWorkflowService implements WorkflowService {
  readonly mode = 'live' as const;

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
        'Loaded validated starter workflow: Daily Abuja & Jos Weather Alert Automation.',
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
        message: `Template "${templateId}" could not be found in local starter data.`,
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
      message: `Loaded validated starter workflow: ${workflow.title}.`,
      source: 'demonstration-mode',
    };
  }

  async generateFromBrief(
    brief: string,
    platform: AutomationPlatform,
    _selectedTemplateId?: string | null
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
        source: 'live-ai',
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
        source: 'live-ai',
      };
    }

    // Load instant local version if user submitted an exact unmodified starter template brief
    const exactTemplate = findExactTemplate(trimmed);
    if (exactTemplate) {
      return this.loadTemplateWorkflow(exactTemplate.id, platform);
    }

    // Call the live Netlify Serverless Function backed by Gemini
    try {
      const response = await fetch('/.netlify/functions/generate-workflow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brief: trimmed, platform }),
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok || !payload.workflow) {
        return {
          status: 'validation_error',
          message:
            payload.error ||
            'Live AI generation could not complete. Check that GEMINI_API_KEY is configured in Netlify.',
          suggestions: [
            'Verify GEMINI_API_KEY is saved in Netlify Environment Variables and redeploy.',
            'Try simplifying your brief into clear trigger, action, and condition sentences.',
          ],
          source: 'live-ai',
        };
      }

      const workflow: WorkflowDefinition = {
        ...payload.workflow,
        platform,
        sourceBrief: trimmed,
        isDemoData: false,
      };

      const validation = validateWorkflow(workflow);
      if (!validation.valid) {
        return {
          status: 'validation_error',
          validation,
          message:
            'Gemini returned a workflow with a structural issue. Try clicking Generate Workflow again or clarifying the steps in your brief.',
          suggestions: validation.issues.map((issue) => issue.message),
          source: 'live-ai',
        };
      }

      return {
        status: 'success',
        workflow,
        validation,
        message: `Generated live AI workflow with Gemini: ${workflow.title}.`,
        source: 'live-ai',
      };
    } catch {
      return {
        status: 'demo_mismatch',
        message:
          'Could not reach the live Gemini function. If you are viewing this outside Netlify, only the 7 built-in starter templates are available.',
        suggestions: [
          'Open your live Netlify URL to generate custom workflows with Gemini AI.',
          'Or choose one of the 7 built-in starter workflows on the Templates page.',
        ],
        source: 'demonstration-mode',
      };
    }
  }
}

export const workflowService: WorkflowService = new HybridWorkflowService();
