// routes/analyze.js
// Compares a resume against a job description and returns a match score,
// found/missing keywords, section scores, and improvement suggestions.

const router = require("express").Router();
const multer = require("multer");
const path   = require("path");
const Anthropic = require("@anthropic-ai/sdk");
const { parseResume } = require("../services/fileParser");

require("dotenv").config();

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, path.join(__dirname, "../uploads")),
    filename:    (req, file, cb) => cb(null, `analyze-${Date.now()}${path.extname(file.originalname)}`),
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
});

// POST /api/analyze
router.post("/", upload.single("resume"), async (req, res) => {
  try {
    if (!req.file)         return res.status(400).json({ message: "Resume file required" });
    if (!req.body.jd_text) return res.status(400).json({ message: "Job description required" });

    // 1. Parse resume text
    const parsed = await parseResume(req.file.path);

    // 2. Ask Claude to analyze
    const prompt = `You are an ATS (Applicant Tracking System) expert and resume analyst.

Compare the following resume against the job description and return a JSON analysis.

=== RESUME ===
${parsed.text}

=== JOB DESCRIPTION ===
${req.body.jd_text}

Return ONLY a valid JSON object with this exact structure (no markdown, no explanation):
{
  "overallScore": <number 0-100>,
  "summary": "<2-3 sentence plain English summary of how well the resume matches>",
  "sectionScores": [
    { "section": "Skills",     "score": <0-100> },
    { "section": "Experience", "score": <0-100> },
    { "section": "Education",  "score": <0-100> },
    { "section": "Keywords",   "score": <0-100> },
    { "section": "Tone & Format", "score": <0-100> }
  ],
  "foundKeywords":   ["keyword1", "keyword2", ...],
  "missingKeywords": ["keyword1", "keyword2", ...],
  "suggestions": [
    "Specific actionable suggestion 1",
    "Specific actionable suggestion 2",
    "Specific actionable suggestion 3",
    "Specific actionable suggestion 4",
    "Specific actionable suggestion 5"
  ]
}

Rules:
- foundKeywords: important keywords/skills from the JD that ARE present in the resume
- missingKeywords: important keywords/skills from the JD that are NOT in the resume
- suggestions: specific, actionable improvements (not generic advice)
- overallScore: realistic ATS match percentage
- Return ONLY the JSON, nothing else`;

    const response = await client.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 2048,
      messages: [{ role: "user", content: prompt }],
    });

    let raw = response.content[0].text.trim();

// Strip markdown code fences if present
raw = raw.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "").trim();

const data = JSON.parse(raw);

    res.json(data);

  } catch (err) {
    console.error("Analyze error:", err.message);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
