const express = require("express");
const mongoose = require("mongoose");
const Enquiry = require("../models/Enquiry");
const { requireAdmin } = require("../middleware/requireAdmin");

const router = express.Router();
router.use(requireAdmin);

router.get("/me", (req, res) => res.json({ admin: req.admin }));

// Counts per status, for the CRM dashboard.
router.get("/stats", async (_req, res, next) => {
  try {
    const rows = await Enquiry.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]);
    const byStatus = Object.fromEntries(Enquiry.STATUSES.map((s) => [s, 0]));
    rows.forEach((r) => (byStatus[r._id] = r.count));
    res.json({ total: rows.reduce((n, r) => n + r.count, 0), byStatus });
  } catch (err) {
    next(err);
  }
});

router.get("/enquiries", async (req, res, next) => {
  try {
    const { status, program, q } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, parseInt(req.query.limit, 10) || 25);

    const filter = {};
    if (status && Enquiry.STATUSES.includes(status)) filter.status = status;
    if (program && Enquiry.PROGRAMS.includes(program)) filter.program = program;
    if (q) {
      const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ parentName: rx }, { email: rx }, { childName: rx }, { phone: rx }];
    }

    const [items, total] = await Promise.all([
      Enquiry.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Enquiry.countDocuments(filter),
    ]);
    res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (err) {
    next(err);
  }
});

function validId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Not found" });
  next();
}

router.patch("/enquiries/:id", validId, async (req, res, next) => {
  try {
    const { status } = req.body || {};
    if (!Enquiry.STATUSES.includes(status)) return res.status(400).json({ error: "Invalid status" });
    const enquiry = await Enquiry.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!enquiry) return res.status(404).json({ error: "Not found" });
    res.json(enquiry);
  } catch (err) {
    next(err);
  }
});

router.post("/enquiries/:id/notes", validId, async (req, res, next) => {
  try {
    const text = (req.body?.text || "").trim();
    if (!text) return res.status(400).json({ error: "Note cannot be empty" });
    const enquiry = await Enquiry.findByIdAndUpdate(
      req.params.id,
      { $push: { notes: { text, author: req.admin.email } } },
      { new: true, runValidators: true }
    );
    if (!enquiry) return res.status(404).json({ error: "Not found" });
    res.json(enquiry);
  } catch (err) {
    next(err);
  }
});

router.delete("/enquiries/:id", validId, async (req, res, next) => {
  try {
    const deleted = await Enquiry.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Not found" });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
