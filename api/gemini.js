/* global process */
// Server-side Gemini proxy: keeps GEMINI_API_KEY out of the browser bundle.
const MODEL = "gemini-3.5-flash";
const MAX_PROMPT_CHARS = 2000;

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "Server missing GEMINI_API_KEY" });

  const prompt = req.body?.prompt;
  if (typeof prompt !== "string" || !prompt || prompt.length > MAX_PROMPT_CHARS) {
    return res.status(400).json({ error: "Invalid prompt" });
  }

  const upstream = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    }
  );

  const data = await upstream.json().catch(() => ({}));
  if (!upstream.ok) {
    const msg =
      upstream.status === 429
        ? "Search limit reached, try again in a minute"
        : data.error?.message || "Gemini request failed";
    return res.status(upstream.status).json({ error: msg });
  }
  return res.status(200).json(data);
}
