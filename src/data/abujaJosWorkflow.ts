import type {
  AutomationPlatform,
  PlatformImplementationGuide,
  WorkflowDefinition,
} from '../types/workflow';

export const ABUJA_JOS_WEATHER_BRIEF =
  'Every morning at 7 AM, retrieve the weather forecast for Abuja. If the temperature is below 20°C, send Joshua a cold-weather warning. Otherwise, send him a normal weather update. Also retrieve the weather for Jos. If the temperature is below 18°C, send Grace a cold-weather warning. Otherwise, send her a normal weather update.';

function buildAbujaJosPlatformGuides(): Record<
  AutomationPlatform,
  PlatformImplementationGuide
> {
  return {
    zapier: {
      platform: 'zapier',
      overview:
        'Use Schedule by Zapier as a single daily trigger, split into two top-level Paths (Abuja and Jos), fetch each city’s forecast with Weather by Zapier, then evaluate each temperature threshold with Nested Paths before sending emails via Gmail.',
      architectureNote:
        'Zapier uses Paths by Zapier to branch from a single trigger. Because this workflow needs two city branches AND a Yes/No temperature split inside each city, it requires Nested Paths (two levels deep).',
      verificationNotices: [
        'Verify inside Zapier whether "Weather by Zapier" returns temperature in Celsius or Fahrenheit for your account—enable Metric / Celsius or convert before comparing to 20°C and 18°C.',
        'Confirm exact event names in Weather by Zapier ("Get Current Weather" vs "Get Today\'s Forecast") depending on whether you want live 7 AM temperature or the daily low/high.',
      ],
      limitationsAndAlternatives: [
        {
          title: 'Paths by Zapier requires a paid Zapier plan',
          detail:
            'Multi-branch Paths and Nested Paths are not available on Zapier’s Free tier (they require a Pro / Team plan or higher).',
          alternative:
            'On a lower Zapier plan, build two separate single-city Zaps (one for Abuja at 7:00 AM and one for Jos at 7:00 AM), or use a Formatting / Code step to compose the subject and body text dynamically so only one Gmail action is needed per city.',
        },
        {
          title: 'Boundary temperatures (exactly 20°C or 18°C)',
          detail:
            'If Path A checks "Less than 20" and Path B checks "Greater than 20", an exact reading of 20°C would be skipped.',
          alternative:
            'Set the "No / Normal Update" path rule to "Greater than or equal to 20" (and >= 18 for Jos) or configure it as the Fallback Path so no morning update is ever dropped.',
        },
      ],
      steps: [
        {
          stepNumber: '01',
          title: 'Create Daily 7:00 AM Schedule Trigger',
          appOrService: 'Schedule by Zapier',
          triggerOrActionName: 'Every Day',
          configurationFields: [
            { field: 'Time of Day', valueExample: '7:00 AM' },
            { field: 'Trigger on weekends?', valueExample: 'Yes' },
            {
              field: 'Zapier Account Timezone',
              valueExample: 'Africa/Lagos (WAT, UTC+1)',
            },
          ],
          nextConnection:
            'Add a "Paths by Zapier" step directly beneath the trigger to split into Path A (Abuja) and Path B (Jos).',
          tip: 'Test the trigger first so Zapier generates sample date/time fields for downstream steps.',
        },
        {
          stepNumber: '02',
          title: 'Split into Two Top-Level City Paths',
          appOrService: 'Paths by Zapier',
          triggerOrActionName: 'Paths (Split into Path A: Abuja & Path B: Jos)',
          configurationFields: [
            {
              field: 'Path A Name & Rule',
              valueExample: 'Abuja Branch — Always continue (e.g., Day of Week exists)',
            },
            {
              field: 'Path B Name & Rule',
              valueExample: 'Jos Branch — Always continue (e.g., Day of Week exists)',
            },
          ],
          nextConnection:
            'Inside Path A add the Abuja Weather lookup; inside Path B add the Jos Weather lookup.',
          tip: 'Both top-level paths run independently whenever the 7:00 AM trigger fires.',
        },
        {
          stepNumber: '03',
          title: 'Retrieve Abuja Weather Forecast (Path A)',
          appOrService: 'Weather by Zapier',
          triggerOrActionName: 'Get Current Weather / Get Today\'s Forecast',
          verifyModuleName:
            'Verify whether you prefer "Get Current Weather" or "Get Today\'s Forecast" inside Weather by Zapier.',
          configurationFields: [
            { field: 'Latitude / Longitude (Abuja)', valueExample: '9.0765, 7.3986' },
            { field: 'Units', valueExample: 'Celsius (Metric)' },
          ],
          nextConnection:
            'Add a Nested "Paths by Zapier" step inside Path A to check if temperature is below 20°C.',
        },
        {
          stepNumber: '04',
          title: 'Branch Abuja Temperature (< 20°C vs >= 20°C) & Email Joshua',
          appOrService: 'Nested Paths by Zapier → Gmail',
          triggerOrActionName: 'Nested Paths + Gmail: Send Email',
          configurationFields: [
            {
              field: 'Nested Path Yes Rule',
              valueExample: 'Temperature (Number) Less than 20 → Gmail to Joshua (Cold-Weather Warning)',
            },
            {
              field: 'Nested Path No / Fallback Rule',
              valueExample: 'Temperature (Number) Greater than or equal to 20 (or Fallback) → Gmail to Joshua (Normal Update)',
            },
            {
              field: 'Gmail Body Data Mapping',
              valueExample:
                'Hi Joshua, Abuja is currently {{Weather.Temperature}}°C ({{Weather.Summary}}).',
            },
          ],
          nextConnection: 'Path A ends after Joshua’s email is dispatched.',
        },
        {
          stepNumber: '05',
          title: 'Retrieve Jos Weather Forecast (Path B)',
          appOrService: 'Weather by Zapier',
          triggerOrActionName: 'Get Current Weather / Get Today\'s Forecast',
          verifyModuleName:
            'Verify the exact Weather by Zapier event name and ensure Celsius units are selected.',
          configurationFields: [
            { field: 'Latitude / Longitude (Jos)', valueExample: '9.8965, 8.8583' },
            { field: 'Units', valueExample: 'Celsius (Metric)' },
          ],
          nextConnection:
            'Add a Nested "Paths by Zapier" step inside Path B to check if temperature is below 18°C.',
        },
        {
          stepNumber: '06',
          title: 'Branch Jos Temperature (< 18°C vs >= 18°C) & Email Grace',
          appOrService: 'Nested Paths by Zapier → Gmail',
          triggerOrActionName: 'Nested Paths + Gmail: Send Email',
          configurationFields: [
            {
              field: 'Nested Path Yes Rule',
              valueExample: 'Temperature (Number) Less than 18 → Gmail to Grace (Cold-Weather Warning)',
            },
            {
              field: 'Nested Path No / Fallback Rule',
              valueExample: 'Temperature (Number) Greater than or equal to 18 (or Fallback) → Gmail to Grace (Normal Update)',
            },
            {
              field: 'Gmail Body Data Mapping',
              valueExample:
                'Hi Grace, Jos is currently {{Weather.Temperature}}°C ({{Weather.Summary}}).',
            },
          ],
          nextConnection: 'Path B ends after Grace’s email is dispatched.',
        },
      ],
    },
    make: {
      platform: 'make',
      overview:
        'Configure a Make.com Scenario scheduled daily at 07:00, place a Flow Control Router as the first step to create two independent parallel routes (Abuja and Jos), look up each city with the Weather module, and use a second Router with Filters (including a Fallback route) before Gmail.',
      architectureNote:
        'Make.com Scenarios trigger via Schedule settings on the first module. Placing a Flow Control: Router right at the start lets both city routes run cleanly without coupling Abuja and Jos.',
      verificationNotices: [
        'Verify the exact Weather app module name in Make.com ("Weather > Get current weather" vs "Get daily weather forecast") as Make periodically updates built-in Weather module labels.',
        'Confirm your Make.com organization timezone is set to Africa/Lagos (WAT) in Scenario Schedule settings.',
      ],
      limitationsAndAlternatives: [
        {
          title: 'Always enable the Fallback route on Make.com Filters',
          detail:
            'If you use manual numeric filters without a Fallback route, an exact 20°C (Abuja) or 18°C (Jos) reading or unexpected decimal formatting could stop the bundle from continuing.',
          alternative:
            'Configure the "Yes" filter as Numeric Less than 20 (or 18), and enable "The fallback route" checkbox on the "No / Normal Update" filter so every non-cold reading is guaranteed to send.',
        },
        {
          title: 'Weather module availability / custom API',
          detail:
            'If the built-in Make Weather module lacks specific forecast fields you want, you can substitute a direct weather API call.',
          alternative:
            'Replace the Weather module with "HTTP > Make a request" pointing to OpenWeatherMap or WeatherAPI with `units=metric`.',
        },
      ],
      steps: [
        {
          stepNumber: '01',
          title: 'Configure Daily 07:00 Scenario Schedule + Primary Router',
          appOrService: 'Make Scenario Schedule + Flow Control',
          triggerOrActionName: 'Schedule (Every Day at 07:00) → Flow Control: Router',
          configurationFields: [
            { field: 'Run scenario', valueExample: 'Every day' },
            { field: 'Time', valueExample: '07:00 (Africa/Lagos timezone)' },
            { field: 'Router Output Routes', valueExample: '2 routes: Route 1 (Abuja), Route 2 (Jos)' },
          ],
          nextConnection:
            'Connect Route 1 to the Abuja Weather module and Route 2 to the Jos Weather module.',
        },
        {
          stepNumber: '02',
          title: 'Retrieve Abuja Weather Forecast (Route 1)',
          appOrService: 'Weather (Make built-in app)',
          triggerOrActionName: 'Get current weather',
          verifyModuleName:
            'Verify the exact module label ("Get current weather" or "Get daily weather forecast") inside Make.com’s Weather app.',
          configurationFields: [
            { field: 'Location / City', valueExample: 'Abuja, NG' },
            { field: 'Temperature Unit', valueExample: 'Celsius (°C)' },
          ],
          nextConnection:
            'Attach a second "Flow Control: Router" right after the Abuja Weather module.',
        },
        {
          stepNumber: '03',
          title: 'Filter Abuja Temperature (< 20°C vs Fallback) & Send Gmail to Joshua',
          appOrService: 'Flow Control: Router + Filters → Gmail',
          triggerOrActionName: 'Router Filters + Gmail: Send an Email',
          configurationFields: [
            {
              field: 'Yes Filter (Cold Warning)',
              valueExample: 'Condition: {{2.temperature}} Numeric operators: Less than 20',
            },
            {
              field: 'No Filter (Normal Update)',
              valueExample: 'Enable "The fallback route" (covers >= 20°C safely)',
            },
            {
              field: 'Gmail Fields (Both Routes)',
              valueExample:
                'To: joshua@example.com · Subject: Abuja Weather · Content: Temp is {{2.temperature}}°C',
            },
          ],
          nextConnection: 'Route 1 completes once Joshua’s email is sent.',
        },
        {
          stepNumber: '04',
          title: 'Retrieve Jos Weather Forecast (Route 2)',
          appOrService: 'Weather (Make built-in app)',
          triggerOrActionName: 'Get current weather',
          verifyModuleName:
            'Verify the exact Weather module name inside Make.com and confirm Celsius output.',
          configurationFields: [
            { field: 'Location / City', valueExample: 'Jos, NG' },
            { field: 'Temperature Unit', valueExample: 'Celsius (°C)' },
          ],
          nextConnection:
            'Attach a second "Flow Control: Router" right after the Jos Weather module.',
        },
        {
          stepNumber: '05',
          title: 'Filter Jos Temperature (< 18°C vs Fallback) & Send Gmail to Grace',
          appOrService: 'Flow Control: Router + Filters → Gmail',
          triggerOrActionName: 'Router Filters + Gmail: Send an Email',
          configurationFields: [
            {
              field: 'Yes Filter (Cold Warning)',
              valueExample: 'Condition: {{5.temperature}} Numeric operators: Less than 18',
            },
            {
              field: 'No Filter (Normal Update)',
              valueExample: 'Enable "The fallback route" (covers >= 18°C safely)',
            },
            {
              field: 'Gmail Fields (Both Routes)',
              valueExample:
                'To: grace@example.com · Subject: Jos Weather · Content: Temp is {{5.temperature}}°C',
            },
          ],
          nextConnection: 'Route 2 completes once Grace’s email is sent.',
        },
      ],
    },
    n8n: {
      platform: 'n8n',
      overview:
        'Start with a single Schedule Trigger node set to 07:00 in Africa/Lagos timezone, drag TWO direct output wires straight from the Schedule Trigger into parallel OpenWeatherMap nodes (no separate router needed in n8n), evaluate each temperature with an IF node, and connect True/False outputs to Gmail or Send Email (SMTP) nodes.',
      architectureNote:
        'Unlike Zapier or Make.com, n8n does NOT require a separate Router node to create parallel branches—you simply connect two outgoing wires directly from the Schedule Trigger node’s output handle.',
      verificationNotices: [
        'Set Workflow Settings → Timezone to "Africa/Lagos" in n8n; otherwise the Schedule Trigger defaults to the server timezone (often UTC).',
        'Verify whether your OpenWeatherMap node returns temperature under `{{ $json.main.temp }}` (Current Weather) or `{{ $json.list[0].main.temp }}` (5-Day Forecast) after running a test execution.',
      ],
      limitationsAndAlternatives: [
        {
          title: 'OpenWeatherMap API key setup vs HTTP Request',
          detail:
            'The built-in OpenWeatherMap node requires an OpenWeatherMap API key credential.',
          alternative:
            'If you prefer a no-key weather source like Open-Meteo, replace the OpenWeatherMap nodes with standard n8n "HTTP Request" nodes calling `https://api.open-meteo.com/v1/forecast`.',
        },
        {
          title: 'Strict `<` comparison handles exact 20°C and 18°C automatically',
          detail:
            'In n8n’s IF node, checking Number `< 20` routes strictly below 20 to the True branch and automatically routes `>= 20` (including exact 20°C) to the False branch.',
          alternative:
            'Always pin sample JSON from a test run before writing IF expressions so you confirm the temperature is parsed as a Number rather than a String.',
        },
      ],
      steps: [
        {
          stepNumber: '01',
          title: 'Add Schedule Trigger Node (Daily at 07:00)',
          appOrService: 'n8n Core Trigger',
          triggerOrActionName: 'Schedule Trigger',
          configurationFields: [
            { field: 'Trigger Interval', valueExample: 'Days' },
            { field: 'Days Between Triggers', valueExample: '1' },
            { field: 'Trigger at Hour / Minute', valueExample: '7 / 0' },
            { field: 'Workflow Settings → Timezone', valueExample: 'Africa/Lagos' },
          ],
          nextConnection:
            'Drag two direct parallel connections from Schedule Trigger’s single output handle: one to the Abuja OpenWeatherMap node and one to the Jos OpenWeatherMap node.',
          tip: 'n8n executes both connected downstream branches independently without needing a Router node.',
        },
        {
          stepNumber: '02',
          title: 'Retrieve Abuja Weather (Branch 1)',
          appOrService: 'OpenWeatherMap (or HTTP Request)',
          triggerOrActionName: 'OpenWeatherMap: Current Weather',
          verifyModuleName:
            'Confirm field path (`$json.main.temp`) via Execute Step after adding OpenWeatherMap credentials.',
          configurationFields: [
            { field: 'Operation', valueExample: 'Current Weather' },
            { field: 'Format', valueExample: 'Metric (°C)' },
            { field: 'City', valueExample: 'Abuja,NG' },
          ],
          nextConnection: 'Connect output directly to the Abuja IF node.',
        },
        {
          stepNumber: '03',
          title: 'Check Abuja Temperature (< 20°C) & Email Joshua',
          appOrService: 'IF Node → Gmail (or Send Email SMTP)',
          triggerOrActionName: 'IF Node → Gmail: Send a Message',
          configurationFields: [
            {
              field: 'IF Condition (Number)',
              valueExample: '{{ $json.main.temp }} is less than 20',
            },
            {
              field: 'True Output → Gmail (Cold Warning)',
              valueExample:
                'To: joshua@example.com · Subject: Cold Weather Warning (Abuja) · Message: Current temp is {{ $json.main.temp }}°C.',
            },
            {
              field: 'False Output → Gmail (Normal Update)',
              valueExample:
                'To: joshua@example.com · Subject: Daily Abuja Weather · Message: Current temp is {{ $json.main.temp }}°C.',
            },
          ],
          nextConnection: 'Branch 1 ends at the two Gmail / SMTP notification nodes.',
        },
        {
          stepNumber: '04',
          title: 'Retrieve Jos Weather (Branch 2)',
          appOrService: 'OpenWeatherMap (or HTTP Request)',
          triggerOrActionName: 'OpenWeatherMap: Current Weather',
          verifyModuleName:
            'Confirm field path (`$json.main.temp`) via Execute Step for Jos,NG.',
          configurationFields: [
            { field: 'Operation', valueExample: 'Current Weather' },
            { field: 'Format', valueExample: 'Metric (°C)' },
            { field: 'City', valueExample: 'Jos,NG' },
          ],
          nextConnection: 'Connect output directly to the Jos IF node.',
        },
        {
          stepNumber: '05',
          title: 'Check Jos Temperature (< 18°C) & Email Grace',
          appOrService: 'IF Node → Gmail (or Send Email SMTP)',
          triggerOrActionName: 'IF Node → Gmail: Send a Message',
          configurationFields: [
            {
              field: 'IF Condition (Number)',
              valueExample: '{{ $json.main.temp }} is less than 18',
            },
            {
              field: 'True Output → Gmail (Cold Warning)',
              valueExample:
                'To: grace@example.com · Subject: Cold Weather Warning (Jos) · Message: Current temp is {{ $json.main.temp }}°C.',
            },
            {
              field: 'False Output → Gmail (Normal Update)',
              valueExample:
                'To: grace@example.com · Subject: Daily Jos Weather · Message: Current temp is {{ $json.main.temp }}°C.',
            },
          ],
          nextConnection: 'Branch 2 ends at the two Gmail / SMTP notification nodes.',
        },
      ],
    },
    'platform-independent': {
      platform: 'platform-independent',
      overview:
        'A tool-neutral blueprint consisting of 1 daily Schedule Trigger fanning out into 2 independent Parallel Branches (Abuja and Jos), each executing a Weather Lookup, a numeric Condition Check, and a targeted Notification dispatch.',
      architectureNote:
        'Keeping Abuja and Jos as sibling parallel branches ensures isolation: if one city’s lookup fails or a recipient’s delivery channel is changed later, the other branch continues uninterrupted.',
      verificationNotices: [
        'Confirm your chosen weather provider returns numeric Celsius temperatures and handles city disambiguation (Abuja, NG and Jos, NG).',
        'Verify your scheduler timezone is locked to Africa/Lagos (UTC+1).',
      ],
      limitationsAndAlternatives: [
        {
          title: 'Boundary value coverage (20°C and 18°C)',
          detail:
            'Strict "below" checks must pair with an exhaustive "otherwise (>=)" branch so boundary temperatures are never dropped.',
          alternative:
            'Always implement the "No" path as an explicit Else / Fallback branch rather than an inverted strict ">" condition.',
        },
      ],
      steps: [
        {
          stepNumber: '01',
          title: 'Schedule Trigger (07:00 Daily)',
          appOrService: 'Scheduler / Cron',
          triggerOrActionName: 'Schedule Trigger',
          configurationFields: [
            { field: 'Cadence', valueExample: 'Daily at 07:00 (0 7 * * *)' },
            { field: 'Timezone', valueExample: 'Africa/Lagos (UTC+1)' },
          ],
          nextConnection:
            'Emit execution simultaneously into Parallel Branch 1 (Abuja) and Parallel Branch 2 (Jos).',
        },
        {
          stepNumber: '02',
          title: 'Parallel Branch 1: Abuja Weather Lookup & Condition Check',
          appOrService: 'Weather API + Conditional Logic',
          triggerOrActionName: 'Weather Lookup → Condition Check (< 20°C)',
          configurationFields: [
            { field: 'Query', valueExample: 'City: Abuja, NG · Units: °C' },
            { field: 'Rule', valueExample: 'If abuja_temperature_c < 20 → Cold Warning; Else → Normal Update' },
            { field: 'Recipient', valueExample: 'Joshua' },
          ],
          nextConnection: 'Dispatch selected notification message to Joshua.',
        },
        {
          stepNumber: '03',
          title: 'Parallel Branch 2: Jos Weather Lookup & Condition Check',
          appOrService: 'Weather API + Conditional Logic',
          triggerOrActionName: 'Weather Lookup → Condition Check (< 18°C)',
          configurationFields: [
            { field: 'Query', valueExample: 'City: Jos, NG · Units: °C' },
            { field: 'Rule', valueExample: 'If jos_temperature_c < 18 → Cold Warning; Else → Normal Update' },
            { field: 'Recipient', valueExample: 'Grace' },
          ],
          nextConnection: 'Dispatch selected notification message to Grace.',
        },
      ],
    },
  };
}

export function buildAbujaJosWeatherWorkflow(
  platform: AutomationPlatform
): WorkflowDefinition {
  return {
    id: 'demo-abuja-jos-weather-alerts',
    templateId: 'daily-weather-email',
    title: 'Daily Abuja & Jos Weather Alert Automation',
    objective:
      'Automatically check morning temperatures for Abuja and Jos every day at 7:00 AM and send Joshua and Grace either a cold-weather warning or a normal weather update based on each city’s temperature threshold.',
    summary:
      'Runs daily at 7:00 AM and splits immediately into two independent parallel branches—one evaluating Abuja temperatures for Joshua (< 20°C) and another evaluating Jos temperatures for Grace (< 18°C).',
    branchExplanation:
      'This workflow uses two levels of branching. First, the 7:00 AM trigger fans out into two independent parallel branches (Abuja and Jos) so neither city blocks the other. Inside each branch, a conditional check evaluates that city’s temperature threshold (< 20°C for Abuja, < 18°C for Jos) and routes to exactly one of two mutually exclusive notifications (Cold-Weather Warning on Yes, Normal Weather Update on No).',
    sourceBrief: ABUJA_JOS_WEATHER_BRIEF,
    platform,
    isDemoData: true,
    triggerNodeId: 'trigger-daily-7am',
    branches: [
      {
        id: 'branch-abuja',
        name: 'Abuja Branch (Joshua)',
        summary:
          'Retrieves Abuja weather forecast, checks whether temperature is below 20°C, and notifies Joshua accordingly.',
        accentColor: 'blue',
        entryNodeId: 'action-abuja-weather',
      },
      {
        id: 'branch-jos',
        name: 'Jos Branch (Grace)',
        summary:
          'Retrieves Jos weather forecast independently, checks whether temperature is below 18°C, and notifies Grace accordingly.',
        accentColor: 'purple',
        entryNodeId: 'action-jos-weather',
      },
    ],
    nodes: [
      {
        id: 'trigger-daily-7am',
        stepNumber: '01',
        label: 'Every Morning at 7:00 AM',
        type: 'schedule',
        subtitle: 'Daily recurring trigger (WAT)',
        description:
          'Starts the automation every morning at 7:00 AM local time and kicks off both city weather branches simultaneously.',
        whyNeeded:
          'Without a recurring schedule trigger, someone would have to check forecasts manually every morning.',
        connectionSummary:
          'Splits directly into two parallel branches: Abuja Branch (Step 02) and Jos Branch (Step 05).',
        inputs: ['Cron schedule: 0 7 * * *', 'Timezone: Africa/Lagos (WAT, UTC+1)'],
        outputs: [
          'Execution timestamp (ISO-8601)',
          'Parallel trigger signal → Abuja Branch',
          'Parallel trigger signal → Jos Branch',
        ],
        platformSpecs: {
          zapier: {
            tool: 'Schedule by Zapier → Paths by Zapier',
            operation: 'Every Day (7:00 AM) → Split into Abuja & Jos Paths',
            configTip:
              'Set Time of Day to 7:00 AM, enable weekends, then place Paths by Zapier right below to branch into Abuja and Jos.',
            limitationNote:
              'Paths by Zapier requires a paid Zapier plan (Pro or higher).',
          },
          make: {
            tool: 'Scenario Schedule → Flow Control: Router',
            operation: 'Every Day at 07:00 → 2 Parallel Routes',
            configTip:
              'Set Scenario Schedule to Every Day at 07:00 (Africa/Lagos) and use Flow Control: Router as the fan-out point for Abuja and Jos.',
          },
          n8n: {
            tool: 'Schedule Trigger',
            operation: 'Days (07:00) · Direct Parallel Wires',
            configTip:
              'Set Workflow Timezone to Africa/Lagos, then drag two output wires directly from this node—n8n needs no separate router for parallel branches.',
          },
          'platform-independent': {
            tool: 'Schedule Trigger',
            operation: 'Daily 07:00 → Parallel Branch Split',
            configTip:
              'Configure a daily 07:00 cron trigger in Africa/Lagos timezone that invokes both city workflows in parallel.',
          },
        },
      },
      // PARALLEL BRANCH 1 — ABUJA
      {
        id: 'action-abuja-weather',
        stepNumber: '02',
        label: 'Retrieve Abuja Weather Forecast',
        type: 'action',
        subtitle: 'Weather lookup · Abuja, NG',
        description:
          'Queries the weather service for Abuja, Nigeria to fetch the current morning temperature in Celsius and weather summary.',
        whyNeeded:
          'Provides the live temperature measurement needed to decide whether Joshua needs a cold-weather warning.',
        connectionSummary:
          'Passes Abuja’s Celsius temperature to Step 03 (Temperature below 20°C?).',
        branchId: 'branch-abuja',
        branchName: 'Abuja Branch',
        inputs: ['City: Abuja, Nigeria', 'Units: Metric (°C)', 'Trigger timestamp'],
        outputs: [
          'abuja_temperature_c (number)',
          'abuja_condition_summary (string)',
        ],
        platformSpecs: {
          zapier: {
            tool: 'Weather by Zapier',
            operation: "Get Current Weather / Get Today's Forecast",
            configTip:
              'Enter Abuja coordinates (9.0765, 7.3986) and confirm Celsius/Metric units before mapping temperature.',
            verifyInPlatform:
              'Verify exact event name ("Get Current Weather" vs "Get Today\'s Forecast") in Zapier.',
          },
          make: {
            tool: 'Weather Module',
            operation: 'Get current weather',
            configTip:
              'Set location to Abuja, NG and select Celsius (°C) so downstream filters compare metric values.',
            verifyInPlatform:
              'Verify the exact Weather module name inside Make.com (or use HTTP module with OpenWeatherMap).',
          },
          n8n: {
            tool: 'OpenWeatherMap (or HTTP Request)',
            operation: 'Get Current Weather (Abuja,NG)',
            configTip:
              'Select Format: Metric (°C) and City: Abuja,NG. Inspect `$json.main.temp` after running a test step.',
          },
          'platform-independent': {
            tool: 'Weather Lookup',
            operation: 'Fetch Abuja Forecast (°C)',
            configTip:
              'Perform an HTTP GET forecast call for Abuja in Celsius and extract numeric temperature.',
          },
        },
      },
      {
        id: 'condition-abuja-temp',
        stepNumber: '03',
        label: 'Temperature below 20°C?',
        type: 'condition',
        subtitle: 'Threshold check: abuja_temp < 20',
        description:
          'Compares Abuja’s retrieved temperature against 20°C to choose between a cold-weather warning and a normal update.',
        whyNeeded:
          'Ensures Joshua receives an urgent cold warning only when Abuja is chilly, and a calm regular update otherwise.',
        connectionSummary:
          'Routes "Yes" (< 20°C) to Step 04a and "No" (>= 20°C / Fallback) to Step 04b.',
        branchId: 'branch-abuja',
        branchName: 'Abuja Branch',
        inputs: ['abuja_temperature_c (number)', 'Threshold: 20°C'],
        outputs: [
          'Yes path: abuja_temperature_c < 20',
          'No path: abuja_temperature_c >= 20 (Fallback)',
        ],
        platformSpecs: {
          zapier: {
            tool: 'Nested Paths by Zapier',
            operation: 'Path Rules (< 20 vs >= 20 / Fallback)',
            configTip:
              'Use Number "Less than 20" on Path A and "Greater than or equal to 20" (or Fallback) on Path B so exact 20°C is never skipped.',
            limitationNote:
              'Nested Paths require a paid Zapier plan.',
          },
          make: {
            tool: 'Flow Control: Router + Filters',
            operation: 'Filter (< 20) & Fallback Route (>= 20)',
            configTip:
              'Add a Router after the Abuja Weather module. Set Route 1 filter to Numeric Less than 20 and check "The fallback route" on Route 2.',
          },
          n8n: {
            tool: 'IF Node',
            operation: 'Number: {{ $json.main.temp }} < 20',
            configTip:
              'Use Number comparison `{{ $json.main.temp }}` is less than `20`. True output handles cold warning; False output automatically handles >= 20°C.',
          },
          'platform-independent': {
            tool: 'Condition Check',
            operation: 'Evaluate abuja_temp < 20°C',
            configTip:
              'Use strict less-than for the Yes branch and an exhaustive Else/Fallback for >= 20°C.',
          },
        },
      },
      {
        id: 'notify-joshua-cold',
        stepNumber: '04a',
        label: 'Send Joshua Cold-Weather Warning',
        type: 'notification',
        subtitle: 'Alert email · Recipient: Joshua',
        description:
          'Sends Joshua a cold-weather warning email with Abuja’s temperature reading and a reminder to dress warmly.',
        whyNeeded:
          'Delivers actionable cold-weather advice to Joshua when Abuja drops below 20°C.',
        connectionSummary:
          'Terminal step — completes the Abuja cold-weather warning path.',
        branchId: 'branch-abuja',
        branchName: 'Abuja Branch',
        inputs: [
          'Recipient: Joshua',
          'abuja_temperature_c (< 20°C)',
          'Cold-weather warning subject & body',
        ],
        outputs: ['Email delivery confirmation for Joshua'],
        platformSpecs: {
          zapier: {
            tool: 'Gmail',
            operation: 'Send Email (Cold Warning → Joshua)',
            configTip:
              'Map Weather temperature and summary fields into the Gmail subject and body for Joshua.',
          },
          make: {
            tool: 'Gmail',
            operation: 'Send an Email (Cold Warning → Joshua)',
            configTip:
              'Map `{{2.temperature}}` from the Abuja Weather module into the email body addressed to Joshua.',
          },
          n8n: {
            tool: 'Gmail (or Send Email SMTP)',
            operation: 'Send Message (Cold Warning → Joshua)',
            configTip:
              'Connect to the IF node’s True output and include `{{ $json.main.temp }}°C` in the message body.',
          },
          'platform-independent': {
            tool: 'Notification',
            operation: 'Send Cold-Weather Warning to Joshua',
            configTip:
              'Dispatch an alert message with Abuja’s temperature reading to Joshua’s preferred channel.',
          },
        },
      },
      {
        id: 'notify-joshua-normal',
        stepNumber: '04b',
        label: 'Send Joshua Normal Weather Update',
        type: 'notification',
        subtitle: 'Standard email · Recipient: Joshua',
        description:
          'Sends Joshua the routine morning weather update for Abuja when temperatures are 20°C or warmer.',
        whyNeeded:
          'Keeps Joshua informed every morning even when no cold warning is necessary.',
        connectionSummary:
          'Terminal step — completes the Abuja normal weather update path.',
        branchId: 'branch-abuja',
        branchName: 'Abuja Branch',
        inputs: [
          'Recipient: Joshua',
          'abuja_temperature_c (>= 20°C)',
          'Normal weather update template',
        ],
        outputs: ['Email delivery confirmation for Joshua'],
        platformSpecs: {
          zapier: {
            tool: 'Gmail',
            operation: 'Send Email (Normal Update → Joshua)',
            configTip:
              'Place inside the >= 20 / Fallback Nested Path and map Abuja temperature and forecast summary.',
          },
          make: {
            tool: 'Gmail',
            operation: 'Send an Email (Normal Update → Joshua)',
            configTip:
              'Attach to the Fallback route of the Abuja Router and map `{{2.temperature}}` into Joshua’s update.',
          },
          n8n: {
            tool: 'Gmail (or Send Email SMTP)',
            operation: 'Send Message (Normal Update → Joshua)',
            configTip:
              'Connect to the IF node’s False output so any reading >= 20°C sends the normal update.',
          },
          'platform-independent': {
            tool: 'Notification',
            operation: 'Send Normal Weather Update to Joshua',
            configTip:
              'Dispatch the standard daily weather summary to Joshua.',
          },
        },
      },
      // PARALLEL BRANCH 2 — JOS
      {
        id: 'action-jos-weather',
        stepNumber: '05',
        label: 'Retrieve Jos Weather Forecast',
        type: 'action',
        subtitle: 'Weather lookup · Jos, NG',
        description:
          'Runs independently alongside Abuja to query the weather service for Jos, Nigeria in Celsius.',
        whyNeeded:
          'Provides Jos’s live temperature independently so Grace’s alert does not depend on Abuja’s API call.',
        connectionSummary:
          'Passes Jos’s Celsius temperature to Step 06 (Temperature below 18°C?).',
        branchId: 'branch-jos',
        branchName: 'Jos Branch',
        inputs: ['City: Jos, Nigeria', 'Units: Metric (°C)', 'Trigger timestamp'],
        outputs: [
          'jos_temperature_c (number)',
          'jos_condition_summary (string)',
        ],
        platformSpecs: {
          zapier: {
            tool: 'Weather by Zapier',
            operation: "Get Current Weather / Get Today's Forecast",
            configTip:
              'Enter Jos coordinates (9.8965, 8.8583) inside Path B and verify Celsius/Metric units.',
            verifyInPlatform:
              'Verify exact event name ("Get Current Weather" vs "Get Today\'s Forecast") in Zapier.',
          },
          make: {
            tool: 'Weather Module',
            operation: 'Get current weather',
            configTip:
              'Set location to Jos, NG and select Celsius (°C) on Route 2 of the primary Router.',
            verifyInPlatform:
              'Verify the exact Weather module name inside Make.com (or use HTTP module with OpenWeatherMap).',
          },
          n8n: {
            tool: 'OpenWeatherMap (or HTTP Request)',
            operation: 'Get Current Weather (Jos,NG)',
            configTip:
              'Select Format: Metric (°C) and City: Jos,NG. Connected directly from Schedule Trigger in parallel.',
          },
          'platform-independent': {
            tool: 'Weather Lookup',
            operation: 'Fetch Jos Forecast (°C)',
            configTip:
              'Perform an independent HTTP GET forecast call for Jos in Celsius.',
          },
        },
      },
      {
        id: 'condition-jos-temp',
        stepNumber: '06',
        label: 'Temperature below 18°C?',
        type: 'condition',
        subtitle: 'Threshold check: jos_temp < 18',
        description:
          'Compares Jos’s retrieved temperature against 18°C to choose between a cold-weather warning and a normal update for Grace.',
        whyNeeded:
          'Jos has a cooler climate threshold (18°C vs Abuja’s 20°C), so it requires its own independent decision check.',
        connectionSummary:
          'Routes "Yes" (< 18°C) to Step 07a and "No" (>= 18°C / Fallback) to Step 07b.',
        branchId: 'branch-jos',
        branchName: 'Jos Branch',
        inputs: ['jos_temperature_c (number)', 'Threshold: 18°C'],
        outputs: [
          'Yes path: jos_temperature_c < 18',
          'No path: jos_temperature_c >= 18 (Fallback)',
        ],
        platformSpecs: {
          zapier: {
            tool: 'Nested Paths by Zapier',
            operation: 'Path Rules (< 18 vs >= 18 / Fallback)',
            configTip:
              'Use Number "Less than 18" on Path A and "Greater than or equal to 18" (or Fallback) on Path B so exact 18°C is handled cleanly.',
            limitationNote:
              'Nested Paths require a paid Zapier plan.',
          },
          make: {
            tool: 'Flow Control: Router + Filters',
            operation: 'Filter (< 18) & Fallback Route (>= 18)',
            configTip:
              'Add a Router after Jos Weather. Set Route 1 filter to Numeric Less than 18 and enable "The fallback route" on Route 2.',
          },
          n8n: {
            tool: 'IF Node',
            operation: 'Number: {{ $json.main.temp }} < 18',
            configTip:
              'Compare `{{ $json.main.temp }}` is less than `18`. True handles cold warning; False automatically handles >= 18°C.',
          },
          'platform-independent': {
            tool: 'Condition Check',
            operation: 'Evaluate jos_temp < 18°C',
            configTip:
              'Use strict less-than for the Yes branch and an exhaustive Else/Fallback for >= 18°C.',
          },
        },
      },
      {
        id: 'notify-grace-cold',
        stepNumber: '07a',
        label: 'Send Grace Cold-Weather Warning',
        type: 'notification',
        subtitle: 'Alert email · Recipient: Grace',
        description:
          'Sends Grace a cold-weather warning email with Jos’s temperature reading and warm-clothing advisory.',
        whyNeeded:
          'Alerts Grace promptly whenever Jos morning temperatures dip below 18°C.',
        connectionSummary:
          'Terminal step — completes the Jos cold-weather warning path.',
        branchId: 'branch-jos',
        branchName: 'Jos Branch',
        inputs: [
          'Recipient: Grace',
          'jos_temperature_c (< 18°C)',
          'Cold-weather warning subject & body',
        ],
        outputs: ['Email delivery confirmation for Grace'],
        platformSpecs: {
          zapier: {
            tool: 'Gmail',
            operation: 'Send Email (Cold Warning → Grace)',
            configTip:
              'Map Jos Weather temperature and summary fields into Grace’s cold-warning email.',
          },
          make: {
            tool: 'Gmail',
            operation: 'Send an Email (Cold Warning → Grace)',
            configTip:
              'Map `{{5.temperature}}` from the Jos Weather module into the email body addressed to Grace.',
          },
          n8n: {
            tool: 'Gmail (or Send Email SMTP)',
            operation: 'Send Message (Cold Warning → Grace)',
            configTip:
              'Connect to the Jos IF node’s True output and include `{{ $json.main.temp }}°C` in the message body.',
          },
          'platform-independent': {
            tool: 'Notification',
            operation: 'Send Cold-Weather Warning to Grace',
            configTip:
              'Dispatch an alert message with Jos’s temperature reading to Grace.',
          },
        },
      },
      {
        id: 'notify-grace-normal',
        stepNumber: '07b',
        label: 'Send Grace Normal Weather Update',
        type: 'notification',
        subtitle: 'Standard email · Recipient: Grace',
        description:
          'Sends Grace the routine morning weather update for Jos when temperatures are 18°C or warmer.',
        whyNeeded:
          'Gives Grace a consistent daily morning weather summary when temperatures are mild.',
        connectionSummary:
          'Terminal step — completes the Jos normal weather update path.',
        branchId: 'branch-jos',
        branchName: 'Jos Branch',
        inputs: [
          'Recipient: Grace',
          'jos_temperature_c (>= 18°C)',
          'Normal weather update template',
        ],
        outputs: ['Email delivery confirmation for Grace'],
        platformSpecs: {
          zapier: {
            tool: 'Gmail',
            operation: 'Send Email (Normal Update → Grace)',
            configTip:
              'Place inside the >= 18 / Fallback Nested Path and map Jos temperature and forecast summary.',
          },
          make: {
            tool: 'Gmail',
            operation: 'Send an Email (Normal Update → Grace)',
            configTip:
              'Attach to the Fallback route of the Jos Router and map `{{5.temperature}}` into Grace’s update.',
          },
          n8n: {
            tool: 'Gmail (or Send Email SMTP)',
            operation: 'Send Message (Normal Update → Grace)',
            configTip:
              'Connect to the Jos IF node’s False output so any reading >= 18°C sends the normal update.',
          },
          'platform-independent': {
            tool: 'Notification',
            operation: 'Send Normal Weather Update to Grace',
            configTip:
              'Dispatch the standard daily weather summary to Grace.',
          },
        },
      },
    ],
    edges: [
      {
        id: 'edge-trigger-to-abuja',
        source: 'trigger-daily-7am',
        target: 'action-abuja-weather',
        label: 'Abuja Branch',
        variant: 'branch',
        description: 'Starts the independent Abuja weather check at 7:00 AM.',
      },
      {
        id: 'edge-trigger-to-jos',
        source: 'trigger-daily-7am',
        target: 'action-jos-weather',
        label: 'Jos Branch',
        variant: 'branch',
        description: 'Starts the independent Jos weather check in parallel at 7:00 AM.',
      },
      {
        id: 'edge-abuja-action-to-condition',
        source: 'action-abuja-weather',
        target: 'condition-abuja-temp',
        variant: 'default',
        description: 'Passes Abuja temperature reading to threshold check.',
      },
      {
        id: 'edge-abuja-yes',
        source: 'condition-abuja-temp',
        target: 'notify-joshua-cold',
        label: 'Yes',
        variant: 'yes',
        description: 'Abuja temperature is strictly below 20°C.',
      },
      {
        id: 'edge-abuja-no',
        source: 'condition-abuja-temp',
        target: 'notify-joshua-normal',
        label: 'No',
        variant: 'no',
        description: 'Abuja temperature is 20°C or warmer (Fallback).',
      },
      {
        id: 'edge-jos-action-to-condition',
        source: 'action-jos-weather',
        target: 'condition-jos-temp',
        variant: 'default',
        description: 'Passes Jos temperature reading to threshold check.',
      },
      {
        id: 'edge-jos-yes',
        source: 'condition-jos-temp',
        target: 'notify-grace-cold',
        label: 'Yes',
        variant: 'yes',
        description: 'Jos temperature is strictly below 18°C.',
      },
      {
        id: 'edge-jos-no',
        source: 'condition-jos-temp',
        target: 'notify-grace-normal',
        label: 'No',
        variant: 'no',
        description: 'Jos temperature is 18°C or warmer (Fallback).',
      },
    ],
    assumptions: [
      {
        id: 'assumption-tz',
        category: 'Schedule',
        statement:
          '7:00 AM executes in West Africa Time (Africa/Lagos, UTC+1) to match both Abuja and Jos.',
      },
      {
        id: 'assumption-parallel',
        category: 'Logic',
        statement:
          'Abuja and Jos run as two independent parallel branches from the 7:00 AM trigger so a delay or error in one city never blocks the other.',
      },
      {
        id: 'assumption-weather',
        category: 'Data Source',
        statement:
          'Weather lookups return numeric temperature values in Celsius (°C) and "Otherwise" includes exact boundary values (>= 20°C and >= 18°C).',
      },
      {
        id: 'assumption-channel',
        category: 'Delivery',
        statement:
          'Gmail (or SMTP email) is assumed as the notification channel for Joshua and Grace unless swapped for SMS/WhatsApp.',
      },
    ],
    missingInfo: [
      'Exact email addresses (or phone/Slack IDs) for Joshua and Grace.',
      'Whether the 7:00 AM check should use live current temperature or the day’s forecasted minimum temperature.',
    ],
    platformGuides: buildAbujaJosPlatformGuides(),
  };
}
