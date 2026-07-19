const STORAGE_KEY = "resumefit-ai-v1";
const PDFJS_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.mjs";
const PDFJS_WORKER_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.mjs";

const fields = {
  targetRole: document.querySelector("#targetRole"),
  experienceLevel: document.querySelector("#experienceLevel"),
  tone: document.querySelector("#tone"),
  pageTarget: document.querySelector("#pageTarget"),
  resumeText: document.querySelector("#resumeText"),
  jobText: document.querySelector("#jobText"),
  userNotes: document.querySelector("#userNotes"),
  ollamaEndpoint: document.querySelector("#ollamaEndpoint"),
  ollamaModel: document.querySelector("#ollamaModel"),
};

const ui = {
  analyzeBtn: document.querySelector("#analyzeBtn"),
  optimizeBtn: document.querySelector("#optimizeBtn"),
  saveBtn: document.querySelector("#saveBtn"),
  clearBtn: document.querySelector("#clearBtn"),
  loadSampleBtn: document.querySelector("#loadSampleBtn"),
  printBtn: document.querySelector("#printBtn"),
  copyResumeBtn: document.querySelector("#copyResumeBtn"),
  resumeFile: document.querySelector("#resumeFile"),
  jobFile: document.querySelector("#jobFile"),
  resumeFileStatus: document.querySelector("#resumeFileStatus"),
  jobFileStatus: document.querySelector("#jobFileStatus"),
  toast: document.querySelector("#toast"),
  atsScore: document.querySelector("#atsScore"),
  scoreRing: document.querySelector("#scoreRing"),
  keywordScore: document.querySelector("#keywordScore"),
  contentScore: document.querySelector("#contentScore"),
  formatScore: document.querySelector("#formatScore"),
  scoreSummary: document.querySelector("#scoreSummary"),
  jdBreakdown: document.querySelector("#jdBreakdown"),
  honestFit: document.querySelector("#honestFit"),
  matchedKeywords: document.querySelector("#matchedKeywords"),
  missingKeywords: document.querySelector("#missingKeywords"),
  confirmKeywords: document.querySelector("#confirmKeywords"),
  requirementSignals: document.querySelector("#requirementSignals"),
  changeReview: document.querySelector("#changeReview"),
  suggestionList: document.querySelector("#suggestionList"),
  resumePreview: document.querySelector("#resumePreview"),
};

const SKILL_TERMS = [
  "accessibility",
  "account management",
  "adobe analytics",
  "agile",
  "airflow",
  "analytics",
  "android",
  "api",
  "api integration",
  "aws",
  "azure",
  "backend",
  "bootstrap",
  "brand strategy",
  "business analysis",
  "c",
  "c++",
  "campaign management",
  "canva",
  "ci/cd",
  "cloud",
  "communication",
  "content strategy",
  "copywriting",
  "crm",
  "css",
  "customer support",
  "dashboard",
  "data analysis",
  "data visualization",
  "database",
  "debugging",
  "digital marketing",
  "django",
  "docker",
  "excel",
  "express",
  "figma",
  "firebase",
  "flask",
  "frontend",
  "git",
  "github",
  "google analytics",
  "google cloud",
  "html",
  "ios",
  "java",
  "javascript",
  "jest",
  "jira",
  "kubernetes",
  "argo cd",
  "cypress",
  "drone ci",
  "feature flags",
  "graphql",
  "react testing library",
  "state management",
  "vite",
  "webpack",
  "lead generation",
  "leadership",
  "linux",
  "machine learning",
  "market research",
  "mongodb",
  "mysql",
  "next.js",
  "node.js",
  "notion",
  "operations",
  "performance optimization",
  "postgresql",
  "power bi",
  "problem solving",
  "product management",
  "project management",
  "python",
  "react",
  "redux",
  "rest api",
  "sales",
  "seo",
  "sql",
  "stakeholder management",
  "supabase",
  "tailwind",
  "testing",
  "typescript",
  "ui/ux",
  "user research",
  "vercel",
  "vue",
  "wordpress",
];

const ACTION_VERBS = [
  "achieved",
  "analyzed",
  "automated",
  "built",
  "collaborated",
  "contributed",
  "created",
  "delivered",
  "designed",
  "developed",
  "implemented",
  "improved",
  "integrated",
  "led",
  "managed",
  "optimized",
  "planned",
  "reduced",
  "researched",
  "resolved",
  "shipped",
  "streamlined",
  "tested",
];

const STOPWORDS = new Set([
  "a",
  "about",
  "all",
  "also",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "can",
  "for",
  "from",
  "has",
  "have",
  "in",
  "into",
  "is",
  "it",
  "of",
  "on",
  "or",
  "our",
  "that",
  "the",
  "their",
  "this",
  "to",
  "using",
  "we",
  "will",
  "with",
  "you",
  "your",
]);

const SAMPLE = {
  targetRole: "Frontend Developer Intern",
  experienceLevel: "student",
  tone: "concise",
  pageTarget: "one",
  resumeText: `Aditi Namdev
aditi@email.com | +91 98765 43210 | linkedin.com/in/aditi | github.com/aditi

SUMMARY
Computer science student interested in frontend development and AI tools.

SKILLS
HTML, CSS, JavaScript, React, Git, GitHub, Figma, Firebase

PROJECTS
- Made a task manager app using React and Firebase with login and task status features.
- Created a portfolio website with project cards and responsive pages.
- Worked on a weather app that used API data and showed current conditions.

EDUCATION
B.Tech Computer Science, 2026
`,
  jobText: `Frontend Developer Intern

We are looking for a frontend developer intern who can build responsive user interfaces using React, JavaScript, HTML, and CSS. The candidate should understand API integration, component-based development, debugging, Git workflows, and basic UI/UX collaboration with designers.

Responsibilities:
- Build reusable React components for web applications.
- Integrate REST APIs and handle loading, error, and empty states.
- Collaborate with designers and backend developers.
- Improve performance, accessibility, and responsiveness.
- Use Git and GitHub for version control.

Good to have: TypeScript, testing, Tailwind, and Firebase.
`,
  userNotes:
    "I have actually used REST APIs in the weather app. I have beginner-level Tailwind knowledge, but I do not want to claim TypeScript because I have not used it yet.",
};

let latestAnalysis = null;
let changeReviewState = null;
let pdfjsModule = null;

function normalizeText(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/node\.js/g, "node js")
    .replace(/next\.js/g, "next js")
    .replace(/ui\/ux/g, "ui ux")
    .replace(/ci\/cd/g, "ci cd")
    .replace(/restful/g, "rest")
    .replace(/[^a-z0-9+#./\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function unique(items) {
  return [...new Set(items.filter(Boolean))];
}

function cleanExtractedText(text) {
  return String(text || "")
    .replace(/\r/g, "\n")
    .replace(/\s+(SUMMARY|PROFESSIONAL SUMMARY|PROFILE|OBJECTIVE|SKILLS|TECHNICAL SKILLS|EXPERIENCE|WORK EXPERIENCE|PROJECTS|EDUCATION|CERTIFICATIONS|ACHIEVEMENTS)\s+/g, "\n$1\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{4,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function setFileStatus(element, message, type = "") {
  element.textContent = message;
  element.classList.remove("success", "error");
  if (type) element.classList.add(type);
}

async function loadPdfJs() {
  if (pdfjsModule) return pdfjsModule;
  pdfjsModule = await import(PDFJS_URL);
  pdfjsModule.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
  return pdfjsModule;
}

async function extractTextFromPdf(file) {
  const pdfjs = await loadPdfJs();
  const buffer = await file.arrayBuffer();
  const documentTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await documentTask.promise;
  const pages = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const lineMap = new Map();

    content.items.forEach((item) => {
      if (!("str" in item) || !item.str.trim()) return;
      const y = Math.round(item.transform?.[5] || 0);
      const x = item.transform?.[4] || 0;
      const key = String(y);
      const line = lineMap.get(key) || [];
      line.push({ x, text: item.str.trim() });
      lineMap.set(key, line);
    });

    const pageText = [...lineMap.entries()]
      .sort((a, b) => Number(b[0]) - Number(a[0]))
      .map(([, items]) =>
        items
          .sort((a, b) => a.x - b.x)
          .map((item) => item.text)
          .join(" ")
          .replace(/\s+/g, " ")
          .trim()
      )
      .filter(Boolean)
      .join("\n");
    if (pageText) pages.push(pageText);
  }

  return cleanExtractedText(pages.join("\n\n"));
}

async function extractTextFromFile(file) {
  const name = file.name.toLowerCase();
  const type = file.type;

  if (file.size > 12 * 1024 * 1024) {
    throw new Error("File is too large. Try a file under 12 MB.");
  }

  if (type === "application/pdf" || name.endsWith(".pdf")) {
    return extractTextFromPdf(file);
  }

  if (type.startsWith("text/") || name.endsWith(".txt")) {
    return cleanExtractedText(await file.text());
  }

  throw new Error("Unsupported file type. Use PDF or TXT for now.");
}

function hasTerm(text, term) {
  const normalizedText = ` ${normalizeText(text)} `;
  const normalizedTerm = normalizeText(term)
    .replace(/\./g, " ")
    .replace(/\//g, " ")
    .trim();
  if (!normalizedTerm) return false;
  const escaped = normalizedTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`(^|[^a-z0-9+#])${escaped}([^a-z0-9+#]|$)`, "i");
  return pattern.test(normalizedText);
}

function sentencesContainingTerm(text, term) {
  return String(text || "")
    .split(/(?<=[.!?\n])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => hasTerm(sentence, term));
}

function hasNegativeContext(text, term) {
  const negativePatterns = [
    /\bdo not\b/i,
    /\bdon't\b/i,
    /\bdont\b/i,
    /\bnot\b/i,
    /\bnever\b/i,
    /\bhaven't\b/i,
    /\bhavent\b/i,
    /\bwithout\b/i,
    /\bno experience\b/i,
    /\bnot used\b/i,
    /\bnot claim\b/i,
    /\bdon't claim\b/i,
    /\bdo not want to claim\b/i,
  ];

  return sentencesContainingTerm(text, term).some((sentence) => negativePatterns.some((pattern) => pattern.test(sentence)));
}

function hasPositiveEvidence(text, term) {
  return hasTerm(text, term) && !hasNegativeContext(text, term);
}

function extractSkillTerms(text) {
  return SKILL_TERMS.filter((term) => hasTerm(text, term));
}

function tokenize(text) {
  return normalizeText(text)
    .split(" ")
    .map((token) => token.trim())
    .filter((token) => token.length > 2 && !STOPWORDS.has(token));
}

function extractTopKeywords(jobText, existingTerms) {
  const tokens = tokenize(jobText);
  const counts = new Map();

  tokens.forEach((token) => {
    if (/^\d+$/.test(token)) return;
    counts.set(token, (counts.get(token) || 0) + 1);
  });

  for (let i = 0; i < tokens.length - 1; i += 1) {
    const phrase = `${tokens[i]} ${tokens[i + 1]}`;
    if (phrase.length < 7) continue;
    counts.set(phrase, (counts.get(phrase) || 0) + 1.6);
  }

  const normalizedExisting = new Set(existingTerms.map(normalizeText));

  return [...counts.entries()]
    .filter(([term]) => !normalizedExisting.has(normalizeText(term)))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([term]) => term);
}

function splitMeaningfulLines(text) {
  return String(text || "")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function isResumeSectionHeading(line) {
  return /^(summary|professional summary|profile|objective|skills|technical skills|experience|work experience|employment|projects|education|certifications|certificate|contact|achievements|awards|publications)$/i.test(
    line.trim()
  );
}

function stripContactDetails(line) {
  return String(line || "")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, " ")
    .replace(/(?:https?:\/\/)?(?:www\.)?(?:linkedin|github)\.com\/[^\s|,]+/gi, " ")
    .replace(/(?:https?:\/\/|www\.)[^\s|,]+/gi, " ")
    .replace(/(?:phone|mobile|email|linkedin|github|portfolio|location)\s*[:.-]/gi, " ")
    .replace(/\+?\d[\d\s().-]{7,}\d/g, " ")
    .replace(/\b(resume|curriculum vitae|cv)\b/gi, " ")
    .replace(/[|•·,:;_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function leadingNameCandidate(line) {
  const cleaned = stripContactDetails(line)
    .replace(/^name\s*[:.-]\s*/i, "")
    .replace(/[^a-zA-Z.' -]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length < 2) return "";

  const stopWords = new Set([
    "senior",
    "junior",
    "frontend",
    "front",
    "backend",
    "back",
    "full",
    "stack",
    "developer",
    "engineer",
    "manager",
    "analyst",
    "designer",
    "architect",
    "consultant",
    "specialist",
    "student",
    "intern",
    "react",
    "node",
    "java",
    "javascript",
    "typescript",
    "python",
    "summary",
    "skills",
    "experience",
    "projects",
  ]);

  const nameWords = [];
  for (const word of words) {
    if (stopWords.has(word.toLowerCase())) break;
    if (!/^[A-Za-z][A-Za-z.'-]*$/.test(word)) break;
    nameWords.push(word);
    if (nameWords.length === 4) break;
  }

  if (nameWords.length < 2) return "";
  const candidate = nameWords.join(" ");
  if (candidate.length < 4 || candidate.length > 48) return "";
  return nameWords.map((word) => (word.length === 1 ? word.toUpperCase() : word[0].toUpperCase() + word.slice(1).toLowerCase())).join(" ");
}

function nameCandidateFromLine(line) {
  if (!line || isResumeSectionHeading(line)) return "";
  const leadingName = leadingNameCandidate(line);
  if (leadingName) return leadingName;

  if (/linkedin|github|portfolio|http|www\.|@/i.test(line)) {
    const markerIndex = Math.min(
      ...[
        line.search(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i),
        line.search(/(?:https?:\/\/|www\.|linkedin|github)/i),
        line.search(/\+?\d[\d\s().-]{7,}\d/),
      ].filter((index) => index >= 0)
    );
    if (Number.isFinite(markerIndex) && markerIndex > 2) {
      line = line.slice(0, markerIndex);
    }
  }

  const cleaned = stripContactDetails(line)
    .replace(/^name\s*[:.-]\s*/i, "")
    .replace(/[^a-zA-Z.' -]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length < 2 || words.length > 5) return "";
  if (cleaned.length < 4 || cleaned.length > 56) return "";
  if (/\b(developer|engineer|manager|analyst|student|intern|designer|specialist|consultant|professional)\b/i.test(cleaned)) return "";
  return words.map((word) => (word.length === 1 ? word.toUpperCase() : word[0].toUpperCase() + word.slice(1).toLowerCase())).join(" ");
}

function extractName(lines) {
  const firstHeadingIndex = lines.findIndex(isResumeSectionHeading);
  const headerLines = lines.slice(0, firstHeadingIndex > 0 ? firstHeadingIndex : 8);
  const candidates = headerLines.map(nameCandidateFromLine).filter(Boolean);
  if (candidates.length) return candidates[0];

  return lines.slice(0, 12).map(nameCandidateFromLine).find(Boolean) || "Your Name";
}

function extractPhone(text) {
  const matches = String(text || "").match(/\+?\d[\d\s().-]{8,}\d/g) || [];
  const match = matches.find((value) => {
    const digits = value.replace(/\D/g, "");
    return digits.length >= 10 && digits.length <= 15;
  });
  return match ? match.replace(/\s+/g, " ").trim() : "";
}

function normalizeResumeForParsing(text) {
  return cleanExtractedText(text)
    .replace(/\s+(SUMMARY|PROFESSIONAL SUMMARY|PROFILE|OBJECTIVE|EXPERIENCE|WORK EXPERIENCE|PROJECTS|SKILLS|TECHNICAL SKILLS|EDUCATION|CERTIFICATIONS|ACHIEVEMENTS)\s+/g, "\n$1\n")
    .replace(/\s+(Josys|Talview|Crediwatch)\s+\|/g, "\n$1 |")
    .replace(/\s+(Tech Stack:)/g, "\n$1")
    .replace(/\s+([•-])\s+/g, "\n$1 ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractHeadline(lines, contact) {
  const firstHeadingIndex = lines.findIndex(isResumeSectionHeading);
  const headerText = lines.slice(0, firstHeadingIndex > 0 ? firstHeadingIndex : 4).join(" ");
  if (!headerText) return "";

  let withoutName = headerText;
  if (contact.name && contact.name !== "Your Name") {
    withoutName = withoutName.replace(new RegExp(`^\\s*${contact.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*`, "i"), "");
  }

  const contactIndex = [
    withoutName.search(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i),
    withoutName.search(/\+?\d[\d\s().-]{8,}\d/),
    withoutName.search(/(?:https?:\/\/|www\.|linkedin|github)/i),
  ]
    .filter((index) => index >= 0)
    .sort((a, b) => a - b)[0];

  const candidate = (contactIndex >= 0 ? withoutName.slice(0, contactIndex) : withoutName)
    .replace(/[|•·]+/g, " | ")
    .replace(/\s+/g, " ")
    .replace(/^\|\s*|\s*\|$/g, "")
    .trim();

  if (candidate.length < 8 || candidate.length > 140) return "";
  if (!/\b(engineer|developer|manager|analyst|designer|architect|consultant|specialist|student|intern|react|frontend|backend|full stack|data|product)\b/i.test(candidate)) {
    return "";
  }
  return candidate;
}

function extractLocation(lines) {
  const firstHeadingIndex = lines.findIndex(isResumeSectionHeading);
  const headerText = lines.slice(0, firstHeadingIndex > 0 ? firstHeadingIndex : 4).join(" ");
  const parts = headerText
    .split("|")
    .map((part) => stripContactDetails(part).trim())
    .filter(Boolean);
  return (
    parts.find((part) => /\b(india|bangalore|bengaluru|mumbai|pune|delhi|hyderabad|chennai|remote)\b/i.test(part) && part.length <= 45) || ""
  );
}

function parseResumeSections(text) {
  const normalized = normalizeResumeForParsing(text);
  const lines = splitMeaningfulLines(normalized);
  const contact = extractContact(normalized);
  contact.headline = extractHeadline(lines, contact);
  contact.location = extractLocation(lines);

  const firstHeadingIndex = lines.findIndex(isResumeSectionHeading);
  const contentLines = firstHeadingIndex >= 0 ? lines.slice(firstHeadingIndex) : lines;
  const sections = [];
  let current = null;

  contentLines.forEach((line) => {
    if (isResumeSectionHeading(line)) {
      current = { title: line.trim().toUpperCase(), blocks: [] };
      sections.push(current);
      return;
    }

    if (!current) {
      current = { title: "DETAILS", blocks: [] };
      sections.push(current);
    }

    const cleaned = line.trim();
    if (!cleaned) return;
    if (/^[•*-]\s+/.test(cleaned)) {
      current.blocks.push({ type: "bullet", text: cleaned.replace(/^[•*-]\s+/, "").trim() });
    } else if (/^Tech Stack:/i.test(cleaned)) {
      current.blocks.push({ type: "tech", text: cleaned });
    } else if (/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b|\b(?:19|20)\d{2}\b/.test(cleaned) && cleaned.includes("|")) {
      current.blocks.push({ type: "entry", text: cleaned });
    } else {
      current.blocks.push({ type: "paragraph", text: cleaned });
    }
  });

  return { contact, sections };
}

function extractUserNoteKeywords(notes) {
  return unique(
    String(notes || "")
      .split(/[\n,;|]+/)
      .map((item) => item.replace(/^[-*•]\s*/, "").trim())
      .filter((item) => item.length >= 2 && item.length <= 42)
      .filter((item) => item.split(/\s+/).length <= 4)
      .filter((item) => !/\b(do not|don't|dont|not|never|haven't|havent|without)\b/i.test(item))
  );
}

function keywordExistsInSections(sections, keyword) {
  return sections.some((section) => section.blocks.some((block) => hasTerm(block.text, keyword)));
}

function applyConfirmedKeywordsToSections(sections, analysis) {
  const confirmedKeywords = unique([
    ...analysis.confirmedKeywords,
    ...extractUserNoteKeywords(analysis.userNotes).filter((keyword) => !hasNegativeContext(analysis.userNotes, keyword)),
  ]).filter((keyword) => !hasTerm(analysis.resumeText, keyword));

  const additions = confirmedKeywords.slice(0, 10);
  if (!additions.length) return { sections, additions: [] };

  const nextSections = sections.map((section) => ({
    ...section,
    blocks: section.blocks.map((block) => ({ ...block })),
  }));

  let skillsSection = nextSections.find((section) => /skills/i.test(section.title));
  if (!skillsSection) {
    const insertIndex = Math.max(1, nextSections.findIndex((section) => /experience|projects/i.test(section.title)));
    skillsSection = { title: "SKILLS", blocks: [] };
    if (insertIndex > 0) nextSections.splice(insertIndex, 0, skillsSection);
    else nextSections.push(skillsSection);
  }

  const newKeywords = additions.filter((keyword) => !keywordExistsInSections(nextSections, keyword));
  if (!newKeywords.length) return { sections: nextSections, additions: [] };

  const formatted = newKeywords.map(titleCase).join(", ");
  const stateApiBlock = skillsSection.blocks.find((block) => /state|api|backend|database|tool|core/i.test(block.text));
  if (stateApiBlock) {
    stateApiBlock.text = `${stateApiBlock.text.replace(/[.;]\s*$/, "")}, ${formatted}`;
  } else {
    skillsSection.blocks.push({ type: "paragraph", text: `Additional: ${formatted}` });
  }

  return { sections: nextSections, additions: newKeywords };
}

function extractRequirementSignals(jobText) {
  const lines = String(jobText || "")
    .replace(/\r/g, "")
    .split(/\n|(?<=[.!?])\s+/)
    .map((line) => line.replace(/^[-*]\s*/, "").trim())
    .filter((line) => line.length > 24);

  const signalWords = [
    "required",
    "must",
    "responsibilities",
    "responsibility",
    "experience",
    "build",
    "develop",
    "manage",
    "collaborate",
    "proficient",
    "knowledge",
    "skills",
    "good to have",
    "preferred",
  ];

  const signals = lines.filter((line) => signalWords.some((word) => line.toLowerCase().includes(word)));
  return unique(signals).slice(0, 7);
}

function sectionPresence(text) {
  const normalized = normalizeText(text);
  const sectionNames = {
    summary: ["summary", "profile", "objective"],
    skills: ["skills", "technical skills", "tools"],
    experience: ["experience", "work experience", "employment"],
    projects: ["projects", "project"],
    education: ["education", "degree", "university", "college"],
    certifications: ["certification", "certifications", "certificate"],
  };

  return Object.fromEntries(
    Object.entries(sectionNames).map(([section, labels]) => [section, labels.some((label) => normalized.includes(label))])
  );
}

function extractBullets(resumeText) {
  const sectionHeadings = new Set([
    "summary",
    "profile",
    "objective",
    "skills",
    "technical skills",
    "experience",
    "work experience",
    "projects",
    "education",
    "certifications",
    "contact",
  ]);

  return splitMeaningfulLines(resumeText)
    .map((line) => line.replace(/^[-*•]\s*/, "").trim())
    .filter((line) => {
      const normalized = normalizeText(line);
      if (sectionHeadings.has(normalized)) return false;
      if (line.includes("@") || /linkedin|github|https?:\/\/|www\./i.test(line)) return false;
      if (line.length < 28 || line.length > 210) return false;
      return /built|made|created|developed|worked|designed|managed|led|implemented|integrated|analyzed|project|app|website|api|dashboard|campaign|support|research/i.test(
        line
      );
    })
    .slice(0, 10);
}

function startsWithActionVerb(line) {
  const first = normalizeText(line).split(" ")[0];
  return ACTION_VERBS.includes(first);
}

function countActionVerbs(lines) {
  return lines.filter((line) => ACTION_VERBS.some((verb) => hasTerm(line, verb))).length;
}

function countQuantifiedLines(lines) {
  return lines.filter((line) => /\d+|%|\$|rs\.?|inr|reduced|increased|improved/i.test(line)).length;
}

function computeContentScore(resumeText, targetRole, matchedKeywords) {
  const bullets = extractBullets(resumeText);
  const sections = sectionPresence(resumeText);
  const actionScore = bullets.length ? (countActionVerbs(bullets) / bullets.length) * 25 : 0;
  const quantifiedScore = bullets.length ? clamp((countQuantifiedLines(bullets) / Math.max(3, bullets.length)) * 25, 0, 25) : 0;
  const roleScore = targetRole && hasTerm(resumeText, targetRole.split(/\s+/)[0]) ? 12 : 0;
  const skillScore = clamp((matchedKeywords.length / 6) * 18, 0, 18);
  const sectionScore = (sections.summary ? 7 : 0) + (sections.skills ? 7 : 0) + (sections.experience || sections.projects ? 6 : 0);
  const bulletScore = bullets.length >= 3 ? 10 : bullets.length * 3;

  return Math.round(clamp(actionScore + quantifiedScore + roleScore + skillScore + sectionScore + bulletScore, 0, 100));
}

function computeFormatScore(resumeText) {
  const lines = splitMeaningfulLines(resumeText);
  const sections = sectionPresence(resumeText);
  const hasEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(resumeText);
  const hasPhone = /(\+?\d[\d\s().-]{7,}\d)/.test(resumeText);
  const hasProfile = /linkedin|github|portfolio|behance|dribbble/i.test(resumeText);
  const bulletLines = lines.filter((line) => /^[-*•]\s+/.test(line));
  const longParagraphs = lines.filter((line) => line.length > 240).length;
  const tableLike = /\t|\|{2,}|_{4,}/.test(resumeText);
  const sectionCount = Object.values(sections).filter(Boolean).length;
  const lengthScore = resumeText.length > 600 && resumeText.length < 6500 ? 15 : 8;
  const contactScore = (hasEmail ? 10 : 0) + (hasPhone ? 8 : 0) + (hasProfile ? 7 : 0);
  const sectionsScore = clamp(sectionCount * 8, 0, 32);
  const bulletsScore = bulletLines.length >= 3 ? 14 : bulletLines.length * 4;
  const readabilityScore = longParagraphs === 0 ? 14 : Math.max(0, 14 - longParagraphs * 4);
  const atsScore = tableLike ? 4 : 11;

  return Math.round(clamp(lengthScore + contactScore + sectionsScore + bulletsScore + readabilityScore + atsScore, 0, 100));
}

function analyzeResume() {
  const targetRole = fields.targetRole.value.trim();
  const resumeText = fields.resumeText.value.trim();
  const jobText = fields.jobText.value.trim();
  const userNotes = fields.userNotes.value.trim();

  if (!resumeText || !jobText) {
    showToast("Add both resume text and job description first.");
    return null;
  }

  const jdSkills = extractSkillTerms(jobText);
  const extraKeywords = extractTopKeywords(jobText, jdSkills);
  const jdKeywords = unique([...jdSkills, ...extraKeywords]).slice(0, 26);
  const matchedKeywords = jdKeywords.filter((term) => hasTerm(resumeText, term));
  const confirmedKeywords = jdKeywords.filter((term) => !hasTerm(resumeText, term) && hasPositiveEvidence(userNotes, term));
  const rejectedKeywords = jdKeywords.filter((term) => !hasTerm(resumeText, term) && hasTerm(userNotes, term) && hasNegativeContext(userNotes, term));
  const missingKeywords = jdKeywords.filter((term) => !hasTerm(resumeText, term) && !hasPositiveEvidence(userNotes, term));
  const keywordScore = jdKeywords.length ? Math.round((matchedKeywords.length / jdKeywords.length) * 100) : 0;
  const contentScore = computeContentScore(resumeText, targetRole, matchedKeywords);
  const formatScore = computeFormatScore(resumeText);
  const atsScore = Math.round(keywordScore * 0.5 + contentScore * 0.3 + formatScore * 0.2);
  const requirementSignals = extractRequirementSignals(jobText);

  latestAnalysis = {
    targetRole,
    resumeText,
    jobText,
    userNotes,
    jdKeywords,
    matchedKeywords,
    confirmedKeywords,
    rejectedKeywords,
    missingKeywords,
    keywordScore,
    contentScore,
    formatScore,
    atsScore,
    requirementSignals,
    bullets: extractBullets(resumeText),
    sections: sectionPresence(resumeText),
  };

  renderAnalysis(latestAnalysis);
  const localDraft = buildLocalOptimization(latestAnalysis);
  renderSuggestions(localDraft.suggestions);
  startChangeReview(buildBaselineResume(latestAnalysis), localDraft.resume);
  saveState(false);
  showToast("Analysis complete.");
  return latestAnalysis;
}

function getScoreMessage(score) {
  if (score >= 82) return "Strong role match. Review formatting and keep the wording honest.";
  if (score >= 65) return "Good foundation. Add confirmed keywords and make bullets more specific.";
  if (score >= 45) return "Partial fit. The resume needs clearer evidence for the JD requirements.";
  return "Low match. Focus on real gaps, confirmed skills, and stronger project or experience evidence.";
}

function renderAnalysis(analysis) {
  ui.atsScore.textContent = analysis.atsScore;
  ui.scoreRing.style.setProperty("--score", analysis.atsScore);
  ui.keywordScore.textContent = `${analysis.keywordScore}%`;
  ui.contentScore.textContent = `${analysis.contentScore}%`;
  ui.formatScore.textContent = `${analysis.formatScore}%`;
  ui.scoreSummary.textContent = getScoreMessage(analysis.atsScore);

  renderList(
    ui.jdBreakdown,
    [
      `Target role signal: ${analysis.targetRole || "not specified"}`,
      `Detected JD keywords: ${analysis.jdKeywords.length ? analysis.jdKeywords.slice(0, 10).join(", ") : "none detected"}`,
      `Repeated requirement signals: ${analysis.requirementSignals.length || 0}`,
    ],
    "No JD signals found."
  );

  const fitItems = [
    `Matched ${analysis.matchedKeywords.length} of ${analysis.jdKeywords.length} important terms.`,
    analysis.confirmedKeywords.length
      ? `${analysis.confirmedKeywords.length} missing terms appear in your notes and need confirmation before adding.`
      : "No missing JD terms were confirmed in notes yet.",
    analysis.rejectedKeywords.length
      ? `${analysis.rejectedKeywords.length} terms appear in your notes with negative context, so they are treated as gaps.`
      : "No user-rejected JD terms detected.",
    analysis.missingKeywords.length
      ? `${analysis.missingKeywords.length} terms are not supported by the resume or notes. Do not add them unless they are true.`
      : "No unsupported keyword gaps found from the detected JD terms.",
  ];
  renderList(ui.honestFit, fitItems);
  renderChips(ui.matchedKeywords, analysis.matchedKeywords, "match", "No matches yet");
  renderChips(ui.missingKeywords, analysis.missingKeywords, "missing", "No unsupported gaps");
  renderChips(ui.confirmKeywords, analysis.confirmedKeywords, "confirm", "Nothing to confirm");
  renderList(ui.requirementSignals, analysis.requirementSignals, "No clear requirement signals found.");
}

function renderList(element, items, emptyText = "Nothing to show yet.") {
  const safeItems = items.filter(Boolean);
  element.classList.toggle("empty-state", safeItems.length === 0);
  element.innerHTML = safeItems.length
    ? safeItems.map((item) => `<li>${escapeHtml(item)}</li>`).join("")
    : `<li>${escapeHtml(emptyText)}</li>`;
}

function renderChips(element, items, type, emptyText) {
  element.innerHTML = items.length
    ? items.map((item) => `<span class="chip ${type}">${escapeHtml(titleCase(item))}</span>`).join("")
    : `<span class="muted">${escapeHtml(emptyText)}</span>`;
}

function titleCase(value) {
  return String(value || "")
    .split(" ")
    .map((word) => {
      if (["api", "ui", "ux", "sql", "aws", "css", "html", "crm", "seo"].includes(word.toLowerCase())) {
        return word.toUpperCase();
      }
      if (word.toLowerCase() === "ci") return "CI";
      if (word.toLowerCase() === "cd") return "CD";
      if (word.toLowerCase() === "github") return "GitHub";
      if (word.toLowerCase() === "mysql") return "MySQL";
      if (word.toLowerCase() === "graphql") return "GraphQL";
      if (word.toLowerCase() === "webpack") return "Webpack";
      if (word.toLowerCase() === "vite") return "Vite";
      if (word.toLowerCase() === "cypress") return "Cypress";
      if (word.toLowerCase() === "argo") return "Argo";
      if (word.toLowerCase() === "ci/cd") return "CI/CD";
      if (word.toLowerCase() === "javascript") return "JavaScript";
      if (word.toLowerCase() === "typescript") return "TypeScript";
      return word ? word[0].toUpperCase() + word.slice(1) : "";
    })
    .join(" ");
}

function improveBullet(line, analysis) {
  const clean = line.replace(/^[-*•]\s*/, "").replace(/\s+/g, " ").trim();
  let improved = clean
    .replace(/^made\b/i, "Built")
    .replace(/^worked on\b/i, "Contributed to")
    .replace(/^did\b/i, "Completed")
    .replace(/\bhelped with\b/i, "Supported")
    .replace(/\bused api\b/i, "integrated API");

  if (!startsWithActionVerb(improved)) {
    if (/api|backend|database|server/i.test(improved)) improved = `Integrated ${lowerFirst(improved)}`;
    else if (/design|figma|ui|ux/i.test(improved)) improved = `Designed ${lowerFirst(improved)}`;
    else if (/analysis|data|report|dashboard/i.test(improved)) improved = `Analyzed ${lowerFirst(improved)}`;
    else improved = `Built ${lowerFirst(improved)}`;
  }

  const relevantTerms = analysis.matchedKeywords.filter((term) => hasTerm(improved, term)).slice(0, 3);
  const hasOutcome = /\d+|%|improve|reduce|increase|faster|reliable|responsive|accessible|performance/i.test(improved);

  if (!hasOutcome && relevantTerms.length) {
    improved = `${improved.replace(/[.!?]\s*$/, "")}, highlighting ${relevantTerms.map(titleCase).join(", ")}.`;
  } else if (!/[.!?]$/.test(improved)) {
    improved = `${improved}.`;
  }

  return sentenceCase(improved);
}

function lowerFirst(value) {
  const trimmed = String(value || "").trim();
  return trimmed ? trimmed[0].toLowerCase() + trimmed.slice(1) : trimmed;
}

function sentenceCase(value) {
  const trimmed = String(value || "").trim();
  return trimmed ? trimmed[0].toUpperCase() + trimmed.slice(1) : trimmed;
}

function buildLocalOptimization(analysis) {
  const suggestions = [];
  const improvedBullets = analysis.bullets.map((bullet) => ({
    original: bullet,
    text: improveBullet(bullet, analysis),
    label: "safe",
    reason: "Safe rewrite based on an existing resume bullet. No new company, metric, or tool was invented.",
  }));

  improvedBullets.forEach((bullet) => {
    if (bullet.original !== bullet.text) {
      suggestions.push({
        title: "Rewrite bullet",
        label: "safe",
        text: bullet.text,
        reason: `Original: ${bullet.original}`,
      });
    }
  });

  analysis.confirmedKeywords.slice(0, 7).forEach((term) => {
    suggestions.push({
      title: `Add confirmed keyword: ${titleCase(term)}`,
      label: "confirm",
      text: `If this is accurate, place ${titleCase(term)} in the Skills section or in the project where you actually used it.`,
      reason: "The JD asks for this term and your notes mention it, but the resume text does not currently show it.",
    });
  });

  analysis.missingKeywords.slice(0, 7).forEach((term) => {
    const rejectedByUser = analysis.rejectedKeywords.includes(term);
    suggestions.push({
      title: `Do not add without proof: ${titleCase(term)}`,
      label: "gap",
      text: `Do not list ${titleCase(term)} unless you have real experience with it. Treat it as a skill gap or learning target.`,
      reason: rejectedByUser
        ? "Your notes mention this term with negative context, so the optimizer will not add it."
        : "The JD mentions this term, but it was not found in your resume or confirmed notes.",
    });
  });

  const formatSuggestions = getFormatSuggestions(analysis.resumeText);
  formatSuggestions.forEach((item) => suggestions.push(item));
  const parsedResume = parseResumeSections(analysis.resumeText);
  const tailored = applyConfirmedKeywordsToSections(parsedResume.sections, analysis);

  tailored.additions.forEach((term) => {
    suggestions.push({
      title: `Inserted confirmed keyword: ${titleCase(term)}`,
      label: "safe",
      text: `${titleCase(term)} was added to the Skills section because it came from your confirmed notes and was not already present in the resume.`,
      reason: "This preserves the current resume format while adding only confirmed keywords.",
    });
  });

  return {
    suggestions: suggestions.slice(0, 18),
    resume: {
      contact: parsedResume.contact,
      sections: tailored.sections,
    },
  };
}

function getFormatSuggestions(resumeText) {
  const suggestions = [];
  const sections = sectionPresence(resumeText);
  if (!/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(resumeText)) {
    suggestions.push({
      title: "Add email contact",
      label: "confirm",
      text: "Add a professional email address in the contact line.",
      reason: "ATS and recruiters need a clear contact method.",
    });
  }
  if (!sections.skills) {
    suggestions.push({
      title: "Add Skills section",
      label: "safe",
      text: "Create a clear Skills section with tools and skills that are already present in your resume or notes.",
      reason: "A dedicated Skills section improves scanning and keyword placement.",
    });
  }
  if (!sections.projects && !sections.experience) {
    suggestions.push({
      title: "Add evidence section",
      label: "confirm",
      text: "Add Projects or Experience with bullets that prove the skills claimed in the resume.",
      reason: "A resume needs evidence, not only a list of skills.",
    });
  }
  if (resumeText.length > 6500) {
    suggestions.push({
      title: "Shorten resume",
      label: "safe",
      text: "Trim weaker bullets and keep only the most relevant details for this JD.",
      reason: "The current text may be too long for a concise one-page or two-page resume.",
    });
  }
  return suggestions;
}

function extractContact(resumeText) {
  const lines = splitMeaningfulLines(resumeText);
  const headerText = lines.slice(0, 12).join(" ");
  const name = extractName(lines);
  const email = resumeText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] || "";
  const phone = extractPhone(headerText) || extractPhone(resumeText);
  const linkedin = resumeText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/[^\s|,]+/i)?.[0] || (/linkedin/i.test(headerText) ? "LinkedIn" : "");
  const github = resumeText.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[^\s|,]+/i)?.[0] || (/github/i.test(headerText) ? "GitHub" : "");
  const urls = resumeText.match(/(?:https?:\/\/|www\.)[^\s|,]+/gi) || [];
  const portfolio = urls.find((url) => !/linkedin|github/i.test(url)) || "";

  return { name, email, phone, linkedin, github, portfolio, location: "" };
}

function buildSummary(analysis) {
  const role = analysis.targetRole || "the target role";
  const skills = buildSkillList(analysis).slice(0, 5);
  const existingSummary = extractLooseSection(analysis.resumeText, ["summary", "professional summary", "profile", "objective"])
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  const levelCopy = {
    student: "Student or fresher",
    junior: "Early-career professional",
    mid: "Experienced professional",
    senior: "Senior professional",
  }[fields.experienceLevel.value];

  if (existingSummary.length > 25) {
    const ending = /[.!?]$/.test(existingSummary) ? "" : ".";
    return `${existingSummary}${ending}`;
  }

  if (!skills.length) {
    return `${levelCopy} targeting ${role}. Resume should add clear, truthful evidence for the job description requirements.`;
  }

  return `${levelCopy} targeting ${role}, with confirmed experience in ${skills.map(titleCase).join(", ")}. Focused on presenting real project and work evidence in a concise, ATS-friendly format.`;
}

function buildSkillList(analysis) {
  return unique([...extractResumeSkills(analysis.resumeText), ...analysis.matchedKeywords, ...analysis.confirmedKeywords])
    .filter((term) => term.length >= 2 && term.length <= 32)
    .slice(0, 24);
}

function extractResumeSkills(text) {
  const skillLines = extractLooseSection(text, ["skills", "technical skills", "tools", "technologies"]).join(" ");
  if (!skillLines) return [];

  return skillLines
    .split(/[,|;•·\n]/)
    .map((item) => item.replace(/^[-*]\s*/, "").trim())
    .filter((item) => item.length >= 2 && item.length <= 32)
    .filter((item) => !/\b(summary|experience|projects|education|certification)\b/i.test(item));
}

function extractLooseSection(text, labels) {
  const lines = splitMeaningfulLines(text);
  const startIndex = lines.findIndex((line) => labels.some((label) => normalizeText(line).includes(label)));
  if (startIndex === -1) return [];

  const results = [];
  for (let i = startIndex + 1; i < lines.length; i += 1) {
    const line = lines[i];
    if (isResumeSectionHeading(line)) break;
    if (line.length > 8) results.push(line.replace(/^[-*•]\s*/, ""));
  }
  return results;
}

function renderSuggestions(suggestions) {
  ui.suggestionList.classList.toggle("empty-state", !suggestions.length);
  ui.suggestionList.innerHTML = suggestions.length
    ? suggestions
        .map((item) => {
          const className = item.label === "safe" ? "truth-safe" : item.label === "gap" ? "truth-gap" : "truth-confirm";
          const label = item.label === "safe" ? "Safe rewrite" : item.label === "gap" ? "Do not add" : "Needs confirmation";
          return `
            <article class="suggestion-item">
              <div class="suggestion-meta">
                <span class="truth-label ${className}">${label}</span>
                <h3>${escapeHtml(item.title)}</h3>
              </div>
              <p class="suggestion-copy">${escapeHtml(item.text)}</p>
              <p class="suggestion-reason">${escapeHtml(item.reason)}</p>
            </article>
          `;
        })
        .join("")
    : "<p>Run analysis to get rewrite suggestions.</p>";
}

function cloneResume(resume) {
  return JSON.parse(JSON.stringify(resume));
}

function buildBaselineResume(analysis) {
  const parsedResume = parseResumeSections(analysis.resumeText);
  return {
    contact: parsedResume.contact,
    sections: parsedResume.sections,
  };
}

function normalizeBlockText(text) {
  return cleanResumeOutputText(text).replace(/\s+/g, " ").trim();
}

function escapeRegExp(value) {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function cleanResumeOutputText(text) {
  let output = String(text || "")
    .replace(/\bC\s*\+\s*\+/g, "C++")
    .replace(/\bDrone\s+Ci\b/g, "Drone CI")
    .replace(/Argo\s+Cd\b/g, "Argo CD")
    .replace(/\bCI\s*\/\s*CD\b/gi, "CI/CD")
    .replace(/\s+([,;:])/g, "$1")
    .replace(/([,;:])(?=\S)/g, "$1 ");

  const knownTerms = unique(SKILL_TERMS.map(titleCase))
    .filter((term) => term.length > 3)
    .sort((a, b) => b.length - a.length);

  knownTerms.forEach((term) => {
    const escaped = escapeRegExp(term);
    output = output.replace(new RegExp(`([^,;|\\s])(${escaped})(?=\\b)`, "g"), `$1, ${term}`);
  });

  return output.replace(/\s+/g, " ").trim();
}

function buildResumeChanges(baseResume, draftResume) {
  if (!Array.isArray(baseResume?.sections) || !Array.isArray(draftResume?.sections)) return [];

  const changes = [];
  draftResume.sections.forEach((section, sectionIndex) => {
    const baseSection = baseResume.sections[sectionIndex];

    section.blocks.forEach((block, blockIndex) => {
      const updated = normalizeBlockText(block.text);
      if (!updated) return;

      if (!baseSection || normalizeSectionTitle(baseSection.title) !== normalizeSectionTitle(section.title)) {
        changes.push({
          id: `s${sectionIndex}-b${blockIndex}`,
          kind: "added-block",
          sectionIndex,
          blockIndex,
          sectionTitle: section.title,
          type: block.type,
          original: "",
          updated,
        });
        return;
      }

      const baseBlock = baseSection.blocks[blockIndex];
      if (!baseBlock) {
        changes.push({
          id: `s${sectionIndex}-b${blockIndex}`,
          kind: "added-block",
          sectionIndex,
          blockIndex,
          sectionTitle: section.title,
          type: block.type,
          original: "",
          updated,
        });
        return;
      }

      if (baseBlock.type !== block.type) return;

      const original = normalizeBlockText(baseBlock.text);
      if (!original || original === updated) return;

      changes.push({
        id: `s${sectionIndex}-b${blockIndex}`,
        kind: "edited-block",
        sectionIndex,
        blockIndex,
        sectionTitle: section.title,
        type: block.type,
        original,
        updated,
      });
    });
  });

  return changes;
}

function startChangeReview(baseResume, draftResume) {
  const changes = buildResumeChanges(baseResume, draftResume);
  changeReviewState = {
    baseResume: cloneResume(baseResume),
    draftResume: cloneResume(draftResume),
    changes,
    decisions: Object.fromEntries(changes.map((change) => [change.id, "pending"])),
  };
  renderChangeReview();
  renderResume(getReviewedResume(), { changeMetaByPath: getChangeMetaByPath() });
  return changes.length;
}

function clearChangeReview() {
  changeReviewState = null;
  renderChangeReview();
}

function getReviewedResume() {
  if (!changeReviewState) return null;

  const resume = cloneResume(changeReviewState.draftResume);
  [...changeReviewState.changes].reverse().forEach((change) => {
    if (changeReviewState.decisions[change.id] !== "rejected") return;
    const section = resume.sections?.[change.sectionIndex];
    if (!section) return;
    if (change.kind === "added-block") {
      section.blocks.splice(change.blockIndex, 1);
      return;
    }

    const block = section.blocks?.[change.blockIndex];
    if (block) block.text = change.original;
  });
  return resume;
}

function getChangeMetaByPath() {
  const map = new Map();
  if (!changeReviewState) return map;

  changeReviewState.changes.forEach((change) => {
    const status = changeReviewState.decisions[change.id] || "pending";
    if (status === "rejected") return;
    map.set(`${change.sectionIndex}:${change.blockIndex}`, { ...change, status });
  });

  return map;
}

function getPendingChangeCount() {
  if (!changeReviewState) return 0;
  return changeReviewState.changes.filter((change) => changeReviewState.decisions[change.id] === "pending").length;
}

function getReviewStatusLabel(status) {
  if (status === "accepted") return "Accepted";
  if (status === "rejected") return "Rejected";
  return "Pending";
}

function renderChangeReview() {
  if (!ui.changeReview) return;

  const changes = changeReviewState?.changes || [];
  ui.changeReview.classList.toggle("empty-state", changes.length === 0);

  if (!changes.length) {
    ui.changeReview.innerHTML = "<p>No proposed resume text changes yet. Optimize a draft to review changes here.</p>";
    return;
  }

  const pending = getPendingChangeCount();
  const accepted = changes.filter((change) => changeReviewState.decisions[change.id] === "accepted").length;
  const rejected = changes.filter((change) => changeReviewState.decisions[change.id] === "rejected").length;

  ui.changeReview.innerHTML = `
    <div class="change-review-header">
      <div>
        <h3>Review Proposed Changes</h3>
        <p>${pending} pending &middot; ${accepted} accepted &middot; ${rejected} rejected</p>
      </div>
      <div class="change-review-actions">
        <button class="mini-button accept" type="button" data-review-action="accept-all">Accept all</button>
        <button class="mini-button reject" type="button" data-review-action="reject-all">Reject all</button>
      </div>
    </div>
    <div class="change-list">
      ${changes
        .map((change) => {
          const status = changeReviewState.decisions[change.id] || "pending";
          const originalText = change.kind === "added-block" ? "New line added to this section." : change.original;
          return `
            <article class="change-card ${status}" data-change-id="${escapeHtml(change.id)}">
              <div class="change-card-top">
                <span class="change-section">${escapeHtml(change.sectionTitle)}</span>
                <span class="change-status ${status}">${getReviewStatusLabel(status)}</span>
              </div>
              <div class="change-compare">
                <div>
                  <span>Original</span>
                  <p>${escapeHtml(originalText)}</p>
                </div>
                <div>
                  <span>Proposed</span>
                  <p>${escapeHtml(change.updated)}</p>
                </div>
              </div>
              <div class="change-card-actions">
                <button class="mini-button accept" type="button" data-review-action="accept" data-change-id="${escapeHtml(change.id)}">Accept</button>
                <button class="mini-button reject" type="button" data-review-action="reject" data-change-id="${escapeHtml(change.id)}">Reject</button>
              </div>
            </article>
          `;
        })
        .join("")}
    </div>
  `;
}

function updateChangeDecision(changeId, decision) {
  if (!changeReviewState || !changeReviewState.decisions[changeId]) return;
  changeReviewState.decisions[changeId] = decision;
  renderChangeReview();
  renderResume(getReviewedResume(), { changeMetaByPath: getChangeMetaByPath() });
}

function updateAllChangeDecisions(decision) {
  if (!changeReviewState) return;
  Object.keys(changeReviewState.decisions).forEach((changeId) => {
    changeReviewState.decisions[changeId] = decision;
  });
  renderChangeReview();
  renderResume(getReviewedResume(), { changeMetaByPath: getChangeMetaByPath() });
}

function handleChangeReviewClick(event) {
  const button = event.target.closest("[data-review-action]");
  if (!button) return;

  const action = button.dataset.reviewAction;
  if (action === "accept-all") {
    updateAllChangeDecisions("accepted");
    showToast("All proposed changes accepted.");
    return;
  }
  if (action === "reject-all") {
    updateAllChangeDecisions("rejected");
    showToast("All proposed changes rejected.");
    return;
  }

  const changeId = button.dataset.changeId;
  if (action === "accept") {
    updateChangeDecision(changeId, "accepted");
    showToast("Change accepted.");
  } else if (action === "reject") {
    updateChangeDecision(changeId, "rejected");
    showToast("Change rejected.");
  }
}

function ensureChangesReviewed(actionName) {
  const pending = getPendingChangeCount();
  if (!pending) return true;

  switchTab("rewrite");
  showToast(`Accept or reject ${pending} pending changes before ${actionName}.`);
  return false;
}

function renderResume(resume, options = {}) {
  syncResumePreviewDensity();
  const contactItems = [resume.contact.email, resume.contact.phone, resume.contact.github, resume.contact.linkedin, resume.contact.portfolio, resume.contact.location]
    .filter(Boolean)
    .map((item) => String(item).replace(/\s+/g, " ").trim());
  const changeMetaByPath = options.changeMetaByPath || new Map();

  const blockAttrs = (meta, classes = []) => {
    const classList = [...classes].filter(Boolean);
    if (meta) classList.push("resume-change", `resume-change-${meta.status}`);
    const classAttr = classList.length ? ` class="${escapeHtml(classList.join(" "))}"` : "";
    const changeAttrs = meta
      ? ` data-change-id="${escapeHtml(meta.id)}" title="${escapeHtml(`${getReviewStatusLabel(meta.status)} proposed change`)}"`
      : "";
    return `${classAttr}${changeAttrs}`;
  };

  if (Array.isArray(resume.sections)) {
    const renderBlocks = (blocks, sectionIndex) => {
      let html = "";
      let openList = false;
      const closeList = () => {
        if (openList) {
          html += "</ul>";
          openList = false;
        }
      };

      blocks.forEach((block, blockIndex) => {
        const changeMeta = changeMetaByPath.get(`${sectionIndex}:${blockIndex}`);
        const blockText = cleanResumeOutputText(block.text);
        if (block.type === "bullet") {
          if (!openList) {
            html += "<ul>";
            openList = true;
          }
          html += `<li${blockAttrs(changeMeta)}>${escapeHtml(blockText)}</li>`;
          return;
        }

        closeList();
        if (block.type === "entry") html += `<p${blockAttrs(changeMeta, ["resume-entry"])}>${escapeHtml(blockText)}</p>`;
        else if (block.type === "tech") html += `<p${blockAttrs(changeMeta, ["tech-line"])}>${escapeHtml(blockText)}</p>`;
        else html += `<p${blockAttrs(changeMeta)}>${escapeHtml(blockText)}</p>`;
      });

      closeList();
      return html;
    };

    const sectionsHtml = resume.sections
      .filter((section) => section.blocks.length)
      .map((section, sectionIndex) => {
        return `<h2>${escapeHtml(section.title)}</h2>${renderBlocks(section.blocks, sectionIndex)}`;
      })
      .join("");

    ui.resumePreview.innerHTML = `
      <h1>${escapeHtml(resume.contact.name)}</h1>
      ${resume.contact.headline ? `<p class="headline-line">${escapeHtml(resume.contact.headline)}</p>` : ""}
      ${contactItems.length ? `<p class="contact-line">${escapeHtml(contactItems.join(" | "))}</p>` : ""}
      ${sectionsHtml || "<h2>Resume</h2><p>Add resume content before exporting.</p>"}
    `;
    return;
  }

  const skills = resume.skills.length ? resume.skills.map(titleCase).join(" | ") : "Add only real, confirmed skills here.";
  const bullets = resume.bullets.length
    ? resume.bullets.slice(0, fields.pageTarget.value === "one" ? 7 : 11).map((bullet) => `<li>${escapeHtml(bullet)}</li>`).join("")
    : "<li>Add truthful project or work bullets before exporting.</li>";
  const education = resume.education.length ? resume.education.map((line) => `<p>${escapeHtml(line)}</p>`).join("") : "";
  const certifications = resume.certifications.length ? resume.certifications.map((line) => `<p>${escapeHtml(line)}</p>`).join("") : "";

  ui.resumePreview.innerHTML = `
    <h1>${escapeHtml(resume.contact.name)}</h1>
    ${contactItems.length ? `<p class="contact-line">${escapeHtml(contactItems.join(" | "))}</p>` : ""}
    <h2>Professional Summary</h2>
    <p>${escapeHtml(resume.summary)}</p>
    <h2>Skills</h2>
    <p>${escapeHtml(skills)}</p>
    <h2>Experience / Projects</h2>
    <ul>${bullets}</ul>
    ${education ? `<h2>Education</h2>${education}` : ""}
    ${certifications ? `<h2>Certifications</h2>${certifications}` : ""}
  `;
}

async function optimizeResume() {
  const analysis = latestAnalysis || analyzeResume();
  if (!analysis) return;

  const endpoint = fields.ollamaEndpoint.value.trim() || "/api/ollama";
  const model = fields.ollamaModel.value.trim() || "gpt-oss:20b";
  if (!endpoint || !model) {
    const localDraft = buildLocalOptimization(analysis);
    renderSuggestions(localDraft.suggestions);
    const changeCount = startChangeReview(buildBaselineResume(analysis), localDraft.resume);
    switchTab(changeCount ? "rewrite" : "resume");
    showToast(changeCount ? "Review proposed changes before exporting." : "No resume text changes were needed.");
    return;
  }

  ui.optimizeBtn.disabled = true;
  ui.optimizeBtn.querySelector("span").textContent = "Optimizing...";

  try {
    const aiDraft = await generateWithOllama(analysis, {
      endpoint,
      model,
    });
    renderSuggestions(aiDraft.suggestions);
    const changeCount = startChangeReview(buildBaselineResume(analysis), aiDraft.resume);
    switchTab(changeCount ? "rewrite" : "resume");
    showToast(changeCount ? "Ollama draft generated. Review changes before exporting." : "Ollama draft generated with no text changes.");
  } catch (error) {
    console.error(error);
    const localDraft = buildLocalOptimization(analysis);
    renderSuggestions(localDraft.suggestions);
    const changeCount = startChangeReview(buildBaselineResume(analysis), localDraft.resume);
    if (changeCount) switchTab("rewrite");
    const message = String(error?.message || "");
    if (/model.*not found|model.*404/i.test(message)) {
      showToast(`Ollama Cloud model not found: ${model}`);
    } else if (/Failed to fetch|NetworkError|Load failed|Cannot|Unexpected token|404/i.test(message)) {
      showToast(`Ollama proxy is not reachable at ${endpoint}. Use the hosted backend or run server.mjs.`);
    } else if (/OLLAMA_API_KEY|401|403|unauthorized|forbidden/i.test(message)) {
      showToast("Ollama Cloud key is missing or invalid on the backend.");
    } else {
      showToast("Ollama failed, so I used the local optimizer.");
    }
  } finally {
    ui.optimizeBtn.disabled = false;
    ui.optimizeBtn.querySelector("span").textContent = "Optimize Draft";
  }
}

async function generateWithOllama(analysis, { endpoint, model }) {
  const localDraft = buildLocalOptimization(analysis);
  const prompt = `
You are a truth-preserving resume optimization agent.

Hard rules:
- Never invent experience, companies, metrics, tools, degrees, certifications, or achievements.
- You may only rewrite and reorganize facts from the resume and confirmed user notes.
- If a JD keyword is not supported, label it as a gap instead of adding it.
- Preserve the original resume section order, employers, dates, project names, education, and bullet count as much as possible.
- Do not rebuild the resume into a new generic template.
- Only insert confirmed/job-relevant keywords into the current resume where they naturally fit.
- Keep the same section titles, section order, block order, and block types from the parsed structure below.
- If you cannot make a small truthful edit inside the existing structure, leave the resume text unchanged and explain it in suggestions.
- Keep the result ATS-friendly, concise, and human-readable.
- Return only valid JSON. No markdown.

User settings:
Target role: ${analysis.targetRole || "not specified"}
Experience level: ${fields.experienceLevel.value}
Tone: ${fields.tone.value}
Page target: ${fields.pageTarget.value}

Resume text:
${analysis.resumeText}

Current parsed resume structure to preserve exactly:
${JSON.stringify(localDraft.resume.sections, null, 2)}

Job description:
${analysis.jobText}

Confirmed user notes:
${analysis.userNotes || "None"}

Detected matched keywords:
${analysis.matchedKeywords.join(", ") || "None"}

Detected keywords needing confirmation:
${analysis.confirmedKeywords.join(", ") || "None"}

Detected unsupported gaps:
${analysis.missingKeywords.join(", ") || "None"}

User-rejected or negative-context keywords:
${analysis.rejectedKeywords.join(", ") || "None"}

Return this JSON shape:
{
  "sections": [
    {
      "title": "same existing section title",
      "blocks": [
        {
          "type": "same paragraph|entry|tech|bullet type",
          "text": "same content with only small truthful keyword-level edits where useful"
        }
      ]
    }
  ],
  "suggestions": [
    {
      "title": "short suggestion title",
      "label": "safe|confirm|gap",
      "text": "suggestion text",
      "reason": "supporting reason"
    }
  ]
}
`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      prompt,
    }),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Ollama request failed with ${response.status}`);
  }

  const data = await response.json();
  const text = data?.response || "";
  if (!text) throw new Error("Ollama returned no text output.");
  const parsed = safeJsonParse(text);

  return {
    suggestions: normalizeAiSuggestions(parsed.suggestions, localDraft.suggestions),
    resume: {
      contact: localDraft.resume.contact,
      sections: normalizeAiSections(parsed.sections, localDraft.resume.sections),
    },
  };
}

function normalizeAiSections(items, fallback) {
  if (!Array.isArray(items) || !items.length) return fallback;
  const sections = items
    .map((section) => ({
      title: String(section.title || "").trim().toUpperCase(),
      blocks: Array.isArray(section.blocks)
        ? section.blocks
            .map((block) => ({
              type: ["paragraph", "entry", "tech", "bullet"].includes(block.type) ? block.type : "paragraph",
              text: String(block.text || "").trim(),
            }))
            .filter((block) => block.text)
        : [],
    }))
    .filter((section) => section.title && section.blocks.length);

  if (!sections.length || sections.length !== fallback.length) return fallback;

  const safeSections = sections.map((section, sectionIndex) => {
    const baseSection = fallback[sectionIndex];
    if (normalizeSectionTitle(section.title) !== normalizeSectionTitle(baseSection.title)) return null;
    if (section.blocks.length !== baseSection.blocks.length) return null;

    const blocks = section.blocks.map((block, blockIndex) => {
      const baseBlock = baseSection.blocks[blockIndex];
      if (block.type !== baseBlock.type) return null;
      if (!isSafeBlockEdit(baseBlock.text, block.text, baseSection.title)) return null;
      return { ...baseBlock, text: block.text };
    });

    if (blocks.some((block) => !block)) return null;
    return { ...baseSection, blocks };
  });

  return safeSections.every(Boolean) ? safeSections : fallback;
}

function normalizeSectionTitle(title) {
  return String(title || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function isSafeBlockEdit(originalText, nextText, sectionTitle) {
  const original = String(originalText || "").trim();
  const next = String(nextText || "").trim();
  if (!next) return false;
  if (original === next) return true;

  const originalLength = Math.max(original.length, 1);
  const ratio = next.length / originalLength;
  if (ratio < 0.55 || ratio > 1.85) return false;

  if (/experience|project|education/i.test(sectionTitle) && !keepsProtectedFacts(original, next)) {
    return false;
  }

  return true;
}

function keepsProtectedFacts(originalText, nextText) {
  const protectedFacts = unique(String(originalText || "").match(/\b(?:[A-Z][a-zA-Z0-9+.#-]{2,}|(?:19|20)\d{2}|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g) || []);
  const next = String(nextText || "").toLowerCase();
  return protectedFacts.every((fact) => next.includes(fact.toLowerCase()));
}

function safeJsonParse(text) {
  const trimmed = String(text || "").trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
    throw new Error("Could not parse AI response as JSON.");
  }
}

function normalizeAiSuggestions(items, fallback) {
  if (!Array.isArray(items) || !items.length) return fallback;
  return items
    .map((item) => ({
      title: item.title || "Resume suggestion",
      label: ["safe", "confirm", "gap"].includes(item.label) ? item.label : "confirm",
      text: item.text || "",
      reason: item.reason || "Review this suggestion before using it.",
    }))
    .filter((item) => item.text)
    .slice(0, 18);
}

function switchTab(tabName) {
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.tab === tabName);
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `${tabName}Panel`);
  });
}

function saveState(show = true) {
  const data = Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, field.value]));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  if (show) showToast("Saved locally in this browser.");
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
    Object.entries(fields).forEach(([key, field]) => {
    if (typeof data[key] === "string") field.value = data[key];
    });
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
}

function clearState() {
  if (!confirm("Clear all inputs saved in this browser?")) return;
  localStorage.removeItem(STORAGE_KEY);
  Object.values(fields).forEach((field) => {
    if (field.tagName === "SELECT") field.selectedIndex = 0;
    else if (field.id === "ollamaEndpoint") field.value = "/api/ollama";
    else if (field.id === "ollamaModel") field.value = "gpt-oss:20b";
    else field.value = "";
  });
  latestAnalysis = null;
  changeReviewState = null;
  resetOutputs();
  showToast("Cleared local data.");
}

function loadSample() {
  Object.entries(SAMPLE).forEach(([key, value]) => {
    if (fields[key]) fields[key].value = value;
  });
  setFileStatus(ui.resumeFileStatus, "Sample resume loaded.");
  setFileStatus(ui.jobFileStatus, "Sample JD loaded.");
  analyzeResume();
  switchTab("score");
}

function resetOutputs() {
  changeReviewState = null;
  syncResumePreviewDensity();
  setFileStatus(ui.resumeFileStatus, "Paste text or upload a text-based PDF.");
  setFileStatus(ui.jobFileStatus, "Paste JD text or upload a text-based PDF.");
  ui.atsScore.textContent = "0";
  ui.scoreRing.style.setProperty("--score", "0");
  ui.keywordScore.textContent = "0%";
  ui.contentScore.textContent = "0%";
  ui.formatScore.textContent = "0%";
  ui.scoreSummary.textContent = "Add a resume and job description, then run analysis.";
  renderList(ui.jdBreakdown, [], "Run analysis to see must-have skills and responsibilities.");
  renderList(ui.honestFit, [], "The app will show strengths, gaps, and what needs confirmation.");
  renderChips(ui.matchedKeywords, [], "match", "No matches yet");
  renderChips(ui.missingKeywords, [], "missing", "No unsupported gaps");
  renderChips(ui.confirmKeywords, [], "confirm", "Nothing to confirm");
  renderList(ui.requirementSignals, [], "Run analysis to extract repeated requirements and role expectations.");
  renderChangeReview();
  renderSuggestions([]);
  ui.resumePreview.innerHTML = `
    <h1>Your Name</h1>
    <p class="contact-line">email@example.com | +91 00000 00000 | LinkedIn | Portfolio</p>
    <h2>Professional Summary</h2>
    <p>Run analysis and optimize draft to generate a tailored resume preview.</p>
    <h2>Skills</h2>
    <p>Relevant skills will appear here.</p>
    <h2>Experience / Projects</h2>
    <ul><li>Improved bullet points will appear here.</li></ul>
  `;
}

async function handleFileUpload(event, targetField, statusElement, label) {
  const file = event.target.files?.[0];
  if (!file) return;

  setFileStatus(statusElement, `Reading ${file.name}...`);

  try {
    const text = await extractTextFromFile(file);
    if (!text || text.length < 40) {
      throw new Error("Could not find readable text. If this is a scanned image PDF, OCR support is needed.");
    }

    targetField.value = text;
    clearChangeReview();
    saveState(false);
    setFileStatus(statusElement, `${label} loaded: ${file.name}`, "success");
    showToast(`${label} text extracted locally.`);
  } catch (error) {
    console.error(error);
    setFileStatus(statusElement, error.message || "Could not read this file.", "error");
    showToast(error.message || "Could not read this file.");
  } finally {
    event.target.value = "";
  }
}

function copyResume() {
  if (!ensureChangesReviewed("copying")) return;

  const text = ui.resumePreview.innerText.trim();
  if (!text) {
    showToast("Nothing to copy yet.");
    return;
  }
  navigator.clipboard
    .writeText(text)
    .then(() => showToast("Resume copied."))
    .catch(() => showToast("Could not copy from this browser."));
}

function getResumeFileName() {
  const name = ui.resumePreview.querySelector("h1")?.innerText?.trim() || "optimized-resume";
  const cleanName = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${cleanName || "optimized-resume"}-resume.pdf`;
}

function syncResumePreviewDensity() {
  ui.resumePreview.classList.toggle("compact-resume", fields.pageTarget.value === "one");
}

function addPdfPageIfNeeded(doc, y, neededHeight, pageHeight, margin) {
  if (y + neededHeight <= pageHeight - margin) return y;
  doc.addPage();
  return margin;
}

function writePdfWrappedText(doc, text, x, y, options = {}) {
  const {
    maxWidth,
    fontSize = 10,
    fontStyle = "normal",
    lineHeight = fontSize * 1.3,
    pageHeight,
    margin,
    bullet = false,
    bulletIndent = 9,
    spacingAfter = 0,
  } = options;

  if (!text.trim()) return y;

  doc.setFont("helvetica", fontStyle);
  doc.setFontSize(fontSize);

  const textX = bullet ? x + bulletIndent : x;
  const wrapWidth = bullet ? maxWidth - bulletIndent : maxWidth;
  const lines = doc.splitTextToSize(text, wrapWidth);
  y = addPdfPageIfNeeded(doc, y, lines.length * lineHeight, pageHeight, margin);

  if (bullet) {
    doc.text("-", x, y);
  }

  doc.text(lines, textX, y);
  return y + lines.length * lineHeight + spacingAfter;
}

function getPdfLayoutPresets(pageTarget) {
  const standard = {
    margin: 44,
    h1Font: 17,
    h1After: 17,
    contactFont: 8.2,
    contactLine: 9.8,
    contactAfter: 5,
    headlineFont: 8.8,
    headlineLine: 10,
    headlineAfter: 3,
    h2Font: 10.2,
    sectionBefore: 7,
    sectionAfter: 15,
    ruleOffset: 2.8,
    bodyFont: 9.2,
    techFont: 8.8,
    bodyLine: 11.4,
    paragraphAfter: 2.5,
    bulletIndent: 9,
    bulletAfter: 1.5,
    listAfter: 2,
  };

  if (pageTarget !== "one") return [standard];

  return [
    {
      ...standard,
      margin: 38,
      h1Font: 16,
      h1After: 15,
      contactFont: 7.8,
      contactLine: 9.2,
      contactAfter: 4,
      headlineFont: 8.3,
      headlineLine: 9.4,
      h2Font: 9.7,
      sectionBefore: 5,
      sectionAfter: 13,
      ruleOffset: 2.6,
      bodyFont: 8.7,
      techFont: 8.3,
      bodyLine: 10.5,
      paragraphAfter: 1.8,
      bulletAfter: 0.8,
      listAfter: 1,
    },
    {
      ...standard,
      margin: 32,
      h1Font: 15,
      h1After: 13,
      contactFont: 7.3,
      contactLine: 8.6,
      contactAfter: 3,
      headlineFont: 7.9,
      headlineLine: 8.8,
      headlineAfter: 2,
      h2Font: 9.1,
      sectionBefore: 4,
      sectionAfter: 11.8,
      ruleOffset: 2.4,
      bodyFont: 8.2,
      techFont: 7.9,
      bodyLine: 9.7,
      paragraphAfter: 1.2,
      bulletIndent: 8,
      bulletAfter: 0,
      listAfter: 0.5,
    },
    {
      ...standard,
      margin: 28,
      h1Font: 14.2,
      h1After: 12,
      contactFont: 6.9,
      contactLine: 8,
      contactAfter: 2,
      headlineFont: 7.4,
      headlineLine: 8.2,
      headlineAfter: 1,
      h2Font: 8.6,
      sectionBefore: 3,
      sectionAfter: 10.8,
      ruleOffset: 2.2,
      bodyFont: 7.55,
      techFont: 7.25,
      bodyLine: 8.85,
      paragraphAfter: 0.8,
      bulletIndent: 7.5,
      bulletAfter: 0,
      listAfter: 0,
    },
    {
      ...standard,
      margin: 24,
      h1Font: 13.5,
      h1After: 10.5,
      contactFont: 6.6,
      contactLine: 7.6,
      contactAfter: 1.5,
      headlineFont: 7.1,
      headlineLine: 7.9,
      headlineAfter: 0.5,
      h2Font: 8.1,
      sectionBefore: 2.2,
      sectionAfter: 10.1,
      ruleOffset: 2,
      bodyFont: 7,
      techFont: 6.8,
      bodyLine: 8.05,
      paragraphAfter: 0.4,
      bulletIndent: 7,
      bulletAfter: 0,
      listAfter: 0,
    },
  ];
}

function renderResumePdfDocument(doc, layout) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = layout.margin;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  const children = [...ui.resumePreview.children];

  children.forEach((child) => {
    const tag = child.tagName.toLowerCase();
    const text = child.innerText.replace(/\s+/g, " ").trim();

    if (!text && tag !== "ul") return;

    if (tag === "h1") {
      y = addPdfPageIfNeeded(doc, y, layout.h1After + 6, pageHeight, margin);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(layout.h1Font);
      doc.text(text, pageWidth / 2, y, { align: "center" });
      y += layout.h1After;
      return;
    }

    if (child.classList.contains("contact-line")) {
      y = addPdfPageIfNeeded(doc, y, layout.contactLine + layout.contactAfter, pageHeight, margin);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(layout.contactFont);
      const lines = doc.splitTextToSize(text, maxWidth);
      doc.text(lines, pageWidth / 2, y, { align: "center" });
      y += lines.length * layout.contactLine + layout.contactAfter;
      return;
    }

    if (child.classList.contains("headline-line")) {
      y = addPdfPageIfNeeded(doc, y, layout.headlineLine + layout.headlineAfter, pageHeight, margin);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(layout.headlineFont);
      const lines = doc.splitTextToSize(text, maxWidth);
      doc.text(lines, pageWidth / 2, y, { align: "center" });
      y += lines.length * layout.headlineLine + layout.headlineAfter;
      return;
    }

    if (tag === "h2") {
      if (y > margin + 8) y += layout.sectionBefore;
      y = addPdfPageIfNeeded(doc, y, layout.sectionAfter + 6, pageHeight, margin);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(layout.h2Font);
      doc.text(text.toUpperCase(), margin, y);
      doc.setLineWidth(0.75);
      doc.line(margin, y + layout.ruleOffset, pageWidth - margin, y + layout.ruleOffset);
      y += layout.sectionAfter;
      return;
    }

    if (tag === "ul" || tag === "ol") {
      [...child.querySelectorAll("li")].forEach((item) => {
        y = writePdfWrappedText(doc, item.innerText.replace(/\s+/g, " ").trim(), margin, y, {
          maxWidth,
          fontSize: layout.bodyFont,
          lineHeight: layout.bodyLine,
          pageHeight,
          margin,
          bullet: true,
          bulletIndent: layout.bulletIndent,
          spacingAfter: layout.bulletAfter,
        });
      });
      y += layout.listAfter;
      return;
    }

    y = writePdfWrappedText(doc, text, margin, y, {
      maxWidth,
      fontSize: child.classList.contains("tech-line") ? layout.techFont : layout.bodyFont,
      fontStyle: child.classList.contains("resume-entry") ? "bold" : "normal",
      lineHeight: layout.bodyLine,
      pageHeight,
      margin,
      spacingAfter: layout.paragraphAfter,
    });
  });
}

function buildResumePdf(jsPdfCtor, layout) {
  const doc = new jsPdfCtor({ unit: "pt", format: "a4", compress: true });
  renderResumePdfDocument(doc, layout);
  doc.setProperties({
    title: getResumeFileName().replace(/\.pdf$/, ""),
    subject: "Resume",
    creator: "ResumeFit AI",
  });
  return doc;
}

function downloadResumePdf() {
  if (!ensureChangesReviewed("downloading PDF")) return;

  switchTab("resume");

  const jsPdfCtor = window.jspdf?.jsPDF;
  if (!jsPdfCtor) {
    showToast("PDF library is still loading. Try again in a moment.");
    return;
  }

  const presets = getPdfLayoutPresets(fields.pageTarget.value);
  let selectedDoc = null;

  for (const preset of presets) {
    const candidate = buildResumePdf(jsPdfCtor, preset);
    selectedDoc = candidate;
    if (fields.pageTarget.value !== "one" || candidate.getNumberOfPages() <= 1) break;
  }

  selectedDoc.save(getResumeFileName());
  const pageCount = selectedDoc.getNumberOfPages();
  if (fields.pageTarget.value === "one" && pageCount > 1) {
    showToast("Content is long, so a compact multi-page PDF was downloaded.");
  } else {
    showToast("Resume PDF downloaded.");
  }
}

function showToast(message) {
  ui.toast.textContent = message;
  ui.toast.classList.add("show");
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => ui.toast.classList.remove("show"), 2600);
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("./sw.js").catch(() => {
    // The app still works without offline caching.
  });
}

function bindEvents() {
  ui.analyzeBtn.addEventListener("click", analyzeResume);
  ui.optimizeBtn.addEventListener("click", optimizeResume);
  ui.saveBtn.addEventListener("click", () => saveState(true));
  ui.clearBtn.addEventListener("click", clearState);
  ui.loadSampleBtn.addEventListener("click", loadSample);
  ui.printBtn.addEventListener("click", downloadResumePdf);
  ui.copyResumeBtn.addEventListener("click", copyResume);
  ui.changeReview.addEventListener("click", handleChangeReviewClick);
  ui.resumeFile.addEventListener("change", (event) => {
    handleFileUpload(event, fields.resumeText, ui.resumeFileStatus, "Resume");
  });
  ui.jobFile.addEventListener("change", (event) => {
    handleFileUpload(event, fields.jobText, ui.jobFileStatus, "Job description");
  });
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => switchTab(tab.dataset.tab));
  });

  Object.values(fields).forEach((field) => {
    field.addEventListener("change", () => saveState(false));
  });
  fields.pageTarget.addEventListener("change", syncResumePreviewDensity);
}

document.addEventListener("DOMContentLoaded", () => {
  bindEvents();
  loadState();
  resetOutputs();
  registerServiceWorker();
  if (window.lucide) window.lucide.createIcons();
});
