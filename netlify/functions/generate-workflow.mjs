const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

const HALLUCINATED_CHANNEL_CHECKS = [
  { name: "Slack", pattern: /\bslack\b/i },
  { name: "Microsoft Teams", pattern: /\b(microsoft teams|ms teams)\b/i },
  { name: "SMS / Twilio", pattern: /\b(sms|twilio|text message)\b/i },
  { name: "WhatsApp", pattern: /\bwhatsapp\b/i },
  { name: "Discord", pattern: /\bdiscord\b/i },
  { name: "Telegram", pattern: /\btelegram\b/i },
];

const REQUIRED_PLATFORMS = [
  "zapier",
  "make",
  "n8n",
  "platform-independent",
];

function getPlatformArchitectureRules(platform) {
  if (platform === "zapier") {
    return `ACTIVE PLATFORM: ZAPIER (FOLLOW STRICTLY)
- TOPOLOGY: Zapier Zaps are STRICTLY LINEAR from top to bottom until a "Paths by Zapier" step.
- NO ILLEGAL FAN-OUT: NEVER draw two outgoing edges from a Trigger, Formatter, Google Sheets, Delay, or regular Action node. ONLY a "condition" node using "Paths by Zapier" may have multiple outgoing edges.
- SHARED STEPS FIRST: Any step that runs for ALL items regardless of condition (cleaning/formatting data, logging every submission to Google Sheets, sending a universal sales notification) MUST sit ONCE in the linear chain BEFORE "Paths by Zapier"—never duplicated inside every path and never drawn as a floating side branch.
- NATIVE TOOLS ONLY: Use "Formatter by Zapier" (Text / Numbers / Date-Time) for cleaning, trimming, or splitting names/fields—NEVER use "Code by Zapier" unless the brief explicitly requests JavaScript/Python. Use "Delay by Zapier" for delays, "Gmail" or "Email by Zapier" for emails, and "Google Forms" / "Typeform" for forms (use "Webhooks by Zapier" ONLY if the brief specifically asks for a webhook).`;
  }

  if (platform === "make") {
    return `ACTIVE PLATFORM: MAKE.COM (FOLLOW STRICTLY)
- TOPOLOGY: Make.com scenarios flow linearly from module to module until a "Flow Control: Router" module.
- NO ILLEGAL FAN-OUT: NEVER draw multiple outgoing wires from a Trigger, Text Parser, Tools, Google Sheets, or Action node. ONLY a "condition" node using "Flow Control: Router" may split into multiple routes, with exact filter conditions labeled on each outgoing edge.
- SHARED STEPS FIRST: Any step that runs for ALL items (data formatting, saving every record to Google Sheets, universal team notification) MUST sit ONCE in the linear chain BEFORE the "Router"—never duplicated across routes.
- NATIVE TOOLS ONLY: Use "Text parser" or "Tools (Set variable)" for cleaning/formatting, "Tools (Sleep)" for short delays, "Google Forms" / "Typeform" for forms (use "Webhooks (Custom webhook)" ONLY if explicitly requested), and "Gmail" / "Email" for email notifications.`;
  }

  if (platform === "n8n") {
    return `ACTIVE PLATFORM: N8N (FOLLOW STRICTLY)
- TOPOLOGY: Build a clean linear chain for all universal steps, and split ONLY at an "IF" node (2 outcomes) or "Switch" node (3+ outcomes). Do NOT create unrequested parallel fan-out wires from non-condition nodes.
- SHARED STEPS FIRST: Any step that runs for ALL items (cleaning/formatting data, saving every record to Google Sheets, universal team notification) MUST sit ONCE in the linear chain BEFORE the "IF" or "Switch" node—never duplicated on both sides of the branch.
- NATIVE TOOLS ONLY: Use "Edit Fields (Set)" for cleaning/formatting fields—NEVER use a "Code" node unless the brief explicitly requests JavaScript/Python. Use "Wait" for delays, "n8n Form Trigger" or "Google Forms Trigger" for forms (use "Webhook" ONLY if explicitly requested), and "Gmail" / "Send Email" for email actions.`;
  }

  return `ACTIVE PLATFORM: PLATFORM-INDEPENDENT (FOLLOW STRICTLY)
- TOPOLOGY: Keep all universal steps in a single linear sequence BEFORE any conditional decision node. Only a "condition" node may split into multiple outgoing edges.
- SHARED STEPS FIRST: Never duplicate universal steps (data cleaning, universal database logging, universal alerts) inside separate branches.
- GENERIC NATIVE LABELS: Use clear, vendor-neutral component names (e.g., "Form Trigger", "Data Formatter", "Spreadsheet Database", "Conditional Router", "Delay Timer", "Email Service") without assuming unrequested third-party apps.`;
}

function buildGenerationPrompt(brief, platform) {
  const platformArchitectureRules = getPlatformArchitectureRules(platform);

  return `You are ATAMATIONFLOW, a strict, senior automation architect for Zapier, Make.com, and n8n.
Convert the user's automation brief into a single valid JSON object matching this EXACT TypeScript schema. Do NOT add markdown, commentary, or extra keys outside this structure.

UNIVERSAL ZERO-ASSUMPTION RULES (CRITICAL FOR ALL PLATFORMS):
1. ZERO INVENTED APPS OR CHANNELS: Use ONLY the channels and actions requested in the brief. If the brief says "email notification to our sales team", use Email/Gmail—NEVER invent Slack, Microsoft Teams, SMS, or WhatsApp.
2. ZERO UNREQUESTED BRANCHES: Do NOT invent extra branches, extra conditions, or floating side-paths that the brief did not ask for.
3. ZERO DROPPED REQUIREMENTS: Every action, formatter, storage step, delay, condition, and notification mentioned in the brief MUST appear in the workflow in the correct logical order.
4. HONEST MISSING INFO: If the brief does not specify an exact tool (for example, which form app or email provider), pick the most standard native default for the platform and list the choice under "assumptions" and "missingInfo" instead of silently assuming a complex developer tool like Webhooks or custom Code.

${platformArchitectureRules}

REQUIRED JSON SHAPE:
{
  "id": "live-workflow-1",
  "title": "Short descriptive workflow title",
  "objective": "One-sentence goal of the automation",
  "summary": "2-sentence plain-English overview",
  "branchExplanation": "Explain how branches or conditions route data (or explain the linear flow if there are no branches)",
  "sourceBrief": "Exact user brief text",
  "platform": "${platform}",
  "isDemoData": false,
  "triggerNodeId": "node-1",
  "branches": [
    {
      "id": "branch-1",
      "name": "Branch A: Condition Name",
      "summary": "What this branch handles",
      "accentColor": "blue",
      "entryNodeId": "node-5"
    }
  ],
  "nodes": [
    {
      "id": "node-1",
      "stepNumber": "01",
      "label": "Short Node Title",
      "type": "trigger",
      "subtitle": "Optional short note",
      "description": "Plain-English explanation of what this step does",
      "whyNeeded": "Why this step is necessary",
      "connectionSummary": "What step(s) this connects to next",
      "branchId": "branch-1",
      "branchName": "Branch A: Condition Name",
      "inputs": ["Input 1"],
      "outputs": ["Output 1"],
      "platformSpecs": {
        "zapier": { "tool": "Exact Native Zapier App", "operation": "Exact Trigger/Action", "configTip": "Practical setup tip" },
        "make": { "tool": "Exact Native Make.com Module", "operation": "Exact Operation", "configTip": "Practical setup tip" },
        "n8n": { "tool": "Exact Native n8n Node", "operation": "Exact Operation", "configTip": "Practical setup tip" },
        "platform-independent": { "tool": "Generic Component", "operation": "Generic Action", "configTip": "General setup tip" }
      }
    }
  ],
  "edges": [
    {
      "id": "edge-1-2",
      "source": "node-1",
      "target": "node-2",
      "label": "Optional concise edge label",
      "variant": "default",
      "description": "What flows along this connection"
    }
  ],
  "assumptions": [
    {
      "id": "assumption-1",
      "category": "Logic",
      "statement": "Clear planning assumption"
    }
  ],
  "missingInfo": ["Specific detail the user should confirm before building"],
  "platformGuides": {
    "zapier": {
      "platform": "zapier",
      "overview": "How to build this in Zapier",
      "architectureNote": "Key Zapier structure note (shared linear steps before Paths by Zapier)",
      "verificationNotices": ["Any app/event name to verify in Zapier"],
      "limitationsAndAlternatives": [
        { "title": "Plan or feature note", "detail": "Details", "alternative": "Workaround" }
      ],
      "steps": [
        {
          "stepNumber": "01",
          "title": "Step title",
          "appOrService": "Zapier App",
          "triggerOrActionName": "Exact Event",
          "configurationFields": [{ "field": "Field name", "valueExample": "Example value or mapped field" }],
          "nextConnection": "How it connects to the next step",
          "tip": "Helpful tip"
        }
      ]
    },
    "make": { "...same complete structure with platform set to make..." },
    "n8n": { "...same complete structure with platform set to n8n..." },
    "platform-independent": { "...same complete structure with platform set to platform-independent..." }
  }
}

STRICT SCHEMA & COMPLETENESS RULES:
1. "triggerNodeId" MUST match the "id" of the first node in "nodes", and that node's "type" MUST be "trigger" or "schedule".
2. Allowed node "type" values ONLY: "trigger", "schedule", "action", "condition", "filter", "delay", "transform", "notification", "output".
3. Allowed edge "variant" values ONLY: "default", "branch", "yes", "no".
4. Allowed branch "accentColor" values ONLY: "blue", "purple", "emerald", "amber". If there are no branches, return [] for "branches".
5. Allowed assumption "category" values ONLY: "Schedule", "Data Source", "Delivery", "Logic", "Missing Info".
6. Every edge "source" and "target" MUST match real node IDs in "nodes". No orphan nodes and no cycles/loops.
7. Only nodes with "type": "condition" may have more than 1 outgoing edge. Every other node MUST have at most 1 outgoing edge.
8. Every node MUST include all 4 keys inside "platformSpecs": "zapier", "make", "n8n", and "platform-independent", each using native no-code tools for that platform.
9. "platformGuides" MUST include all 4 keys ("zapier", "make", "n8n", "platform-independent"), AND the "${platform}" guide MUST contain a complete step object for EVERY SINGLE node in "nodes" (never stop after Step 01).

USER BRIEF:
${brief}`;
}

function validateGeneratedWorkflow(workflow, brief, platform) {
  const violations = [];
  const nodes = Array.isArray(workflow?.nodes) ? workflow.nodes : [];
  const edges = Array.isArray(workflow?.edges) ? workflow.edges : [];

  if (nodes.length === 0) {
    return ["The workflow has no nodes."];
  }

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  // 1. Trigger validation
  const triggerNode = nodeMap.get(workflow.triggerNodeId) || nodes[0];
  if (
    !triggerNode ||
    !["trigger", "schedule"].includes(triggerNode.type)
  ) {
    violations.push(
      `The first node ("${triggerNode?.label || "unknown"}") must have type "trigger" or "schedule" and match "triggerNodeId".`
    );
  }

  // 2. Topology & illegal parallel fan-out validation
  const outgoingCount = new Map();
  for (const edge of edges) {
    if (!nodeMap.has(edge.source) || !nodeMap.has(edge.target)) {
      violations.push(
        `Edge "${edge.id}" references a missing node ID (source: "${edge.source}", target: "${edge.target}").`
      );
      continue;
    }
    if (edge.source === edge.target) {
      violations.push(`Edge "${edge.id}" creates an illegal self-loop on "${edge.source}".`);
      continue;
    }
    outgoingCount.set(edge.source, (outgoingCount.get(edge.source) || 0) + 1);
  }

  for (const [nodeId, count] of outgoingCount.entries()) {
    const node = nodeMap.get(nodeId);
    if (node && count > 1 && node.type !== "condition") {
      violations.push(
        `Illegal branch: Node "${node.stepNumber} - ${node.label}" (id: "${node.id}", type: "${node.type}") has ${count} outgoing edges. In ${platform}, ONLY a "condition" node (Paths / Router / IF / Switch) may have more than 1 outgoing edge. Move universal steps linearly before the condition node.`
      );
    }
  }

  // 3. Invented channels / unrequested developer tools
  const briefAsksForCode = /\b(code|javascript|python|script|regex)\b/i.test(brief);
  const briefAsksForWebhook = /\b(webhook|http|api endpoint|json payload)\b/i.test(brief);
  const briefMentionsForm = /\b(form|submission|inquiry form|contact form)\b/i.test(brief);

  for (const node of nodes) {
    const activeSpec = node.platformSpecs?.[platform];
    const activeTool = `${activeSpec?.tool || ""} ${activeSpec?.operation || ""}`.trim();
    const nodeText = `${node.label || ""} ${node.description || ""} ${activeTool}`;

    for (const check of HALLUCINATED_CHANNEL_CHECKS) {
      if (check.pattern.test(nodeText) && !check.pattern.test(brief)) {
        violations.push(
          `Invented tool "${check.name}" found in node "${node.stepNumber} - ${node.label}". The user brief never requested ${check.name}—replace it with the exact channel requested in the brief.`
        );
      }
    }

    if (!briefAsksForCode && /\b(code by zapier|run javascript|run python)\b/i.test(activeTool)) {
      violations.push(
        `Node "${node.stepNumber} - ${node.label}" uses "${activeTool}", but the brief did not ask for custom code. Use "Formatter by Zapier" instead.`
      );
    }

    if (
      platform === "n8n" &&
      !briefAsksForCode &&
      /^code$/i.test((activeSpec?.tool || "").trim())
    ) {
      violations.push(
        `Node "${node.stepNumber} - ${node.label}" uses an n8n "Code" node, but the brief did not ask for custom code. Use "Edit Fields (Set)" instead.`
      );
    }

    if (
      node.type === "trigger" &&
      briefMentionsForm &&
      !briefAsksForWebhook &&
      /\bwebhook/i.test(activeTool)
    ) {
      violations.push(
        `Trigger node "${node.stepNumber} - ${node.label}" uses "${activeTool}", but the brief asked for a customer form without requesting a webhook. Use a native form trigger (e.g., Google Forms, Typeform, or n8n Form Trigger) instead.`
      );
    }

    // Check all 4 platformSpecs keys exist
    for (const p of REQUIRED_PLATFORMS) {
      if (!node.platformSpecs?.[p]?.tool) {
        violations.push(
          `Node "${node.stepNumber} - ${node.label}" is missing "platformSpecs.${p}".`
        );
      }
    }
  }

  // 4. Build guide completeness validation
  for (const p of REQUIRED_PLATFORMS) {
    if (!workflow.platformGuides?.[p]) {
      violations.push(`Missing "platformGuides.${p}" section.`);
    }
  }

  const activeGuideSteps = workflow.platformGuides?.[platform]?.steps;
  if (!Array.isArray(activeGuideSteps) || activeGuideSteps.length < nodes.length) {
    violations.push(
      `Incomplete build guide: "platformGuides.${platform}.steps" has ${
        Array.isArray(activeGuideSteps) ? activeGuideSteps.length : 0
      } step(s), but the diagram has ${nodes.length} nodes. Provide a complete step entry for EVERY node from 01 to ${String(
        nodes.length
      ).padStart(2, "0")}.`
    );
  }

  return violations;
}

function buildRepairPrompt(brief, platform, draftWorkflow, violations) {
  return `You are ATAMATIONFLOW's strict workflow validator and repair engine.
The draft workflow JSON below violated ${violations.length} platform/accuracy rule(s) for "${platform}".

VIOLATIONS TO FIX (MUST RESOLVE EVERY SINGLE ONE):
${violations.map((v, i) => `${i + 1}. ${v}`).join("\n")}

ORIGINAL USER BRIEF:
${brief}

DRAFT WORKFLOW JSON TO REPAIR:
${JSON.stringify(draftWorkflow)}

INSTRUCTIONS:
- Return ONLY the single corrected JSON object matching the exact same schema.
- Do NOT wrap in markdown or add commentary.
- Fix EVERY listed violation while preserving all requirements from the user brief.
- Ensure only "condition" nodes have more than 1 outgoing edge, zero unrequested apps are invented, and "platformGuides.${platform}.steps" has a complete step for every single node in "nodes".`;
}

async function callGemini(apiKey, promptText) {
  const geminiRes = await fetch(GEMINI_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: promptText }] }],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.1,
        maxOutputTokens: 8192,
      },
    }),
  });

  if (!geminiRes.ok) {
    const errText = await geminiRes.text();
    const err = new Error(`Gemini API error (${geminiRes.status}): ${errText}`);
    err.status = geminiRes.status;
    throw err;
  }

  const data = await geminiRes.json();
  let rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!rawText) {
    const err = new Error("Gemini returned an empty response.");
    err.status = 502;
    throw err;
  }

  rawText = rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  return JSON.parse(rawText);
}

export default async (req) => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "GEMINI_API_KEY is not set in Netlify Environment Variables." },
      { status: 500 }
    );
  }

  try {
    const { brief, platform = "zapier" } = await req.json();

    if (!brief || typeof brief !== "string" || brief.trim().length < 15) {
      return Response.json(
        { error: "Please provide a more detailed automation brief." },
        { status: 400 }
      );
    }

    const cleanBrief = brief.trim();
    const initialPrompt = buildGenerationPrompt(cleanBrief, platform);
    let workflow = await callGemini(apiKey, initialPrompt);

    // Deterministic JavaScript Rule-Checker + 1x Auto-Repair Loop
    const violations = validateGeneratedWorkflow(workflow, cleanBrief, platform);
    if (violations.length > 0) {
      try {
        const repairPrompt = buildRepairPrompt(
          cleanBrief,
          platform,
          workflow,
          violations
        );
        const repairedWorkflow = await callGemini(apiKey, repairPrompt);
        if (repairedWorkflow && Array.isArray(repairedWorkflow.nodes)) {
          workflow = repairedWorkflow;
        }
      } catch (repairErr) {
        // If auto-repair fails or times out, fall back safely to the initial draft
        console.warn("Workflow auto-repair skipped:", repairErr.message);
      }
    }

    workflow.id = `live-${Date.now()}`;
    workflow.sourceBrief = cleanBrief;
    workflow.platform = platform;
    workflow.isDemoData = false;

    return Response.json({ workflow });
  } catch (err) {
    return Response.json(
      { error: `Failed to generate workflow: ${err.message}` },
      { status: err.status || 500 }
    );
  }
};
    
