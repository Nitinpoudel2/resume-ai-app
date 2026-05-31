require("dotenv").config();
const Anthropic = require("@anthropic-ai/sdk");

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

async function rebuildResume(parsedResume, parsedJd) {
  const systemPrompt = `You are an expert resume writer and ATS optimization specialist.
Your task is to rewrite and tailor a candidate's resume to match a specific job description.

Rules:
1. Never fabricate experience, skills, or credentials.
2. Reorder sections to highlight the most relevant experience first.
3. Incorporate ATS keywords from the job description naturally.
4. Use strong action verbs aligned to the job tone.
5. Preserve all factual info: company names, dates, degrees, titles.
6. Return ONLY a valid JSON object, no markdown, no explanation.

Return this exact JSON structure:
{
  "contact": {
    "name": "",
    "email": "",
    "phone": "",
    "location": "",
    "linkedin": "",
    "website": ""
  },
  "summary": "",
  "experience": [
    {
      "company": "",
      "title": "",
      "start": "",
      "end": "",
      "current": false,
      "bullets": [""]
    }
  ],
  "education": [
    {
      "school": "",
      "degree": "",
      "field": "",
      "start": "",
      "end": "",
      "gpa": ""
    }
  ],
  "skills": [""],
  "additional": "",
  "ats_score": 0
}`;

  const userMessage = `
=== ORIGINAL RESUME ===
${parsedResume.text}

=== JOB DESCRIPTION ===
${parsedJd.rawText}

=== KEYWORDS TO INCLUDE ===
${parsedJd.keywords.join(", ")}

Rebuild this resume to maximize ATS match. Return ONLY the JSON object.`;

  const response = await client.messages.create({
    model: "claude-sonnet-4-5",
    max_tokens: 4096,
    system: systemPrompt,
    messages: [{ role: "user", content: userMessage }],
  });

  let raw = response.content[0].text.trim();
  raw = raw.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "").trim();

  const data = JSON.parse(raw);

  return {
    rebuiltText: JSON.stringify(data),
    rebuiltJson: data,
    atsScore: data.ats_score || null,
  };
}

module.exports = { rebuildResume };