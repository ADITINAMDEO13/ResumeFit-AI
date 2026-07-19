const OLLAMA_API_URL = "https://ollama.com/api/generate";
const DEFAULT_MODEL = "gpt-oss:20b";
const MAX_PROMPT_CHARS = 80_000;
const MAX_BODY_CHARS = 1_200_000;

function parseBody(body) {
  if (!body) return {};
  if (typeof body === "string") return JSON.parse(body);
  if (Buffer.isBuffer(body)) return JSON.parse(body.toString("utf8"));
  return body;
}

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > MAX_BODY_CHARS) {
        reject(new Error("Request body too large."));
        req.destroy();
      }
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

async function getBody(req) {
  if (req.body !== undefined) return parseBody(req.body);
  return parseBody(await readRawBody(req));
}

function sendCors(res) {
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function sendJson(res, status, payload) {
  if (typeof res.status === "function" && typeof res.json === "function") {
    return res.status(status).json(payload);
  }

  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function sendEmpty(res, status) {
  if (typeof res.status === "function") {
    return res.status(status).end();
  }

  res.statusCode = status;
  res.end();
}

module.exports = async function handler(req, res) {
  sendCors(res);

  if (req.method === "OPTIONS") {
    return sendEmpty(res, 204);
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { error: "Method not allowed" });
  }

  const apiKey = process.env.OLLAMA_API_KEY;
  if (!apiKey) {
    return sendJson(res, 500, { error: "OLLAMA_API_KEY is not set on the server." });
  }

  let body;
  try {
    body = await getBody(req);
  } catch (error) {
    return sendJson(res, /too large/i.test(error.message) ? 413 : 400, {
      error: error.message || "Invalid JSON body.",
    });
  }

  const model = typeof body.model === "string" && body.model.trim() ? body.model.trim() : DEFAULT_MODEL;
  const prompt = body.prompt;
  if (!prompt || typeof prompt !== "string") {
    return sendJson(res, 400, { error: "Missing prompt." });
  }

  if (prompt.length > MAX_PROMPT_CHARS) {
    return sendJson(res, 413, { error: "Prompt is too large. Shorten the resume or job description." });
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
      return sendJson(res, upstream.status, payload);
    }

    return sendJson(res, 200, payload);
  } catch (error) {
    return sendJson(res, 502, { error: error.message || "Ollama Cloud request failed." });
  }
};
