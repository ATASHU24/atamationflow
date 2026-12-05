export default async (req) => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "GEMINI_API_KEY is not configured on Netlify." },
      { status: 500 }
    );
  }

  try {
    const { brief, platform } = await req.json();

    if (!brief || typeof brief !== "string" || brief.trim().length < 10) {
      return Response.json(
        { error: "Please provide a detailed automation brief." },
        { status: 400 }
      );
    }

    const systemPrompt = `You are ATAMATIONFLOW, an expert automation architect for Zapier, Make.com, and n8n.
Convert the user's plain-English automation brief into a valid JSON workflow object matching the exact ATAMATIONFLOW WorkflowDefinition schema.
Include exact native tool mappings for zapier, make, n8n, and platform-independent on every node, plus plain-English step breakdowns and platform-specific implementation guides.
Return ONLY valid JSON.`;

    const geminiResponse = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `${systemPrompt}\n\nTarget Platform: ${platform || "zapier"}\nProject Brief: ${brief}`,
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2,
          },
        }),
      }
    );

    if (!geminiResponse.ok) {
      const errText = await geminiResponse.text();
      return Response.json(
        { error: "Gemini API request failed.", details: errText },
        { status: geminiResponse.status }
      );
    }

    const data = await geminiResponse.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      return Response.json(
        { error: "Gemini returned an empty response." },
        { status: 502 }
      );
    }

    const workflow = JSON.parse(rawText);
    return Response.json({ mode: "live", workflow });
  } catch (err) {
    return Response.json(
      { error: "Failed to generate workflow.", details: err.message },
      { status: 500 }
    );
  }
};
