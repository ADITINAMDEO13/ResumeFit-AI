const OLLAMA_API_URL = "https://ollama.com/api/generate";
const DEFAULT_MODEL = "gpt-oss:20b";
const MAX_PROMPT_CHARS = 80_000;

function parseBody(body) {
  if (!body) return {};
  if (typeof body === "string") return JSON.parse(body);
  if (Buffer.isBuffer(body)) return JSON.parse(body.toString("utf8"));
  return body;
}

function sendCors(res) {
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

module.exports = async function handler(req, res) {
  sendCors(res);

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.OLLAMA_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "OLLAMA_API_KEY is not set on the server." });
  }

  let body;
  try {
    body = parseBody(req.body);
  } catch {
    return res.status(400).json({ error: "Invalid JSON body." });
  }

  const model = typeof body.model === "string" && body.model.trim() ? body.model.trim() : DEFAULT_MODEL;
  const prompt = body.prompt;
  if (!prompt || typeof prompt !== "string") {
    return res.status(400).json({ error: "Missing prompt." });
  }

  if (prompt.length > MAX_PROMPT_CHARS) {
    return res.status(413).json({ error: "Prompt is too large. Shorten the resume or job description." });
  }

  try {
    const upstream = await fetch(OLLAMA_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        prompt,
        stream: false,
        format: "json",
        options: {
          temperature: 0.35,
        },
      }),
    });

    const text = await upstream.text();
    let payload;
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { error: text ? text.slice(0, 800) : "Invalid Ollama response." };
    }

    if (!upstream.ok) {
      return res.status(upstream.status).json(payload);
    }

    return res.status(200).json(payload);
  } catch (error) {
    return res.status(502).json({ error: error.message || "Ollama Cloud request failed." });
  }
};
