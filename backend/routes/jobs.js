// routes/jobs.js
const router = require("express").Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const db = require("../db");
const { parseResume } = require("../services/fileParser");
const { parseJobDescription } = require("../services/jdParser");
const { rebuildResume } = require("../services/aiAgent");
const { generatePdf, generateDocx } = require("../services/documentGenerator");

// Hardcoded demo user — we will replace with real auth later
const DEMO_USER = { id: 1, name: "Demo User", email: "demo@resumeai.com" };

// ─── Multer config ────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, "../uploads")),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, unique + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [".pdf", ".docx"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowed.includes(ext))
      return cb(new Error("Only PDF and DOCX allowed"));
    cb(null, true);
  },
});

// ─── POST /api/jobs/create ────────────────────────────
router.post("/create", upload.single("resume"), async (req, res) => {
  const user = DEMO_USER;

  if (!req.file)
    return res.status(400).json({ message: "Resume file required" });

  const { jd_text, jd_url } = req.body;
  if (!jd_text && !jd_url)
    return res.status(400).json({ message: "Job description required" });

  const conn = await db.getConnection();
  try {
    // 1. Save resume record
    const [resumeResult] = await conn.query(
      `INSERT INTO resumes (user_id, original_filename, file_path, file_type, upload_time)
       VALUES (?, ?, ?, ?, NOW())`,
      [
        user.id,
        req.file.originalname,
        req.file.path,
        path.extname(req.file.originalname).replace(".", "").toLowerCase(),
      ],
    );
    const resumeId = resumeResult.insertId;
    console.log("Resume saved with ID:", resumeId);

    // 2. Save job description record
    const [jdResult] = await conn.query(
      `INSERT INTO job_descriptions (user_id, jd_text, jd_url, created_at)
       VALUES (?, ?, ?, NOW())`,
      [user.id, jd_text || null, jd_url || null],
    );
    const jdId = jdResult.insertId;
    console.log("JD saved with ID:", jdId);

    // 3. Create rebuild job
    const [jobResult] = await conn.query(
      `INSERT INTO rebuild_jobs (user_id, resume_id, jd_id, status, created_at)
       VALUES (?, ?, ?, 'processing', NOW())`,
      [user.id, resumeId, jdId],
    );
    const jobId = jobResult.insertId;
    console.log("Job created with ID:", jobId);

    conn.release();

    // Return job ID immediately
    res.status(202).json({ job_id: jobId, message: "Processing started" });

    // Process async
    processJob(
      jobId,
      req.file.path,
      jd_text,
      jd_url,
      user.id,
      resumeId,
      jdId,
    ).catch((err) => {
      console.error(`Job ${jobId} failed:`, err.message);
      db.query(
        "UPDATE rebuild_jobs SET status = 'failed', error_message = ? WHERE id = ?",
        [err.message, jobId],
      );
    });
  } catch (err) {
    conn.release();
    console.error("Create job error:", err.message);
    res.status(500).json({ message: err.message });
  }
});

// ─── Async job processor ──────────────────────────────
async function processJob(
  jobId,
  filePath,
  jdText,
  jdUrl,
  userId,
  resumeId,
  jdId,
) {
  console.log("Processing job:", jobId);

  // Step 1: Parse resume
  console.log("Parsing resume...");
  const parsedResume = await parseResume(filePath);
  await db.query("UPDATE resumes SET parsed_text = ? WHERE id = ?", [
    parsedResume.text,
    resumeId,
  ]);
  console.log("Resume parsed, length:", parsedResume.text.length);

  // Step 2: Parse JD
  console.log("Parsing JD...");
  const parsedJd = await parseJobDescription(jdText, jdUrl);
  await db.query(
    "UPDATE job_descriptions SET parsed_keywords = ? WHERE id = ?",
    [JSON.stringify(parsedJd.keywords), jdId],
  );
  console.log("JD parsed, keywords:", parsedJd.keywords);

  // Step 3: AI rebuild
  console.log("Calling AI...");
  const result = await rebuildResume(parsedResume, parsedJd);
  console.log("AI done, ATS score:", result.atsScore);

  // Step 4: Save result
  await db.query(
    `UPDATE rebuild_jobs
   SET status = 'completed',
       rebuilt_resume_text = ?,
       ats_score = ?,
       completed_at = NOW()
   WHERE id = ?`,
    [result.rebuiltText, result.atsScore || null, jobId],
  );
  console.log("Job completed:", jobId);
}

// ─── GET /api/jobs ────────────────────────────────────
router.get("/", async (req, res) => {
  const user = DEMO_USER;
  try {
    const [jobs] = await db.query(
      `SELECT rj.id, rj.status, rj.ats_score, rj.created_at, rj.completed_at,
              r.original_filename
       FROM rebuild_jobs rj
       JOIN resumes r ON r.id = rj.resume_id
       WHERE rj.user_id = ?
       ORDER BY rj.created_at DESC
       LIMIT 50`,
      [user.id],
    );
    res.json({ jobs });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// ─── GET /api/jobs/:id ────────────────────────────────
router.get("/:id", async (req, res) => {
  const user = DEMO_USER;
  try {
    const [rows] = await db.query(
      `SELECT rj.*, r.original_filename, r.parsed_text AS parsed_resume_text
       FROM rebuild_jobs rj
       JOIN resumes r ON r.id = rj.resume_id
       WHERE rj.id = ? AND rj.user_id = ?`,
      [req.params.id, user.id],
    );
    if (!rows.length) return res.status(404).json({ message: "Job not found" });
    res.json({ job: rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// ─── GET /api/jobs/:id/download ──────────────────────
router.get("/:id/download", async (req, res) => {
  const user = DEMO_USER;
  const format = req.query.format === "docx" ? "docx" : "pdf";
  try {
    const [rows] = await db.query(
      `SELECT rebuilt_resume_text FROM rebuild_jobs
       WHERE id = ? AND user_id = ? AND status = 'completed'`,
      [req.params.id, user.id],
    );
    if (!rows.length)
      return res
        .status(404)
        .json({ message: "Job not found or not completed" });

    const text = rows[0].rebuilt_resume_text;

    if (format === "pdf") {
      const buffer = await generatePdf(text);
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        "attachment; filename=rebuilt_resume.pdf",
      );
      return res.send(buffer);
    } else {
      const buffer = await generateDocx(text);
      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      );
      res.setHeader(
        "Content-Disposition",
        "attachment; filename=rebuilt_resume.docx",
      );
      return res.send(buffer);
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// ─── DELETE /api/jobs/:id ─────────────────────────────
router.delete("/:id", async (req, res) => {
  const user = DEMO_USER;
  try {
    await db.query("DELETE FROM rebuild_jobs WHERE id = ? AND user_id = ?", [
      req.params.id,
      user.id,
    ]);
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
