import type { AutomationPlatform, WorkflowTemplate } from '../types/workflow';
import {
  ABUJA_JOS_WEATHER_BRIEF,
  buildAbujaJosWeatherWorkflow,
} from './abujaJosWorkflow';
import {
  GOOGLE_FORMS_TO_SHEETS_BRIEF,
  NEW_CUSTOMER_WELCOME_BRIEF,
  NEW_EMAIL_CREATE_TASK_BRIEF,
  buildGoogleFormsToSheetsWorkflow,
  buildNewCustomerWelcomeWorkflow,
  buildNewEmailCreateTaskWorkflow,
} from './beginnerTemplates';
import {
  APPOINTMENT_REMINDER_BRIEF,
  NEW_SOCIAL_POST_BRIEF,
  WEBSITE_ENQUIRY_BRIEF,
  buildAppointmentReminderWorkflow,
  buildNewSocialPostWorkflow,
  buildWebsiteEnquiryWorkflow,
} from './beginnerTemplatesExtra';

export { ABUJA_JOS_WEATHER_BRIEF, buildAbujaJosWeatherWorkflow };

export const PLATFORM_OPTIONS: Array<{
  id: AutomationPlatform;
  name: string;
  shortDescription: string;
  terminology: string;
}> = [
  {
    id: 'zapier',
    name: 'Zapier',
    shortDescription: 'Zaps, Paths & Schedules',
    terminology: 'Zap with Paths',
  },
  {
    id: 'make',
    name: 'Make.com',
    shortDescription: 'Scenarios, Routers & Filters',
    terminology: 'Scenario with Routers',
  },
  {
    id: 'n8n',
    name: 'n8n',
    shortDescription: 'Nodes, Parallel Wires & IFs',
    terminology: 'Node-Based Workflow',
  },
  {
    id: 'platform-independent',
    name: 'Platform Independent',
    shortDescription: 'Universal Blueprint Architecture',
    terminology: 'Agnostic Blueprint',
  },
];

export const WORKFLOW_TEMPLATES: WorkflowTemplate[] = [
  {
    id: 'google-forms-to-sheets',
    title: 'Google Forms Submission → Google Sheets Record',
    category: 'Data Capture',
    complexity: 'Beginner',
    shortDescription:
      'Automatically clean, validate, and log every new Google Forms response into an organized Google Sheets tracker.',
    expectedOutcome:
      'Every valid form submission is formatted and appended as a clean spreadsheet row with zero manual copy-pasting.',
    suitablePlatforms: ['zapier', 'make', 'n8n', 'platform-independent'],
    brief: GOOGLE_FORMS_TO_SHEETS_BRIEF,
    matchKeywords: [
      ['google form', 'google sheet'],
      ['form', 'sheet', 'record'],
      ['forms', 'spreadsheet'],
    ],
    buildWorkflow: buildGoogleFormsToSheetsWorkflow,
  },
  {
    id: 'new-customer-welcome-email',
    title: 'New Customer → Welcome Email',
    category: 'Customer Onboarding',
    complexity: 'Beginner',
    shortDescription:
      'Check email opt-in consent whenever a new customer signs up and send a personalized welcome email or log opt-out compliance.',
    expectedOutcome:
      'Opted-in customers receive an instant onboarding email while opted-out signups are cleanly logged without emailing.',
    suitablePlatforms: ['zapier', 'make', 'n8n', 'platform-independent'],
    brief: NEW_CUSTOMER_WELCOME_BRIEF,
    matchKeywords: [
      ['new customer', 'welcome email'],
      ['customer', 'welcome', 'opt'],
      ['customer', 'onboarding email'],
    ],
    buildWorkflow: buildNewCustomerWelcomeWorkflow,
  },
  {
    id: 'new-email-create-task',
    title: 'New Email → Create a Task',
    category: 'Productivity',
    complexity: 'Beginner',
    shortDescription:
      'Turn incoming emails labeled "Action Required" into tracked tasks with an automatic 2-day due date and Slack confirmation.',
    expectedOutcome:
      'Important client emails automatically become scheduled tasks in your task manager with team visibility in Slack.',
    suitablePlatforms: ['zapier', 'make', 'n8n', 'platform-independent'],
    brief: NEW_EMAIL_CREATE_TASK_BRIEF,
    matchKeywords: [
      ['email', 'task'],
      ['action required', 'task'],
      ['inbox', 'create a task'],
    ],
    buildWorkflow: buildNewEmailCreateTaskWorkflow,
  },
  {
    id: 'daily-weather-email',
    title: 'Daily Weather Update → Email Notification',
    category: 'Scheduled Alerts · Multi-Branch Showcase',
    complexity: 'Multi-Branch',
    shortDescription:
      'Run at 7:00 AM daily across two independent parallel branches for Abuja (< 20°C for Joshua) and Jos (< 18°C for Grace).',
    expectedOutcome:
      'Joshua and Grace each receive tailored cold-weather warnings or normal updates independently every morning at 7:00 AM.',
    suitablePlatforms: ['zapier', 'make', 'n8n', 'platform-independent'],
    brief: ABUJA_JOS_WEATHER_BRIEF,
    matchKeywords: [
      ['abuja', 'jos'],
      ['abuja', 'weather'],
      ['jos', 'weather'],
      ['joshua', 'grace'],
    ],
    buildWorkflow: buildAbujaJosWeatherWorkflow,
  },
  {
    id: 'appointment-date-reminder',
    title: 'Appointment Date → Reminder Notification',
    category: 'Scheduling',
    complexity: 'Beginner',
    shortDescription:
      'Check tomorrow’s Google Calendar appointments every morning at 9:00 AM and email clients a 24-hour reminder.',
    expectedOutcome:
      'Clients receive timely appointment reminders with date, time, and location while empty calendar days exit cleanly.',
    suitablePlatforms: ['zapier', 'make', 'n8n', 'platform-independent'],
    brief: APPOINTMENT_REMINDER_BRIEF,
    matchKeywords: [
      ['appointment', 'reminder'],
      ['calendar', 'tomorrow', 'reminder'],
      ['24-hour reminder'],
    ],
    buildWorkflow: buildAppointmentReminderWorkflow,
  },
  {
    id: 'new-social-post-notification',
    title: 'New Social Media Post → Notification',
    category: 'Marketing',
    complexity: 'Multi-Branch',
    shortDescription:
      'Detect newly published brand posts, format a short caption preview, notify Slack, and archive the live link in Google Sheets.',
    expectedOutcome:
      'Marketing teammates are alerted immediately to engage with new posts while every live URL is archived automatically.',
    suitablePlatforms: ['zapier', 'make', 'n8n', 'platform-independent'],
    brief: NEW_SOCIAL_POST_BRIEF,
    matchKeywords: [
      ['social media post', 'notify'],
      ['instagram', 'linkedin', 'slack'],
      ['social', 'post', 'slack'],
    ],
    buildWorkflow: buildNewSocialPostWorkflow,
  },
  {
    id: 'new-website-enquiry-notification',
    title: 'New Website Enquiry → Customer Notification',
    category: 'Lead Management',
    complexity: 'Multi-Branch',
    shortDescription:
      'Send visitors an instant confirmation email on enquiry submission while simultaneously triaging Urgent vs standard leads.',
    expectedOutcome:
      'Visitors receive an instant reply, urgent enquiries alert the sales lead right away, and standard leads are queued cleanly.',
    suitablePlatforms: ['zapier', 'make', 'n8n', 'platform-independent'],
    brief: WEBSITE_ENQUIRY_BRIEF,
    matchKeywords: [
      ['website enquiry', 'confirmation'],
      ['enquiry', 'urgent'],
      ['enquiry', 'customer'],
    ],
    buildWorkflow: buildWebsiteEnquiryWorkflow,
  },
];

export function getTemplateById(id: string): WorkflowTemplate | undefined {
  return WORKFLOW_TEMPLATES.find((template) => template.id === id);
}
