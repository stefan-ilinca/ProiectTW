import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN = 8;
const BCRYPT_COST = 10;

// The request fields (nume, email, parola) are fixed by the course guide for every
// project, so the automated check can use them; the rest of the API is in English.

function createToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "2h" }
  );
}

// The password hash never leaves the server
function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

// POST /auth/register
router.post("/register", async (req, res) => {
  const name = String(req.body?.nume ?? "").trim();
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.parola ?? "");

  if (!name) return res.status(400).json({ error: "Name is required" });
  if (name.length > 100) {
    return res.status(400).json({ error: "Name can have at most 100 characters" });
  }
  if (!EMAIL_RE.test(email) || email.length > 255) {
    return res.status(400).json({ error: "Invalid email" });
  }
  if (password.length < PASSWORD_MIN) {
    return res
      .status(400)
      .json({ error: `Password must have at least ${PASSWORD_MIN} characters` });
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  try {
    const [result] = await pool.query(
      "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
      [name, email, passwordHash]
    );
    const user = { id: result.insertId, name, email };
    res.status(201).json({ token: createToken(user), user: publicUser(user) });
  } catch (err) {
    // UNIQUE on email: a collision, not a server error
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "An account with this email already exists" });
    }
    throw err;
  }
});

// POST /auth/login
router.post("/login", async (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.parola ?? "");

  const [rows] = await pool.query(
    "SELECT id, name, email, password_hash FROM users WHERE email = ?",
    [email]
  );
  const user = rows[0];
  // The same message for an unknown email and a wrong password,
  // so nobody can find out which accounts exist
  const ok = user ? await bcrypt.compare(password, user.password_hash) : false;
  if (!ok) {
    return res.status(401).json({ error: "Wrong email or password" });
  }
  res.json({ token: createToken(user), user: publicUser(user) });
});

// GET /auth/me (checks the token and returns the current user)
router.get("/me", requireAuth, async (req, res) => {
  const [rows] = await pool.query(
    "SELECT id, name, email FROM users WHERE id = ?",
    [req.user.id]
  );
  if (rows.length === 0) {
    return res.status(401).json({ error: "User no longer exists" });
  }
  res.json(rows[0]);
});

export default router;
