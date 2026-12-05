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

    const prompt = `You are ATAMATIONFLOW, an expert automation architect for Zapier, Make.com, and n8n.
Convert the user's automation brief into a single valid JSON object matching this EXACT TypeScript schema. Do NOT add markdown, commentary, or extra keys outside this structure.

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
      "name": "Branch Name",
      "summary": "What this branch handles",
      "accentColor": "blue",
      "entryNodeId": "node-2"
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
      "branchName": "Branch Name",
      "inputs": ["Input 1"],
      "outputs": ["Output 1"],
      "platformSpecs": {
        "zapier": { "tool": "Exact Zapier App", "operation": "Exact Trigger/Action", "configTip": "Practical setup tip" },
        "make": { "tool": "Exact Make.com Module", "operation": "Exact Operation", "configTip": "Practical setup tip" },
        "n8n": { "tool": "Exact n8n Node", "operation": "Exact Operation", "configTip": "Practical setup tip" },
        "platform-independent": { "tool": "Generic Component", "operation": "Generic Action", "configTip": "General setup tip" }
      }
    }
  ],
  "edges": [
    {
      "id": "edge-1-2",
      "source": "node-1",
      "target": "node-2",
      "label": "Optional label like Yes or No",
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
      "architectureNote": "Key Zapier structure note (e.g., Paths vs Filter)",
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
    "make": { "...same structure with platform set to make..." },
    "n8n": { "...same structure with platform set to n8n..." },
    "platform-independent": { "...same structure with platform set to platform-independent..." }
  }
}

STRICT RULES:
1. "triggerNodeId" MUST match the "id" of the first node in "nodes", and that node's "type" MUST be "trigger" or "schedule".
2. Allowed node "type" values ONLY: "trigger", "schedule", "action", "condition", "filter", "delay", "transform", "notification", "output".
3. Allowed edge "variant" values ONLY: "default", "branch", "yes", "no".
4. Allowed branch "accentColor" values ONLY: "blue", "purple", "emerald", "amber". If there are no parallel branches, return an empty array [] for "branches".
5. Allowed assumption "category" values ONLY: "Schedule", "Data Source", "Delivery", "Logic", "Missing Info".
6. Every edge "source" and "target" MUST match real node IDs in "nodes". No orphan nodes and no cycles/loops.
7. Every node MUST include all 4 keys inside "platformSpecs": "zapier", "make", "n8n", and "platform-independent".
8. "platformGuides" MUST include all 4 keys: "zapier", "make", "n8n", and "platform-independent", each with complete steps.
9. Use realistic, exact native tools for each platform (e.g., Zapier Paths/Filter, Make.com Router/Filters, n8n IF/Switch nodes).

USER BRIEF:
${brief}`;

    const geminiRes = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2,
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return Response.json(
        { error: `Gemini API error (${geminiRes.status}): ${errText}` },
        { status: geminiRes.status }
      );
    }

    const data = await geminiRes.json();
    let rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      return Response.json(
        { error: "Gemini returned an empty response." },
        { status: 502 }
      );
    }

    rawText = rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    const workflow = JSON.parse(rawText);

    workflow.id = `live-${Date.now()}`;
    workflow.sourceBrief = brief.trim();
    workflow.platform = platform;
    workflow.isDemoData = false;

    return Response.json({ workflow });
  } catch (err) {
    return Response.json(
      { error: `Failed to generate workflow: ${err.message}` },
      { status: 500 }
    );
  }
};
