const jwt = require("jsonwebtoken");

// Session tokens carry a role. A parent token must never pass an admin check, and vice versa.
function requireRole(role) {
  return (req, res, next) => {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: "Not signed in" });
    try {
      const session = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
      if (session.role !== role) return res.status(401).json({ error: "Please sign in again." });
      req[role] = session;
      next();
    } catch {
      res.status(401).json({ error: "Session expired. Please sign in again." });
    }
  };
}

module.exports = { requireAdmin: requireRole("admin"), requireParent: requireRole("parent") };
