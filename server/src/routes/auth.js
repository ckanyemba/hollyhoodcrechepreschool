const express = require("express");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const Learner = require("../models/Learner");
const { rateLimit } = require("../middleware/rateLimit");

const router = express.Router();
const googleClient = new OAuth2Client();

function adminEmails() {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

// Sign-in route: verify the Google ID token, check the email is allowed, issue a session for the role.
function signIn(role, isAllowed, refusal) {
  return async (req, res, next) => {
    const { credential } = req.body || {};
    if (!credential) return res.status(400).json({ error: "Missing Google credential" });

    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: process.env.GOOGLE_CLIENT_ID });
      payload = ticket.getPayload();
    } catch (err) {
      console.error("Google sign-in failed:", err.message);
      return res.status(401).json({ error: "Google sign-in failed" });
    }

    try {
      const email = payload.email?.toLowerCase();
      if (!email || !payload.email_verified || !(await isAllowed(email))) return res.status(403).json({ error: refusal });
      const profile = { email, name: payload.name, picture: payload.picture };
      const token = jwt.sign({ role, ...profile }, process.env.JWT_SECRET, { expiresIn: "8h" });
      res.json({ token, [role]: profile });
    } catch (err) {
      next(err);
    }
  };
}

// Public sign-in config. A Google OAuth client ID is public by design
// (it appears in every Google sign-in button); this keeps it out of the client's env vars.
router.get("/config", (_req, res) => {
  res.json({ googleClientId: process.env.GOOGLE_CLIENT_ID || null });
});

// Staff: only addresses listed in ADMIN_EMAILS.
router.post("/google", signIn("admin", async (email) => adminEmails().includes(email), "This Google account is not an admin."));

// Parents: the Google email must be the guardian email on a current or waiting-list learner.
router.post(
  "/parent/google",
  rateLimit({ windowMs: 10 * 60 * 1000, max: 20 }),
  signIn(
    "parent",
    async (email) => Boolean(await Learner.exists({ guardianEmail: email, status: { $ne: "left" } })),
    "We couldn't find a child linked to this email address. Please ask the school to add it to your child's record."
  )
);

module.exports = router;
