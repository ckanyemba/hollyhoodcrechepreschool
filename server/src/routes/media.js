const express = require("express");
const Media = require("../models/Media");

const router = express.Router();

// Public gallery: only items marked visible.
router.get("/", async (req, res, next) => {
  try {
    const filter = { visible: true };
    if (req.query.featured === "true") filter.featured = true;
    const items = await Media.find(filter)
      .sort({ featured: -1, takenAt: -1, createdAt: -1 })
      .limit(Math.min(200, parseInt(req.query.limit, 10) || 200))
      .select("publicId resourceType url width height caption category featured")
      .lean();
    res.set("Cache-Control", "public, max-age=60");
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
