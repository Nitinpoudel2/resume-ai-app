require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const authRoutes     = require("./routes/auth");      // register/login routes
const authMiddleware = require("./middleware/auth");   // JWT verification
const jobRoutes      = require("./routes/jobs");
const analyzeRoutes  = require("./routes/analyze");
const db             = require("./db");

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:3000" }));
app.use(express.json());

// Ensure uploads dir exists
const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

app.use("/api/auth",    authRoutes);
app.use("/api/jobs",    authMiddleware, jobRoutes);
app.use("/api/analyze", authMiddleware, analyzeRoutes);

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));