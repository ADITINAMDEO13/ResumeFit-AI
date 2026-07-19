# ResumeFit AI

A local-first resume optimizer that compares a resume against a job description, gives an ATS-style match score, identifies keyword gaps, proposes truth-preserving resume edits, lets the user accept or reject each change, and exports only the reviewed resume as a PDF.

## What it does

- Paste resume text and a job description.
- Upload a text-based PDF or TXT file for the resume or job description.
- Get an ATS-style match score based on keywords, content strength, and formatting.
- See matched, missing, and needs-confirmation keywords.
- Receive truth-check labels for suggestions:
  - Safe rewrite
  - Needs confirmation
  - Do not add
- Review proposed resume changes before export:
  - Accept individual changes
  - Reject individual changes
  - Accept all
  - Reject all
- Generate an editable, ATS-friendly resume preview.
- Download only the resume as a PDF, without browser date/title/URL headers.
- Optionally use Ollama Cloud for richer AI rewrites through a backend proxy.

## Low-cost architecture

- Static HTML, CSS, and JavaScript frontend.
- Small `/api/ollama` backend proxy for Ollama Cloud.
- No database.
- Tiny build step copies browser assets into `dist/`.
- PDF/TXT parsing happens in the browser.
- Saves data only in the user's browser with `localStorage`.
- Can be hosted on Vercel with `OLLAMA_API_KEY` configured as an environment variable.

## Deploy to Vercel

This project is ready for Vercel as a static frontend plus one serverless API function.

### Option 1: Vercel dashboard

1. Push this folder to GitHub.
2. Import the repository in Vercel.
3. Framework Preset: `Other`.
4. Build Command: `npm run build`.
5. Output Directory: `dist`.
6. Add Environment Variable:

```text
OLLAMA_API_KEY=your_ollama_cloud_key
```

7. Deploy.

### Option 2: Vercel CLI

```bash
npm i -g vercel
vercel login
vercel
vercel env add OLLAMA_API_KEY
vercel --prod
```

After deploy, open your Vercel URL and keep the AI endpoint as:

```text
/api/ollama
```

Do not put the Ollama key in `client.js`, `index.html`, or any frontend file.

## Run locally

For local rule-based testing, open `index.html` directly or run a static server.

For Ollama Cloud testing, set your Ollama key and run the local proxy server:

```bash
export OLLAMA_API_KEY="your_ollama_cloud_key"
npm run dev
```

Then open:

```text
http://localhost:5173
```

## AI cost model

The app works without Ollama Cloud by falling back to local rule-based scoring and rewrite suggestions. When `/api/ollama` is available, the app sends the prompt to the backend proxy, which calls Ollama Cloud.

Ollama Cloud requires an Ollama API key. Keep it private as `OLLAMA_API_KEY`; do not put it directly in frontend code.

## Ollama Cloud setup

1. Create an Ollama account.
2. Create an API key at `https://ollama.com/settings/keys`.
3. In local development, run `export OLLAMA_API_KEY="your_key"` before `npm run dev`.
4. In Vercel, add `OLLAMA_API_KEY` in Project Settings > Environment Variables.
5. Use model `gpt-oss:20b` or another cloud model available in your Ollama account.

## PDF support

PDF upload extracts selectable text from text-based PDFs using PDF.js in the browser. Scanned image PDFs do not contain readable text, so OCR support would need to be added later.

## Product principle

The optimizer improves how real experience is presented. It should not invent companies, tools, metrics, degrees, certifications, or achievements.
