// services/jdParser.js
// Parses job descriptions from text or by scraping a URL

const axios = require("axios");

async function parseJobDescription(jdText, jdUrl) {
  let rawText = jdText || "";

  // If URL is given, scrape the page text
  if (!rawText && jdUrl) {
    rawText = await scrapeUrl(jdUrl);
  }

  if (!rawText) throw new Error("No job description content available");

  // Basic keyword extraction (the AI agent does deeper analysis)
  const keywords = extractKeywords(rawText);

  return {
    rawText,
    keywords,
  };
}

async function scrapeUrl(url) {
  try {
    const res = await axios.get(url, {
      timeout: 10000,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; ResumeAI/1.0)",
      },
    });
    // Strip HTML tags naively
    const text = res.data
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return text.substring(0, 8000); // Limit to 8k chars
  } catch (err) {
    throw new Error("Failed to fetch job description URL: " + err.message);
  }
}

function extractKeywords(text) {
  // Simple heuristic: grab capitalized multi-word phrases & common tech terms
  const techPattern =
    /\b(JavaScript|TypeScript|Python|Java|React|Node\.js|SQL|AWS|Docker|Kubernetes|REST|GraphQL|Machine Learning|AI|DevOps|CI\/CD|PostgreSQL|MongoDB|Redis|Git|Agile|Scrum|JIRA|Linux|API|cloud|microservices)\b/gi;
  const found = text.match(techPattern) || [];
  return [...new Set(found.map(k => k.toLowerCase()))];
}

module.exports = { parseJobDescription };
