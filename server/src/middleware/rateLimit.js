// Small in-memory rate limiter. On serverless each instance has its own memory,
// so this is a speed bump against spam rather than a hard guarantee.
function rateLimit({ windowMs, max }) {
  const hits = new Map();
  let lastSweep = Date.now();

  return (req, res, next) => {
    const now = Date.now();
    // Forget visitors whose window has passed, so memory doesn't grow forever on a long-running server.
    if (now - lastSweep > windowMs) {
      for (const [key, entry] of hits) if (now - entry.start > windowMs) hits.delete(key);
      lastSweep = now;
    }

    const key = req.headers["x-forwarded-for"]?.split(",")[0].trim() || req.ip;
    const entry = hits.get(key);
    if (!entry || now - entry.start > windowMs) {
      hits.set(key, { start: now, count: 1 });
      return next();
    }
    entry.count += 1;
    if (entry.count > max) {
      return res.status(429).json({ error: "Too many submissions. Please try again later." });
    }
    next();
  };
}

module.exports = { rateLimit };
