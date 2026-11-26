const express = require("express");
const Settings = require("../models/Settings");

const router = express.Router();

// Public: the website text overrides saved in Admin → Settings (all of it is shown on the public site).
router.get("/", async (_req, res, next) => {
  try {
    const s = await Settings.findOne({ key: "main" }).select("site").lean();
    res.set("Cache-Control", "public, max-age=60");
    res.json({ site: s?.site || {} });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
