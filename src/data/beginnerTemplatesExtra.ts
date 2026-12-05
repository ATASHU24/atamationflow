import type {
  AutomationPlatform,
  WorkflowDefinition,
} from '../types/workflow';

// Template 5: Appointment Date -> Reminder Notification
export const APPOINTMENT_REMINDER_BRIEF =
  'Every day at 9 AM, check our Google Calendar for appointments scheduled for tomorrow. If any appointments exist, send each client a friendly 24-hour reminder email with the appointment time and location; otherwise, do nothing.';

export function buildAppointmentReminderWorkflow(
  platform: AutomationPlatform
): WorkflowDefinition {
  return {
    id: 'demo-appointment-reminder',
    templateId: 'appointment-date-reminder',
    title: '24-Hour Appointment Reminder Notification',
    objective:
      'Reduce no-shows by checking tomorrow’s calendar appointments every morning at 9:00 AM and sending clients an automatic 24-hour reminder email.',
    summary:
      'Runs daily at 9:00 AM, queries tomorrow’s calendar events, checks whether an appointment and client email exist, and sends a reminder notification.',
    branchExplanation:
      'After checking tomorrow’s calendar, a conditional check confirms that an appointment with an attendee email exists: matching events trigger a 24-hour reminder email, while empty days end cleanly without sending stray messages.',
    sourceBrief: APPOINTMENT_REMINDER_BRIEF,
    platform,
    isDemoData: true,
    triggerNodeId: 'ap-trigger',
    branches: [
      {
        id: 'branch-ap-reminder',
        name: 'Reminder Dispatch Path',
        summary: 'Sends 24-hour reminder email with appointment time and location.',
        accentColor: 'emerald',
        entryNodeId: 'ap-notify',
      },
      {
        id: 'branch-ap-none',
        name: 'No-Appointment Exit Path',
        summary: 'Exits cleanly when no client appointments are booked for tomorrow.',
        accentColor: 'amber',
        entryNodeId: 'ap-noop',
      },
    ],
    nodes: [
      {
        id: 'ap-trigger',
        stepNumber: '01',
        label: 'Every Morning at 9:00 AM',
        type: 'schedule',
        subtitle: 'Daily reminder check trigger',
        description:
          'Starts the appointment lookup every morning at 9:00 AM so clients receive reminders roughly 24 hours ahead.',
        whyNeeded:
          'Guarantees consistent, timely reminders without anyone manually checking the calendar each day.',
        connectionSummary:
          'Triggers Step 02 (Find Tomorrow’s Calendar Appointments).',
        inputs: ['Daily 9:00 AM schedule', 'Local business timezone'],
        outputs: ['run_timestamp', 'tomorrow_start_iso', 'tomorrow_end_iso'],
        platformSpecs: {
          zapier: {
            tool: 'Schedule by Zapier',
            operation: 'Every Day (9:00 AM)',
            configTip:
              'Or alternatively use Google Calendar’s built-in "Event Start" trigger set to 24 hours before event start.',
          },
          make: {
            tool: 'Scenario Schedule',
            operation: 'Every Day at 09:00',
            configTip:
              'Schedule the first module (Google Calendar: Search Events) to run once daily at 09:00.',
          },
          n8n: {
            tool: 'Schedule Trigger',
            operation: 'Days (09:00)',
            configTip:
              'Set Workflow Settings → Timezone to your business timezone so "tomorrow" calculates accurately.',
          },
          'platform-independent': {
            tool: 'Schedule Trigger',
            operation: 'Daily at 09:00',
            configTip: 'Run once each morning to scan the next calendar day.',
          },
        },
      },
      {
        id: 'ap-lookup',
        stepNumber: '02',
        label: 'Find Tomorrow’s Appointments',
        type: 'action',
        subtitle: 'Google Calendar date-window search',
        description:
          'Queries Google Calendar for all events starting between tomorrow 00:00 and tomorrow 23:59.',
        whyNeeded:
          'Pulls exact appointment titles, start times, meeting links/locations, and attendee emails.',
        connectionSummary:
          'Passes matched calendar events to Step 03 (Appointments Found with Attendee?).',
        inputs: ['Calendar ID', 'tomorrow_start_iso', 'tomorrow_end_iso'],
        outputs: ['event_title', 'start_time', 'location_or_link', 'attendee_email'],
        platformSpecs: {
          zapier: {
            tool: 'Google Calendar',
            operation: 'Find Event (or Event Start Trigger: 24h before)',
            configTip:
              'Note: Zapier’s "Event Start" trigger (set to 24 hours before) handles multiple events automatically without looping.',
            verifyInPlatform:
              'Verify whether Google Calendar "Event Start" trigger fits better than Schedule + Find Event in Zapier.',
          },
          make: {
            tool: 'Google Calendar',
            operation: 'Search Events',
            configTip:
              'Set Start Date = `{{addDays(now; 1)}}` (00:00) and End Date = `{{addDays(now; 2)}}` (00:00). Make iterates over each found event automatically.',
          },
          n8n: {
            tool: 'Google Calendar',
            operation: 'Get Many Events',
            configTip:
              'Set After = `{{ $now.plus({ days: 1 }).startOf("day").toISO() }}` and Before = `{{ $now.plus({ days: 1 }).endOf("day").toISO() }}`.',
          },
          'platform-independent': {
            tool: 'Calendar Lookup',
            operation: 'Query Tomorrow’s Events',
            configTip:
              'Retrieve all events falling within the next calendar day window.',
          },
        },
      },
      {
        id: 'ap-condition',
        stepNumber: '03',
        label: 'Attendee Email Found?',
        type: 'condition',
        subtitle: 'Check event & attendee_email exist',
        description:
          'Confirms that an appointment exists and includes a valid external attendee email address.',
        whyNeeded:
          'Avoids errors on personal calendar blocks or days with zero client bookings.',
        connectionSummary:
          'Routes "Yes" to Step 04a (Send 24-Hour Reminder Email) and "No" to Step 04b (Skip & Finish Cleanly).',
        inputs: ['event_title', 'attendee_email'],
        outputs: ['Yes path: valid appointment with attendee', 'No path: empty or internal block'],
        platformSpecs: {
          zapier: {
            tool: 'Filter by Zapier (or Paths)',
            operation: 'Attendee Email Exists',
            configTip:
              'Check that Attendees Email exists and is not your own internal address.',
          },
          make: {
            tool: 'Flow Control: Router + Filter',
            operation: 'Attendee Email Exists vs Fallback',
            configTip:
              'Filter Route 1 on `attendees[].email` Exists so personal calendar blocks never trigger emails.',
          },
          n8n: {
            tool: 'IF Node',
            operation: '{{ $json.attendees?.[0]?.email }} is not empty',
            configTip:
              'Ensure "Always Output Data" is enabled on Google Calendar if you want the False branch to execute on empty days.',
          },
          'platform-independent': {
            tool: 'Condition Check',
            operation: 'Verify Appointment & Recipient',
            configTip: 'Proceed only when an event has a valid client contact.',
          },
        },
      },
      {
        id: 'ap-notify',
        stepNumber: '04a',
        label: 'Send 24-Hour Reminder Email',
        type: 'notification',
        subtitle: 'Client reminder · Date, time & location',
        description:
          'Emails the client with the appointment title, exact time tomorrow, location or video link, and reschedule instructions.',
        whyNeeded:
          'Keeps appointments top-of-mind and dramatically lowers last-minute no-shows.',
        connectionSummary:
          'Terminal step — reminder delivered to client.',
        branchId: 'branch-ap-reminder',
        branchName: 'Reminder Path',
        inputs: ['attendee_email', 'event_title', 'start_time', 'location_or_link'],
        outputs: ['Reminder email sent receipt'],
        platformSpecs: {
          zapier: {
            tool: 'Gmail',
            operation: 'Send Email',
            configTip:
              'Map To = Attendee Email, Subject = "Reminder: {{Event Summary}} tomorrow", and include Start Time + Location.',
          },
          make: {
            tool: 'Gmail',
            operation: 'Send an Email',
            configTip:
              'Format the start time cleanly with `{{formatDate(2.start; "h:mm A")}}` inside the email body.',
          },
          n8n: {
            tool: 'Gmail (or Send Email SMTP)',
            operation: 'Send a Message',
            configTip:
              'Connect to the IF node’s True branch and map `{{ $json.summary }}` and `{{ $json.start.dateTime }}`.',
          },
          'platform-independent': {
            tool: 'Notification',
            operation: 'Send 24-Hour Reminder',
            configTip:
              'Send email or SMS containing appointment date, time, and location.',
          },
        },
      },
      {
        id: 'ap-noop',
        stepNumber: '04b',
        label: 'No Reminder Needed (Exit Cleanly)',
        type: 'output',
        subtitle: 'Log check complete · No email sent',
        description:
          'Ends the daily check gracefully when tomorrow has no external client appointments.',
        whyNeeded:
          'Makes the negative branch explicit and prevents runtime errors on quiet calendar days.',
        connectionSummary:
          'Terminal step — daily check completes with zero notifications.',
        branchId: 'branch-ap-none',
        branchName: 'No-Appointment Path',
        inputs: ['run_timestamp'],
        outputs: ['Clean exit status'],
        platformSpecs: {
          zapier: {
            tool: 'Filter Stop',
            operation: 'Halt Zap Cleanly',
            configTip: 'No extra action needed when using a Filter step.',
          },
          make: {
            tool: 'Fallback Stop',
            operation: 'End Route Quietly',
            configTip: 'Leave the Fallback route empty or attach an optional logging module.',
          },
          n8n: {
            tool: 'No Operation (NoOp) Node',
            operation: 'Do Nothing',
            configTip: 'Connect the IF node’s False port to a NoOp node for readable visual clarity.',
          },
          'platform-independent': {
            tool: 'End State',
            operation: 'No Action Required',
            configTip: 'Exit cleanly without error.',
          },
        },
      },
    ],
    edges: [
      { id: 'ap-e1', source: 'ap-trigger', target: 'ap-lookup', variant: 'default' },
      { id: 'ap-e2', source: 'ap-lookup', target: 'ap-condition', variant: 'default' },
      { id: 'ap-e3', source: 'ap-condition', target: 'ap-notify', label: 'Yes', variant: 'yes' },
      { id: 'ap-e4', source: 'ap-condition', target: 'ap-noop', label: 'No', variant: 'no' },
    ],
    assumptions: [
      {
        id: 'ap-a1',
        category: 'Data Source',
        statement: 'Client email addresses are added as Attendees on each Google Calendar appointment.',
      },
      {
        id: 'ap-a2',
        category: 'Schedule',
        statement: 'Checking once daily at 9:00 AM provides an approximate 24-hour lead time.',
      },
    ],
    missingInfo: [
      'Your exact business timezone and whether reminders should go out via Email, SMS, or WhatsApp.',
    ],
    platformGuides: {
      zapier: {
        platform: 'zapier',
        overview:
          'Either trigger on Google Calendar "Event Start" (24 hours before) or run a daily Schedule lookup + Filter + Gmail reminder.',
        architectureNote:
          'In Zapier, "Google Calendar > Event Start" set to 24 hours before start is the simplest native way to handle multiple appointments in one day without needing Looping by Zapier.',
        verificationNotices: [
          'Verify whether Google Calendar "Event Start" (24 hours before) works better than Schedule + Find Event for multi-appointment days.',
        ],
        limitationsAndAlternatives: [
          {
            title: 'Find Event only returns a single match by default',
            detail: 'Zapier’s "Find Event" action returns one event unless paired with Looping.',
            alternative:
              'Use Google Calendar’s "Event Start" trigger configured to 24 hours before start—it fires automatically for every appointment.',
          },
        ],
        steps: [
          {
            stepNumber: '01',
            title: 'Trigger 24 Hours Before Appointment (or Daily at 9 AM)',
            appOrService: 'Google Calendar (or Schedule by Zapier)',
            triggerOrActionName: 'Event Start (24 hours before)',
            configurationFields: [
              { field: 'Time Before', valueExample: '24' },
              { field: 'Time Before (Unit)', valueExample: 'hours' },
            ],
            nextConnection: 'Connect to Filter by Zapier.',
          },
          {
            stepNumber: '02',
            title: 'Verify Attendee Email Exists',
            appOrService: 'Filter by Zapier',
            triggerOrActionName: 'Only Continue If…',
            configurationFields: [
              { field: 'Rule', valueExample: 'Attendee Emails → Exists' },
            ],
            nextConnection: 'Connect to Gmail.',
          },
          {
            stepNumber: '03',
            title: 'Send 24-Hour Reminder Email',
            appOrService: 'Gmail',
            triggerOrActionName: 'Send Email',
            configurationFields: [
              { field: 'To', valueExample: '{{1.Attendee Emails}}' },
              { field: 'Body', valueExample: 'Reminder: {{1.Summary}} is tomorrow at {{1.Event Begins}} ({{1.Location}}).' },
            ],
            nextConnection: 'Complete.',
          },
        ],
      },
      make: {
        platform: 'make',
        overview:
          'Schedule Google Calendar: Search Events daily at 09:00, filter events containing an attendee email, and send a Gmail reminder for each bundle.',
        architectureNote:
          'Make automatically loops through every calendar event returned by Search Events.',
        verificationNotices: [
          'Check your Google Calendar timezone in Make.com so tomorrow’s date window aligns with your local day.',
        ],
        limitationsAndAlternatives: [],
        steps: [
          {
            stepNumber: '01',
            title: 'Search Tomorrow’s Calendar Events (09:00 Schedule)',
            appOrService: 'Google Calendar',
            triggerOrActionName: 'Search Events (Scheduled Daily 09:00)',
            configurationFields: [
              { field: 'Start Date', valueExample: '{{setMinute(setHour(addDays(now; 1); 0); 0)}}' },
              { field: 'End Date', valueExample: '{{setMinute(setHour(addDays(now; 2); 0); 0)}}' },
            ],
            nextConnection: 'Add Route Filter before Gmail.',
          },
          {
            stepNumber: '02',
            title: 'Filter for Attendee Email & Send Reminder',
            appOrService: 'Route Filter → Gmail',
            triggerOrActionName: 'Filter (Attendee Exists) → Gmail: Send an Email',
            configurationFields: [
              { field: 'Filter', valueExample: 'Attendees email Exists' },
              { field: 'Email Body', valueExample: 'Friendly reminder: {{1.summary}} tomorrow at {{formatDate(1.start; "h:mm A")}}.' },
            ],
            nextConnection: 'Scenario completes for all matching appointments.',
          },
        ],
      },
      n8n: {
        platform: 'n8n',
        overview:
          'Run a Schedule Trigger at 09:00, query Google Calendar "Get Many Events" for tomorrow, filter with an IF node, and email each client via Gmail.',
        architectureNote:
          'n8n processes every event item returned by Google Calendar through downstream nodes automatically.',
        verificationNotices: [
          'Set Workflow Settings → Timezone to your local timezone so `$now.plus({ days: 1 })` targets the right date.',
        ],
        limitationsAndAlternatives: [],
        steps: [
          {
            stepNumber: '01',
            title: 'Schedule Trigger (09:00 Daily)',
            appOrService: 'Schedule Trigger',
            triggerOrActionName: 'Days (09:00)',
            configurationFields: [{ field: 'Trigger Hour', valueExample: '9' }],
            nextConnection: 'Wire to Google Calendar.',
          },
          {
            stepNumber: '02',
            title: 'Fetch Tomorrow’s Events',
            appOrService: 'Google Calendar',
            triggerOrActionName: 'Get Many Events',
            configurationFields: [
              { field: 'After', valueExample: '{{ $now.plus({ days: 1 }).startOf("day").toISO() }}' },
              { field: 'Before', valueExample: '{{ $now.plus({ days: 1 }).endOf("day").toISO() }}' },
            ],
            nextConnection: 'Wire to IF node.',
          },
          {
            stepNumber: '03',
            title: 'Check Attendee & Send Reminder',
            appOrService: 'IF Node → Gmail / NoOp',
            triggerOrActionName: 'IF (Attendee Exists) → Gmail: Send a Message',
            configurationFields: [
              { field: 'IF Value', valueExample: '{{ $json.attendees?.[0]?.email }} is not empty' },
              { field: 'Gmail To', valueExample: '{{ $json.attendees[0].email }}' },
            ],
            nextConnection: 'Complete.',
          },
        ],
      },
      'platform-independent': {
        platform: 'platform-independent',
        overview:
          'Scan tomorrow’s calendar each morning at 9:00 AM, verify each appointment has a client email, and dispatch a 24-hour reminder.',
        architectureNote: 'Filtering out events without external attendees prevents accidental reminders on personal blocks.',
        verificationNotices: [],
        limitationsAndAlternatives: [],
        steps: [
          {
            stepNumber: '01',
            title: 'Daily Schedule & Calendar Query',
            appOrService: 'Scheduler + Calendar API',
            triggerOrActionName: '09:00 Trigger → Query Tomorrow',
            configurationFields: [{ field: 'Window', valueExample: 'Tomorrow 00:00 to 23:59' }],
            nextConnection: 'Evaluate attendee presence.',
          },
          {
            stepNumber: '02',
            title: 'Send 24-Hour Reminder',
            appOrService: 'Notification Service',
            triggerOrActionName: 'Dispatch Reminder Email',
            configurationFields: [{ field: 'Fields', valueExample: 'Title, Start Time, Location' }],
            nextConnection: 'Complete.',
          },
        ],
      },
    },
  };
}

// Template 6: New Social Media Post -> Notification
export const NEW_SOCIAL_POST_BRIEF =
  'Whenever our brand publishes a new social media post on Instagram or LinkedIn, format a short summary with the post caption and live URL, then notify our marketing team in Slack and log the published post in a tracking spreadsheet.';

export function buildNewSocialPostWorkflow(
  platform: AutomationPlatform
): WorkflowDefinition {
  return {
    id: 'demo-social-post-notification',
    templateId: 'new-social-post-notification',
    title: 'New Social Media Post Team Alert & Tracker',
    objective:
      'Alert the marketing team immediately when a new social post goes live so they can engage early, while simultaneously logging the post URL in a content tracker.',
    summary:
      'Triggers when a new brand post publishes, formats a short caption excerpt and URL, then fans out in parallel to alert Slack and log the post in Google Sheets.',
    branchExplanation:
      'After formatting the caption preview, the workflow splits into two independent parallel outputs: notifying the marketing channel in Slack and logging the live post in Google Sheets.',
    sourceBrief: NEW_SOCIAL_POST_BRIEF,
    platform,
    isDemoData: true,
    triggerNodeId: 'sm-trigger',
    branches: [
      {
        id: 'branch-sm-slack',
        name: 'Team Slack Alert Branch',
        summary: 'Notifies #marketing-social so teammates can like, comment, and reshare quickly.',
        accentColor: 'blue',
        entryNodeId: 'sm-slack',
      },
      {
        id: 'branch-sm-sheet',
        name: 'Content Archive Branch',
        summary: 'Logs post date, platform, caption excerpt, and live URL into Google Sheets.',
        accentColor: 'purple',
        entryNodeId: 'sm-sheet',
      },
    ],
    nodes: [
      {
        id: 'sm-trigger',
        stepNumber: '01',
        label: 'New Social Media Post Published',
        type: 'trigger',
        subtitle: 'Instagram Business / LinkedIn Page',
        description:
          'Detects when a new post is published on your connected brand social media account.',
        whyNeeded:
          'Automates team awareness the moment content goes live without manual link sharing.',
        connectionSummary:
          'Sends caption, permalink, and publish date to Step 02 (Format Caption Preview).',
        inputs: ['Connected brand social account'],
        outputs: ['post_caption', 'post_url', 'published_at', 'media_type'],
        platformSpecs: {
          zapier: {
            tool: 'Instagram for Business / LinkedIn',
            operation: 'New Media Posted in My Account',
            configTip:
              'Instagram triggers require a Business or Creator account linked to a Facebook Page.',
            verifyInPlatform:
              'Verify exact trigger availability for Instagram vs LinkedIn inside Zapier.',
          },
          make: {
            tool: 'Instagram for Business / LinkedIn',
            operation: 'Watch Media (or Watch Posts)',
            configTip:
              'Connect via Meta Business login and set polling cadence to every 15 minutes.',
            verifyInPlatform:
              'Verify the exact Watch module for your target social platform in Make.com.',
          },
          n8n: {
            tool: 'Schedule Trigger + HTTP Request (or Buffer/Social Node)',
            operation: 'Poll Published Posts',
            configTip:
              'Use your scheduler’s webhook (e.g., Buffer/Metricool) or Meta Graph API via HTTP Request.',
            verifyInPlatform:
              'Verify whether you publish via Buffer/Hootsuite or directly via Meta/LinkedIn API in n8n.',
          },
          'platform-independent': {
            tool: 'Social Post Trigger',
            operation: 'On New Brand Post Published',
            configTip:
              'Trigger from the social network API or your social scheduling tool webhook.',
          },
        },
      },
      {
        id: 'sm-format',
        stepNumber: '02',
        label: 'Format Short Caption Preview',
        type: 'transform',
        subtitle: 'Truncate to 140 chars · Clean link',
        description:
          'Shortens long captions into a clean 140-character preview so Slack alerts and tracker rows stay concise.',
        whyNeeded:
          'Long multi-paragraph captions clutter Slack channels and spreadsheet rows.',
        connectionSummary:
          'Fans out in parallel to Step 03a (Notify Team in Slack) and Step 03b (Log Post in Google Sheets).',
        inputs: ['post_caption', 'post_url', 'published_at'],
        outputs: ['short_caption', 'post_url', 'publish_date'],
        platformSpecs: {
          zapier: {
            tool: 'Formatter by Zapier',
            operation: 'Text → Truncate (140 chars)',
            configTip:
              'Set Max Length to 140 and Append Ellipsis to Yes.',
          },
          make: {
            tool: 'Tools (Set Variable) + Router',
            operation: 'substring(caption; 0; 140) → Router',
            configTip:
              'Add a Flow Control Router right after formatting to branch to Slack and Google Sheets.',
          },
          n8n: {
            tool: 'Edit Fields (Set) Node',
            operation: 'Truncate Caption → Direct Parallel Wires',
            configTip:
              'Use `{{ ($json.caption || "").slice(0, 140) }}` and wire directly to both Slack and Google Sheets.',
          },
          'platform-independent': {
            tool: 'Data Transform',
            operation: 'Truncate Caption & Split Outputs',
            configTip: 'Create a 140-character excerpt before dispatching notifications and logs.',
          },
        },
      },
      {
        id: 'sm-slack',
        stepNumber: '03a',
        label: 'Notify Marketing Team in Slack',
        type: 'notification',
        subtitle: 'Alert · #marketing-social',
        description:
          'Posts a formatted alert in Slack with the short caption preview and clickable post URL so teammates can engage immediately.',
        whyNeeded:
          'Early likes and comments from teammates improve initial post reach.',
        connectionSummary: 'Terminal step — team alert sent.',
        branchId: 'branch-sm-slack',
        branchName: 'Slack Alert Branch',
        inputs: ['short_caption', 'post_url', 'media_type'],
        outputs: ['Slack message posted'],
        platformSpecs: {
          zapier: {
            tool: 'Slack',
            operation: 'Send Channel Message',
            configTip: 'Map short_caption and post_url into `#marketing-social`.',
          },
          make: {
            tool: 'Slack',
            operation: 'Create a Message',
            configTip: 'Attach to Route 1 of the Router and map the live post permalink.',
          },
          n8n: {
            tool: 'Slack',
            operation: 'Send a Message',
            configTip: 'Wired directly in parallel from the Edit Fields node.',
          },
          'platform-independent': {
            tool: 'Notification',
            operation: 'Post Team Alert',
            configTip: 'Send live post URL and preview to your team chat channel.',
          },
        },
      },
      {
        id: 'sm-sheet',
        stepNumber: '03b',
        label: 'Log Post in Content Tracker Sheet',
        type: 'output',
        subtitle: 'Archive URL & date in Google Sheets',
        description:
          'Appends the publish date, media type, caption excerpt, and live URL to your monthly social media archive spreadsheet.',
        whyNeeded:
          'Maintains an automatic historical log of published content for monthly reporting.',
        connectionSummary: 'Terminal step — content archive updated.',
        branchId: 'branch-sm-sheet',
        branchName: 'Content Archive Branch',
        inputs: ['publish_date', 'media_type', 'short_caption', 'post_url'],
        outputs: ['Archived spreadsheet row'],
        platformSpecs: {
          zapier: {
            tool: 'Google Sheets',
            operation: 'Create Spreadsheet Row',
            configTip: 'In Zapier, you can chain this sequentially after Slack without needing Paths.',
          },
          make: {
            tool: 'Google Sheets',
            operation: 'Add a Row',
            configTip: 'Attach to Route 2 of the Router and map publish_date, preview, and URL.',
          },
          n8n: {
            tool: 'Google Sheets',
            operation: 'Append Row in Sheet',
            configTip: 'Wired in parallel from Edit Fields so a Slack outage never blocks logging.',
          },
          'platform-independent': {
            tool: 'Spreadsheet Output',
            operation: 'Log Published Post',
            configTip: 'Append publish metadata and URL to your content log.',
          },
        },
      },
    ],
    edges: [
      { id: 'sm-e1', source: 'sm-trigger', target: 'sm-format', variant: 'default' },
      { id: 'sm-e2', source: 'sm-format', target: 'sm-slack', label: 'Team Alert', variant: 'branch' },
      { id: 'sm-e3', source: 'sm-format', target: 'sm-sheet', label: 'Content Log', variant: 'branch' },
    ],
    assumptions: [
      {
        id: 'sm-a1',
        category: 'Data Source',
        statement: 'Brand social accounts are Business/Page accounts that allow API access.',
      },
    ],
    missingInfo: [
      'Exact social platform (Instagram, LinkedIn, or X) and target Slack channel name.',
    ],
    platformGuides: {
      zapier: {
        platform: 'zapier',
        overview:
          'Trigger on a new Instagram/LinkedIn post, truncate the caption with Formatter by Zapier, post to Slack, and log the URL in Google Sheets.',
        architectureNote:
          'In Zapier, running Slack and Google Sheets sequentially (Step 3 → Step 4) accomplishes the same outcome without needing Paths.',
        verificationNotices: [
          'Verify Instagram Business / LinkedIn Page permissions inside Zapier before testing.',
        ],
        limitationsAndAlternatives: [
          {
            title: 'Sequential steps instead of Paths in Zapier',
            detail: 'Zapier does not need Paths when both outputs always run.',
            alternative: 'Chain Slack followed by Google Sheets sequentially.',
          },
        ],
        steps: [
          {
            stepNumber: '01',
            title: 'Watch New Published Post',
            appOrService: 'Instagram for Business / LinkedIn',
            triggerOrActionName: 'New Media Posted',
            verifyModuleName: 'Select your connected social network trigger.',
            configurationFields: [{ field: 'Account', valueExample: 'Brand Business Page' }],
            nextConnection: 'Connect to Formatter by Zapier.',
          },
          {
            stepNumber: '02',
            title: 'Truncate Caption & Send Slack + Sheet Row',
            appOrService: 'Formatter → Slack → Google Sheets',
            triggerOrActionName: 'Truncate (140) → Send Channel Message → Create Row',
            configurationFields: [
              { field: 'Slack Message', valueExample: 'New post live: {{2.Preview}} — {{1.Permalink}}' },
              { field: 'Sheet Columns', valueExample: 'Date, Caption Preview, Permalink' },
            ],
            nextConnection: 'Complete.',
          },
        ],
      },
      make: {
        platform: 'make',
        overview:
          'Watch published posts, format the preview caption, split with a Flow Control Router to post in Slack and append to Google Sheets in parallel.',
        architectureNote: 'Using a Router isolates Slack notifications from spreadsheet logging.',
        verificationNotices: ['Verify Meta Business / LinkedIn OAuth connection inside Make.com.'],
        limitationsAndAlternatives: [],
        steps: [
          {
            stepNumber: '01',
            title: 'Watch New Social Post',
            appOrService: 'Instagram for Business / LinkedIn',
            triggerOrActionName: 'Watch Media',
            configurationFields: [{ field: 'Limit', valueExample: '5' }],
            nextConnection: 'Connect to Tools + Router.',
          },
          {
            stepNumber: '02',
            title: 'Format Caption & Branch to Slack + Sheets',
            appOrService: 'Flow Control: Router → Slack & Google Sheets',
            triggerOrActionName: 'Router → Create a Message / Add a Row',
            configurationFields: [
              { field: 'Preview Formula', valueExample: '{{substring(1.caption; 0; 140)}}' },
            ],
            nextConnection: 'Both routes complete independently.',
          },
        ],
      },
      n8n: {
        platform: 'n8n',
        overview:
          'Capture new posts via Webhook/Poll, shorten the caption in Edit Fields, and drag direct parallel wires to Slack and Google Sheets.',
        architectureNote: 'n8n handles parallel outputs directly from the Edit Fields node without a Router.',
        verificationNotices: ['If using Buffer, Metricool, or Meta Graph API, confirm your webhook payload structure.'],
        limitationsAndAlternatives: [],
        steps: [
          {
            stepNumber: '01',
            title: 'Trigger on Published Post',
            appOrService: 'Webhook / Social API Poll',
            triggerOrActionName: 'On New Post',
            configurationFields: [{ field: 'Payload', valueExample: 'caption, permalink, timestamp' }],
            nextConnection: 'Wire to Edit Fields.',
          },
          {
            stepNumber: '02',
            title: 'Shorten Caption & Fan Out to Slack + Sheets',
            appOrService: 'Edit Fields → Slack & Google Sheets',
            triggerOrActionName: 'Set Preview → Parallel Outputs',
            configurationFields: [
              { field: 'short_caption', valueExample: '{{ ($json.caption || "").slice(0, 140) }}' },
            ],
            nextConnection: 'Both parallel branches complete.',
          },
        ],
      },
      'platform-independent': {
        platform: 'platform-independent',
        overview:
          'Detect newly published social content, build a short preview, and fan out in parallel to team chat and your content log.',
        architectureNote: 'Parallel fan-out keeps logging resilient even if chat notifications fail.',
        verificationNotices: [],
        limitationsAndAlternatives: [],
        steps: [
          {
            stepNumber: '01',
            title: 'Social Post Trigger & Preview',
            appOrService: 'Social API + Transform',
            triggerOrActionName: 'On Published → Truncate Caption',
            configurationFields: [{ field: 'Max Length', valueExample: '140 characters' }],
            nextConnection: 'Split to Team Alert and Content Archive.',
          },
        ],
      },
    },
  };
}

// Template 7: New Website Enquiry -> Customer Notification
export const WEBSITE_ENQUIRY_BRIEF =
  'When a visitor submits our website enquiry form, send the customer an immediate confirmation email letting them know we received their message, and simultaneously check if they marked the enquiry as Urgent—if Yes, alert the sales lead right away; otherwise, log it in the standard enquiry queue.';

export function buildWebsiteEnquiryWorkflow(
  platform: AutomationPlatform
): WorkflowDefinition {
  return {
    id: 'demo-website-enquiry-notification',
    templateId: 'new-website-enquiry-notification',
    title: 'Website Enquiry Instant Confirmation & Urgency Triage',
    objective:
      'Reassure every website lead with an instant confirmation email while routing urgent enquiries immediately to the sales lead and logging routine enquiries in the queue.',
    summary:
      'Triggers on website enquiry submission and runs two parallel branches: instant customer acknowledgement email and urgency-based internal triage (Urgent alert vs standard queue).',
    branchExplanation:
      'The website form trigger immediately fans out into two parallel branches: Branch 1 sends the customer an instant confirmation email regardless of urgency, while Branch 2 checks whether the enquiry is marked Urgent to decide between an immediate sales lead alert (Yes) or standard queue logging (No).',
    sourceBrief: WEBSITE_ENQUIRY_BRIEF,
    platform,
    isDemoData: true,
    triggerNodeId: 'we-trigger',
    branches: [
      {
        id: 'branch-we-customer',
        name: 'Customer Confirmation Branch',
        summary: 'Sends an immediate acknowledgement email to the visitor.',
        accentColor: 'blue',
        entryNodeId: 'we-customer-email',
      },
      {
        id: 'branch-we-triage',
        name: 'Internal Urgency Triage Branch',
        summary: 'Checks if marked Urgent: escalates to sales lead on Yes, logs in standard queue on No.',
        accentColor: 'purple',
        entryNodeId: 'we-urgency-check',
      },
    ],
    nodes: [
      {
        id: 'we-trigger',
        stepNumber: '01',
        label: 'New Website Enquiry Submitted',
        type: 'trigger',
        subtitle: 'Contact form / Webhook submission',
        description:
          'Captures visitor name, email, enquiry message, and urgency level the instant they submit your website contact form.',
        whyNeeded:
          'Eliminates response delays so prospects feel heard immediately and hot leads never sit unattended.',
        connectionSummary:
          'Splits into two parallel branches: Customer Confirmation (Step 02) and Urgency Triage (Step 03).',
        inputs: ['Website form webhook (Webflow, Tally, Typeform, WordPress)'],
        outputs: ['visitor_name', 'visitor_email', 'enquiry_message', 'is_urgent (boolean/text)'],
        platformSpecs: {
          zapier: {
            tool: 'Webhooks by Zapier (or Typeform / Webflow)',
            operation: 'Catch Hook / New Form Submission',
            configTip:
              'Paste the webhook URL into your website form settings or connect your native form app (Typeform, Tally, Webflow).',
            verifyInPlatform:
              'Verify your exact website form integration (or Webhooks by Zapier) before testing.',
          },
          make: {
            tool: 'Webhooks (or Tally / Typeform / Webflow)',
            operation: 'Custom Webhook → Flow Control: Router',
            configTip:
              'Attach a Flow Control Router right after the webhook to run Customer Confirmation and Urgency Triage in parallel.',
          },
          n8n: {
            tool: 'Webhook Trigger (or Form Trigger)',
            operation: 'POST /enquiry · Direct Parallel Wires',
            configTip:
              'Wire the Webhook Trigger directly to both the Customer Gmail node and the Urgency IF node in parallel.',
          },
          'platform-independent': {
            tool: 'Website Form Trigger',
            operation: 'On Enquiry Submitted',
            configTip: 'Receive JSON payload from your contact form endpoint.',
          },
        },
      },
      {
        id: 'we-customer-email',
        stepNumber: '02',
        label: 'Send Customer Confirmation Email',
        type: 'notification',
        subtitle: 'Instant reply · Recipient: Visitor',
        description:
          'Sends a polite confirmation email to the visitor summarizing their enquiry and stating expected response time.',
        whyNeeded:
          'Builds immediate trust and confirms their message arrived safely.',
        connectionSummary:
          'Terminal step — completes the Customer Confirmation branch.',
        branchId: 'branch-we-customer',
        branchName: 'Customer Confirmation',
        inputs: ['visitor_email', 'visitor_name', 'enquiry_message'],
        outputs: ['Customer confirmation sent receipt'],
        platformSpecs: {
          zapier: {
            tool: 'Gmail',
            operation: 'Send Email (Auto-Reply → Customer)',
            configTip:
              'Set Reply-To to your support/sales inbox so the visitor can add extra details easily.',
          },
          make: {
            tool: 'Gmail',
            operation: 'Send an Email (Auto-Reply → Customer)',
            configTip:
              'Place on Route 1 of the primary Router so every visitor gets an instant reply.',
          },
          n8n: {
            tool: 'Gmail (or Send Email SMTP)',
            operation: 'Send a Message (Auto-Reply → Customer)',
            configTip:
              'Map To = `{{ $json.visitor_email }}` and greet by `{{ $json.visitor_name }}`.',
          },
          'platform-independent': {
            tool: 'Notification',
            operation: 'Send Customer Confirmation',
            configTip: 'Dispatch immediate acknowledgement email to the enquirer.',
          },
        },
      },
      {
        id: 'we-urgency-check',
        stepNumber: '03',
        label: 'Marked as Urgent Enquiry?',
        type: 'condition',
        subtitle: 'Check priority == "Urgent"',
        description:
          'Checks whether the visitor selected "Urgent" on the enquiry form so high-priority requests escalate right away.',
        whyNeeded:
          'Separates time-sensitive opportunities from routine questions.',
        connectionSummary:
          'Routes "Yes" to Step 04a (Alert Sales Lead Immediately) and "No" to Step 04b (Log in Standard Enquiry Queue).',
        branchId: 'branch-we-triage',
        branchName: 'Urgency Triage',
        inputs: ['is_urgent (string/boolean)'],
        outputs: ['Yes path: Urgent', 'No path: Standard / Fallback'],
        platformSpecs: {
          zapier: {
            tool: 'Paths by Zapier',
            operation: 'Path A (Urgent) vs Path B (Fallback)',
            configTip:
              'Match Priority text contains "Urgent" on Path A, and configure Path B as Fallback.',
            limitationNote: 'Paths requires a paid Zapier plan.',
          },
          make: {
            tool: 'Flow Control: Router + Filters',
            operation: 'Urgent Filter & Fallback Route',
            configTip:
              'Set Route 1 filter to `priority` Equal to (case-insensitive) "Urgent" and enable Fallback on Route 2.',
          },
          n8n: {
            tool: 'IF Node',
            operation: '{{ ($json.priority || "").toLowerCase() === "urgent" }}',
            configTip:
              'True routes straight to the Sales Lead alert; False routes to the standard queue spreadsheet.',
          },
          'platform-independent': {
            tool: 'Condition Check',
            operation: 'Evaluate Priority == Urgent',
            configTip: 'Case-insensitive check with Fallback to standard queue.',
          },
        },
      },
      {
        id: 'we-urgent-alert',
        stepNumber: '04a',
        label: 'Alert Sales Lead Immediately',
        type: 'notification',
        subtitle: 'Priority alert · Slack / Email to Sales Lead',
        description:
          'Sends a high-priority notification with the visitor’s contact info and enquiry message directly to the sales lead.',
        whyNeeded:
          'Enables rapid follow-up on urgent commercial enquiries.',
        connectionSummary: 'Terminal step — urgent escalation delivered.',
        branchId: 'branch-we-triage',
        branchName: 'Urgency Triage',
        inputs: ['visitor_name', 'visitor_email', 'enquiry_message'],
        outputs: ['Urgent alert dispatched'],
        platformSpecs: {
          zapier: {
            tool: 'Slack (or Gmail)',
            operation: 'Send Direct Message / Priority Email',
            configTip: 'Include visitor email and full message so the sales lead can reply in one click.',
          },
          make: {
            tool: 'Slack (or Gmail)',
            operation: 'Create a Message (Urgent Escalation)',
            configTip: 'Map visitor name, email, and enquiry details to the sales lead channel or DM.',
          },
          n8n: {
            tool: 'Slack (or Gmail)',
            operation: 'Send Urgent Alert',
            configTip: 'Connected to the IF node’s True output.',
          },
          'platform-independent': {
            tool: 'Notification',
            operation: 'Escalate to Sales Lead',
            configTip: 'Send immediate high-priority alert with lead contact info.',
          },
        },
      },
      {
        id: 'we-standard-queue',
        stepNumber: '04b',
        label: 'Log in Standard Enquiry Queue',
        type: 'output',
        subtitle: 'Append to Google Sheets / CRM queue',
        description:
          'Appends routine enquiries into the shared Google Sheets or CRM enquiry queue for normal business-hour follow-up.',
        whyNeeded:
          'Keeps standard enquiries organized without interrupting the sales lead unnecessarily.',
        connectionSummary: 'Terminal step — standard enquiry queued.',
        branchId: 'branch-we-triage',
        branchName: 'Urgency Triage',
        inputs: ['visitor_name', 'visitor_email', 'enquiry_message'],
        outputs: ['Enquiry row added to queue'],
        platformSpecs: {
          zapier: {
            tool: 'Google Sheets',
            operation: 'Create Spreadsheet Row (Enquiry Queue)',
            configTip: 'Map Date, Name, Email, Message, and Status = "Pending Review".',
          },
          make: {
            tool: 'Google Sheets',
            operation: 'Add a Row (Enquiry Queue)',
            configTip: 'Attach to the Fallback route so every non-urgent lead is safely logged.',
          },
          n8n: {
            tool: 'Google Sheets',
            operation: 'Append Row in Sheet',
            configTip: 'Connect to the IF node’s False output.',
          },
          'platform-independent': {
            tool: 'Queue Output',
            operation: 'Store in Standard Enquiry Queue',
            configTip: 'Persist enquiry details for standard SLA follow-up.',
          },
        },
      },
    ],
    edges: [
      { id: 'we-e1', source: 'we-trigger', target: 'we-customer-email', label: 'Customer Reply', variant: 'branch' },
      { id: 'we-e2', source: 'we-trigger', target: 'we-urgency-check', label: 'Internal Triage', variant: 'branch' },
      { id: 'we-e3', source: 'we-urgency-check', target: 'we-urgent-alert', label: 'Yes', variant: 'yes' },
      { id: 'we-e4', source: 'we-urgency-check', target: 'we-standard-queue', label: 'No', variant: 'no' },
    ],
    assumptions: [
      {
        id: 'we-a1',
        category: 'Data Source',
        statement: 'The website enquiry form collects visitor name, email, message, and an optional Urgent checkbox/dropdown.',
      },
    ],
    missingInfo: [
      'Your website form tool (Webflow, WordPress, Tally, Typeform) and sales lead contact channel.',
    ],
    platformGuides: {
      zapier: {
        platform: 'zapier',
        overview:
          'Catch the website form submission, send the customer confirmation email via Gmail, then use Paths by Zapier to escalate Urgent leads or log standard leads in Google Sheets.',
        architectureNote:
          'In Zapier, placing the Customer Confirmation Gmail action right after the trigger (before Paths) avoids needing nested paths!',
        verificationNotices: [
          'Verify your exact website form trigger app (or Webhooks by Zapier) inside Zapier.',
        ],
        limitationsAndAlternatives: [
          {
            title: 'Paths by Zapier requires a paid plan',
            detail: 'Branching Urgent vs Standard enquiries uses Paths by Zapier.',
            alternative:
              'Log ALL enquiries to Google Sheets first, then add a Filter step for Urgent so only urgent rows send the Sales Lead alert.',
          },
        ],
        steps: [
          {
            stepNumber: '01',
            title: 'Catch Website Enquiry Submission',
            appOrService: 'Webhooks by Zapier / Form App',
            triggerOrActionName: 'Catch Hook / New Submission',
            verifyModuleName: 'Select your website form provider or Webhooks by Zapier.',
            configurationFields: [{ field: 'Fields', valueExample: 'name, email, message, priority' }],
            nextConnection: 'Connect to Gmail (Customer Confirmation) and Paths by Zapier.',
          },
          {
            stepNumber: '02',
            title: 'Send Customer Confirmation Email',
            appOrService: 'Gmail',
            triggerOrActionName: 'Send Email',
            configurationFields: [
              { field: 'To', valueExample: '{{1.email}}' },
              { field: 'Body', valueExample: 'Thanks {{1.name}}, we received your enquiry and will respond shortly.' },
            ],
            nextConnection: 'Connect to Paths by Zapier for urgency triage.',
          },
          {
            stepNumber: '03',
            title: 'Triage Urgent vs Standard Enquiries',
            appOrService: 'Paths by Zapier → Slack / Google Sheets',
            triggerOrActionName: 'Path A (Urgent → Slack) / Path B (Fallback → Sheets)',
            configurationFields: [
              { field: 'Path A Rule', valueExample: 'Priority contains "Urgent"' },
              { field: 'Path B Rule', valueExample: 'Fallback Path → Create Spreadsheet Row' },
            ],
            nextConnection: 'Complete.',
          },
        ],
      },
      make: {
        platform: 'make',
        overview:
          'Receive the enquiry via Custom Webhook, fan out with a Flow Control Router into Customer Confirmation (Route 1) and Urgency Triage Router (Route 2).',
        architectureNote: 'Parallel routes ensure the customer receives instant confirmation even if internal tools hiccup.',
        verificationNotices: ['Send one test submission after creating the Make Custom Webhook so Make learns the JSON structure.'],
        limitationsAndAlternatives: [],
        steps: [
          {
            stepNumber: '01',
            title: 'Receive Enquiry Webhook + Primary Router',
            appOrService: 'Webhooks → Flow Control: Router',
            triggerOrActionName: 'Custom Webhook → 2 Parallel Routes',
            configurationFields: [{ field: 'Webhook URL', valueExample: 'Paste into website form POST endpoint' }],
            nextConnection: 'Route 1 → Gmail (Customer); Route 2 → Secondary Router.',
          },
          {
            stepNumber: '02',
            title: 'Customer Reply & Internal Urgency Filters',
            appOrService: 'Gmail / Slack / Google Sheets',
            triggerOrActionName: 'Gmail Reply + Urgent Filter / Fallback Queue',
            configurationFields: [
              { field: 'Urgent Filter', valueExample: 'priority Equal to (CI) "Urgent"' },
              { field: 'Standard Route', valueExample: 'Enable "The fallback route" → Google Sheets: Add a Row' },
            ],
            nextConnection: 'Both branches finish cleanly.',
          },
        ],
      },
      n8n: {
        platform: 'n8n',
        overview:
          'Capture enquiries with a Webhook Trigger and wire two direct parallel outputs: one to Gmail for customer confirmation and one to an IF node checking urgency.',
        architectureNote: 'n8n runs both parallel branches directly from the Webhook Trigger with zero router overhead.',
        verificationNotices: ['Activate the workflow and use the Production Webhook URL in your live website form.'],
        limitationsAndAlternatives: [],
        steps: [
          {
            stepNumber: '01',
            title: 'Add Webhook Trigger',
            appOrService: 'Webhook Node',
            triggerOrActionName: 'POST /website-enquiry',
            configurationFields: [{ field: 'HTTP Method', valueExample: 'POST' }],
            nextConnection: 'Drag two parallel wires: to Gmail (Customer) and to IF Node (Urgency).',
          },
          {
            stepNumber: '02',
            title: 'Send Customer Reply & Triage Urgency',
            appOrService: 'Gmail / IF Node → Slack & Google Sheets',
            triggerOrActionName: 'Parallel Customer Reply + IF Priority Check',
            configurationFields: [
              { field: 'IF Condition', valueExample: '{{ ($json.priority || "").toLowerCase() }} equals "urgent"' },
              { field: 'True / False', valueExample: 'True → Slack Sales Lead · False → Google Sheets Queue' },
            ],
            nextConnection: 'Complete.',
          },
        ],
      },
      'platform-independent': {
        platform: 'platform-independent',
        overview:
          'Capture incoming website enquiries, immediately confirm receipt to the visitor, and triage internal routing based on urgency.',
        architectureNote: 'Splitting customer acknowledgement from internal triage guarantees rapid visitor replies.',
        verificationNotices: [],
        limitationsAndAlternatives: [],
        steps: [
          {
            stepNumber: '01',
            title: 'Enquiry Submission Trigger',
            appOrService: 'Website Form Webhook',
            triggerOrActionName: 'On Enquiry Submitted',
            configurationFields: [{ field: 'Payload', valueExample: 'visitor_name, visitor_email, message, priority' }],
            nextConnection: 'Fan out to Customer Confirmation and Urgency Triage.',
          },
          {
            stepNumber: '02',
            title: 'Parallel Reply & Priority Triage',
            appOrService: 'Email + Condition + Queue',
            triggerOrActionName: 'Send Reply · Route Urgent vs Standard',
            configurationFields: [{ field: 'Urgent Rule', valueExample: 'priority == "Urgent"' }],
            nextConnection: 'Complete.',
          },
        ],
      },
    },
  };
}
