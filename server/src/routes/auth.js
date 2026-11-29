const express = require("express");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");

const router = express.Router();
const googleClient = new OAuth2Client();

function adminEmails() {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

// Public sign-in config for the admin page. A Google OAuth client ID is public by design
// (it appears in every Google sign-in button); this keeps it out of the client's env vars.
router.get("/config", (_req, res) => {
  res.json({ googleClientId: process.env.GOOGLE_CLIENT_ID || null });
});

// Exchange a Google ID token (from Google Identity Services on the client) for an admin session token.
router.post("/google", async (req, res) => {
  const { credential } = req.body || {};
  if (!credential) return res.status(400).json({ error: "Missing Google credential" });

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    const email = payload.email?.toLowerCase();

    if (!payload.email_verified || !adminEmails().includes(email)) {
      return res.status(403).json({ error: "This Google account is not an admin." });
    }

    const token = jwt.sign({ email, name: payload.name, picture: payload.picture }, process.env.JWT_SECRET, {
      expiresIn: "8h",
    });
    res.json({ token, admin: { email, name: payload.name, picture: payload.picture } });
  } catch (err) {
    console.error("Google sign-in failed:", err.message);
    res.status(401).json({ error: "Google sign-in failed" });
  }
});

module.exports = router;
