// services/fileParser.js
// Extracts text from uploaded PDF or DOCX resumes

const path = require("path");
const fs = require("fs");

async function parseResume(filePath) {
  const ext = path.extname(filePath).toLowerCase();

  if (ext === ".pdf") {
    return parsePdf(filePath);
  } else if (ext === ".docx") {
    return parseDocx(filePath);
  } else {
    throw new Error("Unsupported file format: " + ext);
  }
}

async function parsePdf(filePath) {
  const pdfParse = require("pdf-parse");
  const buffer = fs.readFileSync(filePath);
  const data = await pdfParse(buffer);
  return {
    text: data.text.trim(),
    pages: data.numpages,
    format: "pdf",
  };
}

async function parseDocx(filePath) {
  const mammoth = require("mammoth");
  const result = await mammoth.extractRawText({ path: filePath });
  return {
    text: result.value.trim(),
    format: "docx",
  };
}

module.exports = { parseResume };
