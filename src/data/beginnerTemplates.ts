import type {
  AutomationPlatform,
  WorkflowDefinition,
} from '../types/workflow';

// Template 1: Google Forms Submission -> Google Sheets Record
export const GOOGLE_FORMS_TO_SHEETS_BRIEF =
  'Whenever a user submits our Google Form, clean up and standardize their submission timestamp and name, check that an email address was provided, and append a new structured record row into our Google Sheets tracking spreadsheet.';

export function buildGoogleFormsToSheetsWorkflow(
  platform: AutomationPlatform
): WorkflowDefinition {
  return {
    id: 'demo-google-forms-sheets',
    templateId: 'google-forms-to-sheets',
    title: 'Google Forms Submission to Google Sheets Record',
    objective:
      'Automatically capture every new Google Forms response, standardize key fields, verify an email address exists, and log a clean row in Google Sheets without manual copy-pasting.',
    summary:
      'Triggers on every new Google Form submission, normalizes fields, filters out incomplete entries missing an email address, and writes a structured row to Google Sheets.',
    branchExplanation:
      'This is a straightforward linear pipeline with a single validation gate: responses with a valid email continue to Google Sheets, while empty or malformed submissions stop safely before cluttering your spreadsheet.',
    sourceBrief: GOOGLE_FORMS_TO_SHEETS_BRIEF,
    platform,
    isDemoData: true,
    triggerNodeId: 'gf-trigger',
    branches: [
      {
        id: 'branch-main-record',
        name: 'Primary Recording Flow',
        summary:
          'Captures form submission, formats fields, checks for email presence, and appends a spreadsheet row.',
        accentColor: 'blue',
        entryNodeId: 'gf-transform',
      },
    ],
    nodes: [
      {
        id: 'gf-trigger',
        stepNumber: '01',
        label: 'New Google Form Submission',
        type: 'trigger',
        subtitle: 'Fires when a form response arrives',
        description:
          'Watches the selected Google Form and starts the workflow whenever a respondent clicks Submit.',
        whyNeeded:
          'Replaces checking form responses manually and ensures every submission is captured promptly.',
        connectionSummary:
          'Sends raw form answers to Step 02 (Format & Standardize Fields).',
        inputs: ['Connected Google Form ID', 'Form response payload'],
        outputs: [
          'respondent_name (string)',
          'respondent_email (string)',
          'submission_timestamp (ISO string)',
          'form_answers (object)',
        ],
        platformSpecs: {
          zapier: {
            tool: 'Google Forms',
            operation: 'New Form Response',
            configTip:
              'Select your exact Form in the Trigger setup and click Test Trigger to pull a real sample response.',
          },
          make: {
            tool: 'Google Forms',
            operation: 'Watch Responses',
            configTip:
              'Connect your Google account, pick the Form ID, and set polling interval (e.g., every 15 minutes).',
            verifyInPlatform:
              'Verify in Make.com whether "Watch Responses" or watching the linked Google Sheet is faster for your plan.',
          },
          n8n: {
            tool: 'Google Sheets Trigger (Linked Form Sheet)',
            operation: 'Row Added (Form Responses 1)',
            configTip:
              'n8n triggers Google Forms reliably by linking the Form to a response sheet or using a Webhook via Google Apps Script.',
            verifyInPlatform:
              'Verify whether you want to trigger from the Form’s response sheet or an Apps Script Webhook node in n8n.',
          },
          'platform-independent': {
            tool: 'Form Submission Trigger',
            operation: 'On New Form Response',
            configTip:
              'Listen for new form submissions via polling or webhook callback.',
          },
        },
      },
      {
        id: 'gf-transform',
        stepNumber: '02',
        label: 'Format Name & Submission Date',
        type: 'transform',
        subtitle: 'Trim spaces · Format YYYY-MM-DD',
        description:
          'Trims extra whitespace from the respondent’s name and email, and formats the raw timestamp into a clean readable date.',
        whyNeeded:
          'Form inputs often include accidental spaces or messy timestamps that break spreadsheet sorting and formulas.',
        connectionSummary:
          'Passes cleaned fields to Step 03 (Email Address Provided?).',
        inputs: ['respondent_name', 'respondent_email', 'submission_timestamp'],
        outputs: ['clean_name (string)', 'clean_email (string)', 'formatted_date (YYYY-MM-DD)'],
        platformSpecs: {
          zapier: {
            tool: 'Formatter by Zapier',
            operation: 'Text (Trim Whitespace) & Date / Time (Format)',
            configTip:
              'Format the submission date into YYYY-MM-DD and lowercase/trim the email field.',
          },
          make: {
            tool: 'Tools (Set Multiple Variables)',
            operation: 'trim() & formatDate() Functions',
            configTip:
              'Use `trim(lower(email))` and `formatDate(timestamp; YYYY-MM-DD)` inline or inside Set Multiple Variables.',
          },
          n8n: {
            tool: 'Edit Fields (Set) Node',
            operation: 'Clean & Normalize Values',
            configTip:
              'Use expressions like `{{ $json.email.trim().toLowerCase() }}` and `{{ $now.toFormat("yyyy-MM-dd") }}`.',
          },
          'platform-independent': {
            tool: 'Data Transform',
            operation: 'Normalize Text & Date',
            configTip:
              'Trim whitespace, lowercase email addresses, and format dates consistently.',
          },
        },
      },
      {
        id: 'gf-filter',
        stepNumber: '03',
        label: 'Email Address Provided?',
        type: 'filter',
        subtitle: 'Continue only if clean_email exists',
        description:
          'Checks that the cleaned email field is non-empty and contains an "@" symbol before writing to the master tracker.',
        whyNeeded:
          'Prevents blank test entries or incomplete submissions from polluting your Google Sheets database.',
        connectionSummary:
          'If valid, continues to Step 04 (Append Record to Google Sheets); otherwise stops quietly.',
        inputs: ['clean_email (string)'],
        outputs: ['Validated submission bundle'],
        platformSpecs: {
          zapier: {
            tool: 'Filter by Zapier',
            operation: 'Only Continue If (Email Exists & Contains @)',
            configTip:
              'Set condition: clean_email → Exists AND Contains → "@".',
          },
          make: {
            tool: 'Make Route Filter',
            operation: 'Filter between Tools & Google Sheets',
            configTip:
              'Click the wrench icon on the connecting line and set `clean_email` Contains `@` (case-insensitive).',
          },
          n8n: {
            tool: 'Filter Node',
            operation: 'Keep Items Where Email Contains @',
            configTip:
              'Set String condition `{{ $json.clean_email }}` contains `@` so invalid items are discarded cleanly.',
          },
          'platform-independent': {
            tool: 'Validation Filter',
            operation: 'Require Valid Email Field',
            configTip:
              'Halt execution if required contact fields are missing.',
          },
        },
      },
      {
        id: 'gf-sheets-output',
        stepNumber: '04',
        label: 'Append Record to Google Sheets',
        type: 'output',
        subtitle: 'Create structured spreadsheet row',
        description:
          'Adds a new row at the bottom of your designated Google Sheets tab with columns mapped for Date, Full Name, Email, and Form Details.',
        whyNeeded:
          'Creates a single organized, searchable record in Google Sheets ready for team review or reporting.',
        connectionSummary:
          'Terminal step — the submission is safely recorded in Google Sheets.',
        inputs: ['formatted_date', 'clean_name', 'clean_email', 'form_answers'],
        outputs: ['Created spreadsheet row number', 'Updated sheet URL'],
        platformSpecs: {
          zapier: {
            tool: 'Google Sheets',
            operation: 'Create Spreadsheet Row',
            configTip:
              'Ensure row 1 of your spreadsheet has clear header names before mapping columns in Zapier.',
          },
          make: {
            tool: 'Google Sheets',
            operation: 'Add a Row',
            configTip:
              'Choose Spreadsheet ID, Sheet Name, set "Table contains headers" to Yes, and map each cleaned variable.',
          },
          n8n: {
            tool: 'Google Sheets',
            operation: 'Append Row in Sheet',
            configTip:
              'Use "Map Each Column Manually" and bind Date, Name, Email, and Notes from the Edit Fields node.',
          },
          'platform-independent': {
            tool: 'Spreadsheet Output',
            operation: 'Append Row to Target Sheet',
            configTip:
              'Insert one structured row per validated submission matching the sheet’s column headers.',
          },
        },
      },
    ],
    edges: [
      {
        id: 'gf-e1',
        source: 'gf-trigger',
        target: 'gf-transform',
        variant: 'default',
      },
      {
        id: 'gf-e2',
        source: 'gf-transform',
        target: 'gf-filter',
        variant: 'default',
      },
      {
        id: 'gf-e3',
        source: 'gf-filter',
        target: 'gf-sheets-output',
        label: 'Valid Email',
        variant: 'yes',
      },
    ],
    assumptions: [
      {
        id: 'gf-a1',
        category: 'Data Source',
        statement:
          'The target Google Sheet already has a header row in Row 1 (e.g., Date, Name, Email, Details).',
      },
      {
        id: 'gf-a2',
        category: 'Logic',
        statement:
          'Submissions without an email address are intentionally filtered out rather than logged.',
      },
    ],
    missingInfo: [
      'Exact Google Form questions and target Google Sheets column headers.',
    ],
    platformGuides: {
      zapier: {
        platform: 'zapier',
        overview:
          'Connect Google Forms to Google Sheets with Formatter by Zapier and Filter by Zapier in between for clean, validated rows.',
        architectureNote:
          'Note that multi-step Zaps (more than 2 steps) require a paid Zapier plan. On Zapier’s Free plan, you can connect Google Forms directly to Google Sheets as a 2-step Zap and mark Email as "Required" inside Google Forms.',
        verificationNotices: [
          'Confirm Row 1 headers exist in your Google Sheet before selecting the worksheet in Zapier.',
        ],
        limitationsAndAlternatives: [
          {
            title: 'Multi-step Zaps require a paid Zapier plan',
            detail:
              'Adding Formatter and Filter steps makes this a 4-step Zap.',
            alternative:
              'On the Zapier Free plan, remove steps 2 and 3, make Email a required field in Google Forms itself, and use a direct 2-step Form → Sheets Zap.',
          },
        ],
        steps: [
          {
            stepNumber: '01',
            title: 'Trigger on New Form Response',
            appOrService: 'Google Forms',
            triggerOrActionName: 'New Form Response',
            configurationFields: [
              { field: 'Form', valueExample: 'Customer Feedback / Intake Form' },
            ],
            nextConnection: 'Connect to Formatter by Zapier.',
          },
          {
            stepNumber: '02',
            title: 'Clean Name, Email & Date',
            appOrService: 'Formatter by Zapier',
            triggerOrActionName: 'Text (Trim) / Date / Time (Format)',
            configurationFields: [
              { field: 'Input', valueExample: '{{1.Timestamp}} & {{1.Email}}' },
              { field: 'To Format', valueExample: 'YYYY-MM-DD' },
            ],
            nextConnection: 'Connect to Filter by Zapier.',
          },
          {
            stepNumber: '03',
            title: 'Verify Email Exists',
            appOrService: 'Filter by Zapier',
            triggerOrActionName: 'Only Continue If…',
            configurationFields: [
              { field: 'Rule', valueExample: 'Clean Email → Contains → @' },
            ],
            nextConnection: 'Connect to Google Sheets.',
          },
          {
            stepNumber: '04',
            title: 'Append Row to Google Sheets',
            appOrService: 'Google Sheets',
            triggerOrActionName: 'Create Spreadsheet Row',
            configurationFields: [
              { field: 'Spreadsheet & Worksheet', valueExample: 'Form Tracker → Master Records' },
              { field: 'Column Mappings', valueExample: 'Date={{2.Date}}, Name={{1.Name}}, Email={{2.Email}}' },
            ],
            nextConnection: 'Workflow finishes after the row is appended.',
          },
        ],
      },
      make: {
        platform: 'make',
        overview:
          'Watch new Google Form responses, clean fields with Make built-in functions, filter out missing emails on the connector line, and add a row in Google Sheets.',
        architectureNote:
          'Make.com allows inline formulas (`trim()`, `formatDate()`) directly inside the Google Sheets module, which can save operations if you prefer a compact 2-module scenario.',
        verificationNotices: [
          'Verify whether your Google Form is already linked to a response sheet—watching the Form via "Google Forms > Watch Responses" works best for standalone forms.',
        ],
        limitationsAndAlternatives: [
          {
            title: 'Polling delay on scheduled triggers',
            detail:
              'Google Forms "Watch Responses" runs on your scenario polling interval rather than instantly.',
            alternative:
              'Use a Google Apps Script `onFormSubmit` trigger posting to a Make "Custom Webhook" for instant (< 2 second) execution.',
          },
        ],
        steps: [
          {
            stepNumber: '01',
            title: 'Watch Google Form Responses',
            appOrService: 'Google Forms',
            triggerOrActionName: 'Watch Responses',
            configurationFields: [
              { field: 'Form ID', valueExample: 'Select from dropdown' },
              { field: 'Limit', valueExample: '10 per cycle' },
            ],
            nextConnection: 'Connect to Tools > Set Multiple Variables.',
          },
          {
            stepNumber: '02',
            title: 'Standardize Fields & Filter Email',
            appOrService: 'Tools + Route Filter',
            triggerOrActionName: 'Set Multiple Variables + Connector Filter',
            configurationFields: [
              { field: 'clean_email', valueExample: '{{trim(lower(1.email))}}' },
              { field: 'formatted_date', valueExample: '{{formatDate(1.createTime; "YYYY-MM-DD")}}' },
              { field: 'Filter Condition', valueExample: 'clean_email Contains "@"' },
            ],
            nextConnection: 'Connect filtered route to Google Sheets.',
          },
          {
            stepNumber: '03',
            title: 'Add Row to Google Sheets',
            appOrService: 'Google Sheets',
            triggerOrActionName: 'Add a Row',
            configurationFields: [
              { field: 'Spreadsheet & Sheet', valueExample: 'Form Tracker → Master Records' },
              { field: 'Values', valueExample: 'Date={{2.formatted_date}}, Email={{2.clean_email}}' },
            ],
            nextConnection: 'Scenario completes once the row is added.',
          },
        ],
      },
      n8n: {
        platform: 'n8n',
        overview:
          'Trigger from the Google Form’s linked sheet (or Apps Script Webhook), normalize values in Edit Fields (Set), validate with a Filter node, and append to your master Google Sheet.',
        architectureNote:
          'n8n does not ship a standalone Google Forms polling trigger by default; the standard verified pattern is triggering on the Form’s linked Google Sheet or sending an Apps Script Webhook.',
        verificationNotices: [
          'Verify in Google Forms → Responses tab that "Link to Sheets" is enabled if using the Google Sheets Trigger node.',
        ],
        limitationsAndAlternatives: [
          {
            title: 'No native Google Forms polling trigger in core n8n',
            detail:
              'Unlike Zapier and Make, n8n connects via the linked Google Sheet or a Webhook.',
            alternative:
              'Use an n8n Webhook Trigger with a 10-line Google Apps Script `onFormSubmit` snippet for instant real-time triggers.',
          },
        ],
        steps: [
          {
            stepNumber: '01',
            title: 'Trigger on New Form Entry',
            appOrService: 'Google Sheets Trigger (or Webhook)',
            triggerOrActionName: 'Row Added',
            verifyModuleName:
              'Verify you selected the "Form Responses 1" tab linked to your Google Form.',
            configurationFields: [
              { field: 'Trigger On', valueExample: 'Row Added' },
              { field: 'Poll Times', valueExample: 'Every Minute' },
            ],
            nextConnection: 'Wire to Edit Fields (Set) node.',
          },
          {
            stepNumber: '02',
            title: 'Normalize Fields & Filter Email',
            appOrService: 'Edit Fields (Set) → Filter Node',
            triggerOrActionName: 'Set Fields → Filter (Contains @)',
            configurationFields: [
              { field: 'clean_email', valueExample: '{{ ($json.Email || "").trim().toLowerCase() }}' },
              { field: 'Filter Condition', valueExample: '{{ $json.clean_email }} contains "@"' },
            ],
            nextConnection: 'Wire kept items to Google Sheets node.',
          },
          {
            stepNumber: '03',
            title: 'Append Row to Master Sheet',
            appOrService: 'Google Sheets',
            triggerOrActionName: 'Append Row in Sheet',
            configurationFields: [
              { field: 'Mapping Column Mode', valueExample: 'Map Each Column Manually' },
              { field: 'Email Column', valueExample: '{{ $json.clean_email }}' },
            ],
            nextConnection: 'Workflow finishes cleanly.',
          },
        ],
      },
      'platform-independent': {
        platform: 'platform-independent',
        overview:
          'Capture each form submission, normalize text/date formats, verify a valid email is present, and append a clean row to your target spreadsheet.',
        architectureNote:
          'Keep data formatting and validation decoupled from storage so you can swap Google Sheets for Airtable or Notion later without changing upstream logic.',
        verificationNotices: [
          'Confirm spreadsheet column headers match your mapped field names before enabling.',
        ],
        limitationsAndAlternatives: [],
        steps: [
          {
            stepNumber: '01',
            title: 'Form Submission Trigger',
            appOrService: 'Form Provider',
            triggerOrActionName: 'On Form Submitted',
            configurationFields: [{ field: 'Source', valueExample: 'Target Form ID' }],
            nextConnection: 'Pass payload to Data Transform.',
          },
          {
            stepNumber: '02',
            title: 'Normalize & Validate Submission',
            appOrService: 'Transform + Filter',
            triggerOrActionName: 'Clean Text & Require Email',
            configurationFields: [{ field: 'Rule', valueExample: 'Email exists and contains "@"' }],
            nextConnection: 'Pass validated record to Spreadsheet Output.',
          },
          {
            stepNumber: '03',
            title: 'Append Record Row',
            appOrService: 'Spreadsheet Service',
            triggerOrActionName: 'Append Row',
            configurationFields: [{ field: 'Row Data', valueExample: 'Date, Clean Name, Clean Email, Answers' }],
            nextConnection: 'Complete.',
          },
        ],
      },
    },
  };
}

// Template 2: New Customer -> Welcome Email
export const NEW_CUSTOMER_WELCOME_BRIEF =
  'When a new customer is added to our CRM or checkout list, check if they opted into onboarding emails. If yes, send them a personalized welcome email with getting-started resources and notify our onboarding channel; otherwise, log them as email-opted-out.';

export function buildNewCustomerWelcomeWorkflow(
  platform: AutomationPlatform
): WorkflowDefinition {
  return {
    id: 'demo-new-customer-welcome',
    templateId: 'new-customer-welcome-email',
    title: 'New Customer Onboarding Welcome Email',
    objective:
      'Greet every new opted-in customer automatically with a personalized welcome email while respecting opt-out preferences.',
    summary:
      'Triggers when a new customer signs up, evaluates their email opt-in preference, and either sends a personalized welcome email or records an opt-out status.',
    branchExplanation:
      'After capturing a new customer, one conditional check splits execution into two mutually exclusive outcomes: opted-in customers receive a welcome email, while opted-out customers are tagged safely without receiving unsolicited messages.',
    sourceBrief: NEW_CUSTOMER_WELCOME_BRIEF,
    platform,
    isDemoData: true,
    triggerNodeId: 'nc-trigger',
    branches: [
      {
        id: 'branch-welcome-yes',
        name: 'Opted-In Welcome Path',
        summary: 'Sends personalized welcome email to new customers who consented.',
        accentColor: 'emerald',
        entryNodeId: 'nc-welcome-email',
      },
      {
        id: 'branch-welcome-no',
        name: 'Opt-Out Compliance Path',
        summary: 'Logs customer as opted out so no marketing/onboarding email is sent.',
        accentColor: 'amber',
        entryNodeId: 'nc-log-optout',
      },
    ],
    nodes: [
      {
        id: 'nc-trigger',
        stepNumber: '01',
        label: 'New Customer Created',
        type: 'trigger',
        subtitle: 'CRM / Stripe / Storefront event',
        description:
          'Starts the automation immediately when a new customer record is created in your CRM or checkout system.',
        whyNeeded:
          'Ensures new customers receive a warm welcome within minutes rather than waiting for manual outreach.',
        connectionSummary:
          'Passes customer name, email, and opt-in flag to Step 02 (Opted into Welcome Emails?).',
        inputs: ['CRM / Checkout webhook or polling connection'],
        outputs: ['customer_name', 'customer_email', 'email_opt_in (boolean)', 'plan_name'],
        platformSpecs: {
          zapier: {
            tool: 'Stripe / HubSpot / Shopify',
            operation: 'New Customer',
            configTip:
              'Select your customer source app (e.g., Stripe "New Customer" or HubSpot "New Contact").',
            verifyInPlatform:
              'Verify your exact customer app and opt-in property name inside Zapier.',
          },
          make: {
            tool: 'Stripe / HubSpot / Shopify',
            operation: 'Watch Customers',
            configTip:
              'Connect your CRM or payment app and inspect the boolean field representing email opt-in.',
            verifyInPlatform:
              'Verify the exact Watch/Webhook module for your customer platform in Make.com.',
          },
          n8n: {
            tool: 'Stripe Trigger / HubSpot Trigger',
            operation: 'customer.created',
            configTip:
              'Enable the `customer.created` webhook event and pin sample data to inspect opt-in metadata.',
          },
          'platform-independent': {
            tool: 'Customer Created Trigger',
            operation: 'On New Customer Signup',
            configTip:
              'Trigger whenever a new customer profile is saved in your CRM or billing platform.',
          },
        },
      },
      {
        id: 'nc-condition',
        stepNumber: '02',
        label: 'Opted into Welcome Emails?',
        type: 'condition',
        subtitle: 'Check email_opt_in == true',
        description:
          'Checks whether the customer’s consent flag is set to true before dispatching any welcome communication.',
        whyNeeded:
          'Protects sender reputation and complies with email consent standards (GDPR / CAN-SPAM).',
        connectionSummary:
          'Routes "Yes" to Step 03a (Send Personalized Welcome Email) and "No" to Step 03b (Log Opt-Out Status).',
        inputs: ['email_opt_in (boolean)'],
        outputs: ['Yes path: email_opt_in === true', 'No path: email_opt_in !== true'],
        platformSpecs: {
          zapier: {
            tool: 'Paths by Zapier',
            operation: 'Path A (Opt-In = True) vs Path B (Fallback)',
            configTip:
              'Match Boolean True on Path A; configure Path B as Fallback for false/empty values.',
            limitationNote:
              'Paths requires a paid Zapier plan; on Free plans use a single Filter step if you do not need the opt-out log.',
          },
          make: {
            tool: 'Flow Control: Router + Filters',
            operation: 'Opt-In True Filter & Fallback Route',
            configTip:
              'Set Route 1 filter to Boolean equal to true, and mark Route 2 as the Fallback route.',
          },
          n8n: {
            tool: 'IF Node',
            operation: 'Boolean: {{ $json.email_opt_in }} is true',
            configTip:
              'Connect True to Gmail and False to the CRM/Sheet opt-out logger.',
          },
          'platform-independent': {
            tool: 'Condition Check',
            operation: 'Verify Email Consent Flag',
            configTip:
              'Route consented users to welcome messaging and non-consented users to an audit log.',
          },
        },
      },
      {
        id: 'nc-welcome-email',
        stepNumber: '03a',
        label: 'Send Personalized Welcome Email',
        type: 'notification',
        subtitle: 'Onboarding email · Recipient: Customer',
        description:
          'Sends a branded welcome email addressed by first name with quick-start links and support contact details.',
        whyNeeded:
          'Helps new customers get value immediately and reduces early churn or support questions.',
        connectionSummary:
          'Terminal step — completes the opted-in welcome onboarding branch.',
        branchId: 'branch-welcome-yes',
        branchName: 'Opted-In Path',
        inputs: ['customer_email', 'customer_name', 'plan_name'],
        outputs: ['Sent email message ID'],
        platformSpecs: {
          zapier: {
            tool: 'Gmail',
            operation: 'Send Email',
            configTip:
              'Map To = customer_email and personalize Greeting with customer_name.',
          },
          make: {
            tool: 'Gmail',
            operation: 'Send an Email',
            configTip:
              'Map recipient email and use `{{ifempty(1.name; "there")}}` so blank names still read naturally.',
          },
          n8n: {
            tool: 'Gmail (or Send Email SMTP)',
            operation: 'Send a Message',
            configTip:
              'Use `Hi {{ $json.customer_name || "there" }}, welcome aboard!` in the email body.',
          },
          'platform-independent': {
            tool: 'Notification',
            operation: 'Send Welcome Email',
            configTip:
              'Send personalized onboarding instructions with a fallback greeting if name is blank.',
          },
        },
      },
      {
        id: 'nc-log-optout',
        stepNumber: '03b',
        label: 'Log Customer as Email Opted-Out',
        type: 'output',
        subtitle: 'Update tracking sheet / CRM tag',
        description:
          'Records the customer’s opt-out status in your onboarding tracker so the team knows no automated email was sent.',
        whyNeeded:
          'Maintains a clear compliance audit trail without emailing anyone who declined.',
        connectionSummary:
          'Terminal step — completes the opt-out compliance branch.',
        branchId: 'branch-welcome-no',
        branchName: 'Opt-Out Path',
        inputs: ['customer_email', 'customer_name'],
        outputs: ['Opt-out log entry'],
        platformSpecs: {
          zapier: {
            tool: 'Google Sheets',
            operation: 'Create Spreadsheet Row (Opt-Out Log)',
            configTip:
              'Append customer email, signup date, and status "Opted Out — No Email Sent".',
          },
          make: {
            tool: 'Google Sheets',
            operation: 'Add a Row (Opt-Out Log)',
            configTip:
              'Attach to the Fallback route so unsubscribed signups are still accounted for.',
          },
          n8n: {
            tool: 'Google Sheets',
            operation: 'Append Row in Sheet',
            configTip:
              'Connect to the IF node’s False output and set Status column to "Opted Out".',
          },
          'platform-independent': {
            tool: 'Record Output',
            operation: 'Log Opt-Out Preference',
            configTip:
              'Store an explicit opt-out record in your CRM or tracking sheet.',
          },
        },
      },
    ],
    edges: [
      { id: 'nc-e1', source: 'nc-trigger', target: 'nc-condition', variant: 'default' },
      { id: 'nc-e2', source: 'nc-condition', target: 'nc-welcome-email', label: 'Yes', variant: 'yes' },
      { id: 'nc-e3', source: 'nc-condition', target: 'nc-log-optout', label: 'No', variant: 'no' },
    ],
    assumptions: [
      {
        id: 'nc-a1',
        category: 'Data Source',
        statement:
          'Your CRM or checkout system provides an explicit opt-in boolean field alongside the customer email.',
      },
      {
        id: 'nc-a2',
        category: 'Delivery',
        statement:
          'Welcome emails are sent via Gmail (or transactional SMTP) from a monitored onboarding address.',
      },
    ],
    missingInfo: [
      'Which CRM or checkout provider stores your customer list (e.g., Stripe, Shopify, HubSpot).',
    ],
    platformGuides: {
      zapier: {
        platform: 'zapier',
        overview:
          'Trigger on new customer creation, branch with Paths by Zapier based on email consent, and either send a Gmail welcome message or log an opt-out row.',
        architectureNote:
          'Paths by Zapier lets you handle both opted-in and opted-out customers cleanly in one Zap.',
        verificationNotices: [
          'Verify the exact customer source app (Stripe, HubSpot, Shopify, etc.) and opt-in field name in Zapier.',
        ],
        limitationsAndAlternatives: [
          {
            title: 'Paths by Zapier requires a paid plan',
            detail:
              'Branching into two outcomes uses Paths by Zapier.',
            alternative:
              'If you only need to send the welcome email and do not need the opt-out spreadsheet log, replace Paths with a single Filter by Zapier step.',
          },
        ],
        steps: [
          {
            stepNumber: '01',
            title: 'Trigger on New Customer',
            appOrService: 'Stripe / HubSpot / CRM',
            triggerOrActionName: 'New Customer',
            verifyModuleName: 'Select your actual CRM or checkout app in Zapier.',
            configurationFields: [
              { field: 'Test Record', valueExample: 'Pull sample customer with Name, Email, Opt-In' },
            ],
            nextConnection: 'Add Paths by Zapier.',
          },
          {
            stepNumber: '02',
            title: 'Check Opt-In Consent',
            appOrService: 'Paths by Zapier',
            triggerOrActionName: 'Path A (True) & Path B (Fallback)',
            configurationFields: [
              { field: 'Path A Rule', valueExample: 'Email Opt-In (Boolean) is true' },
              { field: 'Path B Rule', valueExample: 'Fallback Path' },
            ],
            nextConnection: 'Add Gmail in Path A and Google Sheets in Path B.',
          },
          {
            stepNumber: '03',
            title: 'Send Welcome Email or Log Opt-Out',
            appOrService: 'Gmail (Path A) / Google Sheets (Path B)',
            triggerOrActionName: 'Gmail: Send Email / Sheets: Create Row',
            configurationFields: [
              { field: 'Gmail To', valueExample: '{{1.Email}}' },
              { field: 'Gmail Body', valueExample: 'Hi {{1.Name}}, welcome! Here is your quick-start guide...' },
            ],
            nextConnection: 'Both paths complete cleanly.',
          },
        ],
      },
      make: {
        platform: 'make',
        overview:
          'Watch new customers, split with a Flow Control Router using a True filter and Fallback route, and send Gmail or log opt-out in Google Sheets.',
        architectureNote:
          'Using the Fallback route guarantees that empty or null consent fields never receive an unsolicited email.',
        verificationNotices: [
          'Confirm the exact customer trigger module name for your CRM/storefront inside Make.com.',
        ],
        limitationsAndAlternatives: [],
        steps: [
          {
            stepNumber: '01',
            title: 'Watch New Customers',
            appOrService: 'Stripe / HubSpot / Shopify',
            triggerOrActionName: 'Watch Customers',
            verifyModuleName: 'Verify exact customer app trigger in Make.com.',
            configurationFields: [{ field: 'Trigger', valueExample: 'New customer created' }],
            nextConnection: 'Connect to Flow Control: Router.',
          },
          {
            stepNumber: '02',
            title: 'Split Opt-In vs Opt-Out Routes',
            appOrService: 'Flow Control: Router',
            triggerOrActionName: 'Router + Filters',
            configurationFields: [
              { field: 'Route 1 Filter', valueExample: 'email_opt_in Equal to (Boolean) true' },
              { field: 'Route 2 Filter', valueExample: 'Enable "The fallback route"' },
            ],
            nextConnection: 'Connect Route 1 to Gmail and Route 2 to Google Sheets.',
          },
          {
            stepNumber: '03',
            title: 'Send Welcome Email / Log Opt-Out',
            appOrService: 'Gmail / Google Sheets',
            triggerOrActionName: 'Gmail: Send an Email / Sheets: Add a Row',
            configurationFields: [
              { field: 'Recipient', valueExample: '{{1.email}}' },
              { field: 'Greeting', valueExample: 'Hi {{ifempty(1.name; "there")}}, welcome!' },
            ],
            nextConnection: 'Scenario completes.',
          },
        ],
      },
      n8n: {
        platform: 'n8n',
        overview:
          'Listen for new customer events via a Trigger node, evaluate consent with an IF node, and branch True to Gmail and False to Google Sheets.',
        architectureNote:
          'n8n’s IF node cleanly handles boolean evaluation with native True and False output ports.',
        verificationNotices: [
          'Confirm whether your customer source sends `true` as a boolean or `"true"` as text when configuring the IF node.',
        ],
        limitationsAndAlternatives: [],
        steps: [
          {
            stepNumber: '01',
            title: 'Add Customer Created Trigger',
            appOrService: 'Stripe / HubSpot / Webhook',
            triggerOrActionName: 'Trigger Node (customer.created)',
            verifyModuleName: 'Choose the Trigger node matching your CRM or checkout provider.',
            configurationFields: [{ field: 'Event', valueExample: 'customer.created' }],
            nextConnection: 'Wire to IF node.',
          },
          {
            stepNumber: '02',
            title: 'Evaluate Email Opt-In',
            appOrService: 'IF Node',
            triggerOrActionName: 'Boolean Check',
            configurationFields: [
              { field: 'Condition', valueExample: '{{ Boolean($json.email_opt_in) }} is true' },
            ],
            nextConnection: 'Wire True to Gmail and False to Google Sheets.',
          },
          {
            stepNumber: '03',
            title: 'Send Welcome Email or Append Opt-Out Row',
            appOrService: 'Gmail / Google Sheets',
            triggerOrActionName: 'Gmail: Send a Message / Sheets: Append Row',
            configurationFields: [
              { field: 'To', valueExample: '{{ $json.customer_email }}' },
              { field: 'Message', valueExample: 'Welcome {{ $json.customer_name || "there" }}!' },
            ],
            nextConnection: 'Workflow completes.',
          },
        ],
      },
      'platform-independent': {
        platform: 'platform-independent',
        overview:
          'React to new customer creation, check email opt-in status, and either dispatch a welcome email or log opt-out compliance.',
        architectureNote: 'Defaulting missing consent values to the opt-out branch keeps onboarding compliant.',
        verificationNotices: [],
        limitationsAndAlternatives: [],
        steps: [
          {
            stepNumber: '01',
            title: 'Customer Created Trigger',
            appOrService: 'CRM / Checkout',
            triggerOrActionName: 'On New Customer',
            configurationFields: [{ field: 'Payload', valueExample: 'name, email, email_opt_in' }],
            nextConnection: 'Pass to Consent Condition.',
          },
          {
            stepNumber: '02',
            title: 'Consent Condition Check',
            appOrService: 'Conditional Logic',
            triggerOrActionName: 'Check email_opt_in == true',
            configurationFields: [{ field: 'Else Branch', valueExample: 'Log Opt-Out' }],
            nextConnection: 'Route to Welcome Notification or Opt-Out Log.',
          },
        ],
      },
    },
  };
}

// Template 3: New Email -> Create a Task
export const NEW_EMAIL_CREATE_TASK_BRIEF =
  'When a new email arrives in my inbox labeled "Action Required" or from a client, extract the subject, sender, and summary, create a new task in our task manager with a due date of 2 days from now, and send a confirmation ping to Slack.';

export function buildNewEmailCreateTaskWorkflow(
  platform: AutomationPlatform
): WorkflowDefinition {
  return {
    id: 'demo-new-email-task',
    templateId: 'new-email-create-task',
    title: 'New Labeled Email to Actionable Task',
    objective:
      'Turn important incoming emails labeled "Action Required" directly into tracked tasks with a 2-day deadline and notify the team in Slack.',
    summary:
      'Monitors incoming emails with the "Action Required" label, calculates a due date 2 days ahead, creates a task in Trello/Asana/Todoist, and posts a Slack confirmation.',
    branchExplanation:
      'This workflow runs as a clean sequential pipeline: only emails matching the target label trigger the run, ensuring regular newsletters never generate noisy tasks.',
    sourceBrief: NEW_EMAIL_CREATE_TASK_BRIEF,
    platform,
    isDemoData: true,
    triggerNodeId: 'em-trigger',
    branches: [
      {
        id: 'branch-email-task',
        name: 'Inbox-to-Task Pipeline',
        summary: 'Captures labeled email, computes due date, creates task, and notifies Slack.',
        accentColor: 'blue',
        entryNodeId: 'em-transform',
      },
    ],
    nodes: [
      {
        id: 'em-trigger',
        stepNumber: '01',
        label: 'New Email with "Action Required" Label',
        type: 'trigger',
        subtitle: 'Gmail inbox label watcher',
        description:
          'Triggers whenever an incoming email receives the "Action Required" label in Gmail.',
        whyNeeded:
          'Filters inbox noise right at the trigger so only actionable emails become tasks.',
        connectionSummary:
          'Passes email subject, sender, and snippet to Step 02 (Extract Details & Compute Due Date).',
        inputs: ['Gmail account', 'Label filter: Action Required'],
        outputs: ['email_subject', 'sender_email', 'email_body_snippet', 'received_at'],
        platformSpecs: {
          zapier: {
            tool: 'Gmail',
            operation: 'New Labeled Email',
            configTip:
              'Create an "Action Required" label in Gmail first, then select it in the Zapier trigger dropdown.',
          },
          make: {
            tool: 'Gmail',
            operation: 'Watch Emails',
            configTip:
              'Set Folder/Label to "Action Required" and Criteria to "Unread emails" or "All emails".',
          },
          n8n: {
            tool: 'Gmail Trigger',
            operation: 'Message Received (Label Filter)',
            configTip:
              'Add Label Names or IDs filter set to "Action Required" and set Poll Times to Every 5 Minutes.',
          },
          'platform-independent': {
            tool: 'Email Trigger',
            operation: 'On Labeled Email Received',
            configTip:
              'Watch the mailbox for messages tagged with the "Action Required" label.',
          },
        },
      },
      {
        id: 'em-transform',
        stepNumber: '02',
        label: 'Format Task Title & 2-Day Due Date',
        type: 'transform',
        subtitle: 'Strip "Re:" · Add +2 days to date',
        description:
          'Cleans up "Re:" / "Fwd:" prefixes from the email subject and computes a target due date exactly 2 days after arrival.',
        whyNeeded:
          'Produces crisp, consistent task titles and automatic deadlines without manual date math.',
        connectionSummary:
          'Sends formatted title, description, and due date to Step 03 (Create Task in Task Manager).',
        inputs: ['email_subject', 'received_at', 'sender_email'],
        outputs: ['task_title', 'task_due_date (YYYY-MM-DD)', 'task_notes'],
        platformSpecs: {
          zapier: {
            tool: 'Formatter by Zapier',
            operation: 'Date / Time (Add/Subtract Time: +2 days)',
            configTip:
              'Input = Email Received Date, Expression = `+2d`, Output Format = YYYY-MM-DD.',
          },
          make: {
            tool: 'Tools (Set Multiple Variables)',
            operation: 'addDays(now; 2) & replace()',
            configTip:
              'Set `due_date` to `{{formatDate(addDays(1.date; 2); "YYYY-MM-DD")}}`.',
          },
          n8n: {
            tool: 'Edit Fields (Set) Node',
            operation: 'Luxon Date Math (+2 days)',
            configTip:
              'Use `{{ $now.plus({ days: 2 }).toFormat("yyyy-MM-dd") }}` for `task_due_date`.',
          },
          'platform-independent': {
            tool: 'Data Transform',
            operation: 'Compute +2 Day Due Date',
            configTip:
              'Sanitize subject line and calculate received_date + 48 hours.',
          },
        },
      },
      {
        id: 'em-create-task',
        stepNumber: '03',
        label: 'Create Task in Task Manager',
        type: 'action',
        subtitle: 'Todoist / Asana / Trello card',
        description:
          'Creates a new task with the cleaned email subject as the title, sender and message snippet in notes, and the 2-day due date.',
        whyNeeded:
          'Moves action items out of an overflowing inbox into a trackable workspace.',
        connectionSummary:
          'Passes the newly created task URL and ID to Step 04 (Send Confirmation to Slack).',
        inputs: ['task_title', 'task_due_date', 'task_notes'],
        outputs: ['task_id', 'task_url'],
        platformSpecs: {
          zapier: {
            tool: 'Asana / Trello / Todoist',
            operation: 'Create Task (or Create Card)',
            configTip:
              'Map task_title to Name, task_notes to Description, and task_due_date to Due Date.',
            verifyInPlatform:
              'Choose your preferred task app (Asana, Todoist, Trello, or ClickUp) inside Zapier.',
          },
          make: {
            tool: 'Asana / Trello / Todoist',
            operation: 'Create a Task',
            configTip:
              'Select Workspace and Project, then map title, notes, and formatted due date.',
            verifyInPlatform:
              'Verify the exact task module name for your chosen task manager in Make.com.',
          },
          n8n: {
            tool: 'Todoist / Asana / Trello Node',
            operation: 'Create Task',
            configTip:
              'Bind Content/Name to `{{ $json.task_title }}` and Due Date to `{{ $json.task_due_date }}`.',
          },
          'platform-independent': {
            tool: 'Task Action',
            operation: 'Create Tracked Task',
            configTip:
              'Create a task with title, sender context, and due date in your task manager.',
          },
        },
      },
      {
        id: 'em-slack',
        stepNumber: '04',
        label: 'Post Task Confirmation in Slack',
        type: 'notification',
        subtitle: 'Team alert · #inbox-tasks channel',
        description:
          'Sends a concise confirmation message to Slack with the task title, due date, and direct link to open the task.',
        whyNeeded:
          'Gives immediate visibility that an important client email was captured and assigned a due date.',
        connectionSummary:
          'Terminal step — task creation and notification are complete.',
        inputs: ['task_title', 'task_due_date', 'task_url', 'sender_email'],
        outputs: ['Slack message timestamp'],
        platformSpecs: {
          zapier: {
            tool: 'Slack',
            operation: 'Send Channel Message',
            configTip:
              'Select `#inbox-tasks` and include the task URL returned by Step 03.',
          },
          make: {
            tool: 'Slack',
            operation: 'Create a Message',
            configTip:
              'Map channel ID and compose a brief message linking directly to the new task.',
          },
          n8n: {
            tool: 'Slack',
            operation: 'Send a Message',
            configTip:
              'Use `New task from {{ $("Gmail Trigger").item.json.from }}: {{ $json.url }}`.',
          },
          'platform-independent': {
            tool: 'Notification',
            operation: 'Send Confirmation Message',
            configTip:
              'Notify the owner or channel with the task title, due date, and link.',
          },
        },
      },
    ],
    edges: [
      { id: 'em-e1', source: 'em-trigger', target: 'em-transform', variant: 'default' },
      { id: 'em-e2', source: 'em-transform', target: 'em-create-task', variant: 'default' },
      { id: 'em-e3', source: 'em-create-task', target: 'em-slack', variant: 'default' },
    ],
    assumptions: [
      {
        id: 'em-a1',
        category: 'Data Source',
        statement: 'Gmail has an "Action Required" label configured (applied manually or via a Gmail filter).',
      },
      {
        id: 'em-a2',
        category: 'Schedule',
        statement: 'Due dates default to +2 calendar days from when the email is received.',
      },
    ],
    missingInfo: [
      'Which task manager you use (Asana, Trello, Todoist, or ClickUp) and which Slack channel should receive pings.',
    ],
    platformGuides: {
      zapier: {
        platform: 'zapier',
        overview:
          'Watch labeled Gmail messages, calculate a +2 day due date with Formatter by Zapier, create a task in your task manager, and post a confirmation in Slack.',
        architectureNote:
          'Using "New Labeled Email" instead of "New Email" prevents burning Zapier tasks on newsletters.',
        verificationNotices: [
          'Verify your chosen task manager app (Todoist, Asana, or Trello) and its exact "Create Task/Card" event in Zapier.',
        ],
        limitationsAndAlternatives: [
          {
            title: 'Multi-step Zap plan requirement',
            detail: 'This 4-step workflow requires a paid Zapier plan.',
            alternative:
              'On Zapier Free, drop Formatter and Slack to keep a 2-step Gmail → Task Manager Zap.',
          },
        ],
        steps: [
          {
            stepNumber: '01',
            title: 'Watch "Action Required" Emails',
            appOrService: 'Gmail',
            triggerOrActionName: 'New Labeled Email',
            configurationFields: [
              { field: 'Label/Mailbox', valueExample: 'Action Required' },
            ],
            nextConnection: 'Connect to Formatter by Zapier.',
          },
          {
            stepNumber: '02',
            title: 'Add 2 Days to Received Date',
            appOrService: 'Formatter by Zapier',
            triggerOrActionName: 'Date / Time → Add/Subtract Time',
            configurationFields: [
              { field: 'Expression', valueExample: '+2d' },
              { field: 'To Format', valueExample: 'YYYY-MM-DD' },
            ],
            nextConnection: 'Connect to your Task Manager.',
          },
          {
            stepNumber: '03',
            title: 'Create Task & Notify Slack',
            appOrService: 'Asana / Todoist → Slack',
            triggerOrActionName: 'Create Task → Send Channel Message',
            configurationFields: [
              { field: 'Task Name', valueExample: '{{1.Subject}}' },
              { field: 'Due Date', valueExample: '{{2.Formatted Date}}' },
              { field: 'Slack Channel', valueExample: '#inbox-tasks' },
            ],
            nextConnection: 'Workflow completes.',
          },
        ],
      },
      make: {
        platform: 'make',
        overview:
          'Watch labeled Gmail messages, compute due date with Make’s `addDays()` function, create a task, and send a Slack message.',
        architectureNote:
          'Make’s built-in `addDays(now; 2)` formula works directly inside the task module or in a Tools module.',
        verificationNotices: [
          'Verify the exact module name for your task manager (e.g., Todoist "Create a Task" or Trello "Create a Card").',
        ],
        limitationsAndAlternatives: [],
        steps: [
          {
            stepNumber: '01',
            title: 'Watch Labeled Gmail Messages',
            appOrService: 'Gmail',
            triggerOrActionName: 'Watch Emails',
            configurationFields: [{ field: 'Folder/Label', valueExample: 'Action Required' }],
            nextConnection: 'Connect to Tools > Set Multiple Variables.',
          },
          {
            stepNumber: '02',
            title: 'Compute Due Date & Create Task',
            appOrService: 'Tools → Asana / Todoist',
            triggerOrActionName: 'Set Multiple Variables → Create a Task',
            configurationFields: [
              { field: 'Due Date Formula', valueExample: '{{formatDate(addDays(1.date; 2); "YYYY-MM-DD")}}' },
              { field: 'Title', valueExample: '{{1.subject}}' },
            ],
            nextConnection: 'Connect to Slack.',
          },
          {
            stepNumber: '03',
            title: 'Send Slack Confirmation',
            appOrService: 'Slack',
            triggerOrActionName: 'Create a Message',
            configurationFields: [
              { field: 'Channel', valueExample: '#inbox-tasks' },
              { field: 'Text', valueExample: 'Task created: {{3.name}} (Due {{2.due_date}})' },
            ],
            nextConnection: 'Scenario completes.',
          },
        ],
      },
      n8n: {
        platform: 'n8n',
        overview:
          'Use Gmail Trigger filtered by label, calculate +2 days in Edit Fields using Luxon `$now.plus({ days: 2 })`, create the task, and notify Slack.',
        architectureNote:
          'n8n includes Luxon date helpers built into every expression so no extra date-formatter plugin is needed.',
        verificationNotices: [
          'Confirm the exact Gmail Label ID in n8n’s Gmail Trigger dropdown.',
        ],
        limitationsAndAlternatives: [],
        steps: [
          {
            stepNumber: '01',
            title: 'Add Gmail Trigger (Label Filter)',
            appOrService: 'Gmail Trigger',
            triggerOrActionName: 'Message Received',
            configurationFields: [{ field: 'Label', valueExample: 'Action Required' }],
            nextConnection: 'Wire to Edit Fields (Set).',
          },
          {
            stepNumber: '02',
            title: 'Format Title & +2 Day Due Date',
            appOrService: 'Edit Fields (Set)',
            triggerOrActionName: 'Set Fields',
            configurationFields: [
              { field: 'task_due_date', valueExample: '{{ $now.plus({ days: 2 }).toFormat("yyyy-MM-dd") }}' },
              { field: 'task_title', valueExample: '{{ $json.subject.replace(/^(Re:|Fwd:)\\s*/i, "") }}' },
            ],
            nextConnection: 'Wire to Task Manager node, then Slack.',
          },
          {
            stepNumber: '03',
            title: 'Create Task & Send Slack Message',
            appOrService: 'Todoist / Asana → Slack',
            triggerOrActionName: 'Create Task → Send a Message',
            configurationFields: [
              { field: 'Due Date', valueExample: '{{ $json.task_due_date }}' },
              { field: 'Slack Text', valueExample: 'New task created: {{ $json.task_title }}' },
            ],
            nextConnection: 'Workflow completes.',
          },
        ],
      },
      'platform-independent': {
        platform: 'platform-independent',
        overview:
          'Watch labeled incoming emails, compute a +2 day deadline, create a task in your tracker, and send a confirmation ping.',
        architectureNote: 'Filtering by label at the trigger avoids unnecessary executions.',
        verificationNotices: [],
        limitationsAndAlternatives: [],
        steps: [
          {
            stepNumber: '01',
            title: 'Labeled Email Trigger',
            appOrService: 'Email Service',
            triggerOrActionName: 'On Labeled Email',
            configurationFields: [{ field: 'Label', valueExample: 'Action Required' }],
            nextConnection: 'Pass to Date & Title Transform.',
          },
          {
            stepNumber: '02',
            title: 'Create Task & Notify Team',
            appOrService: 'Task Manager + Chat',
            triggerOrActionName: 'Create Task → Send Confirmation',
            configurationFields: [{ field: 'Deadline', valueExample: 'Received Date + 2 days' }],
            nextConnection: 'Complete.',
          },
        ],
      },
    },
  };
}
