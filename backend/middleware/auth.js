const router  = require("express").Router();
const bcrypt  = require("bcryptjs");
const jwt     = require("jsonwebtoken");
const db      = require("../db");

require("dotenv").config();

const JWT_SECRET  = process.env.JWT_SECRET  || "change_me";
const JWT_EXPIRES = process.env.JWT_EXPIRES || "7d";

// POST /api/auth/register
router.post("/register", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ message: "All fields required" });

  try {
    const [existing] = await db.query(
      "SELECT id FROM users WHERE email = ?", [email]
    );
    if (existing.length > 0)
      return res.status(409).json({ message: "Email already registered" });

    const hash = await bcrypt.hash(password, 12);
    const [result] = await db.query(
      "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
      [name, email, hash]
    );

    const user  = { id: result.insertId, name, email };
    const token = jwt.sign(user, JWT_SECRET, { expiresIn: JWT_EXPIRES });
    console.log("New user registered:", email);
    res.status(201).json({ token, user });
  } catch (err) {
    console.error("Register error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ message: "Email and password required" });

  try {
    const [rows] = await db.query(
      "SELECT * FROM users WHERE email = ?", [email]
    );
    if (!rows.length)
      return res.status(401).json({ message: "Invalid credentials" });

    const user  = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid)
      return res.status(401).json({ message: "Invalid credentials" });

    await db.query(
      "UPDATE users SET last_login = NOW() WHERE id = ?", [user.id]
    );

    const payload = { id: user.id, name: user.name, email: user.email };
    const token   = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES });
    console.log("User logged in:", email);
    res.json({ token, user: payload });
  } catch (err) {
    console.error("Login error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;