const express = require("express");
const Learner = require("../models/Learner");
const Payment = require("../models/Payment");
const Attendance = require("../models/Attendance");
const Notice = require("../models/Notice");
const Settings = require("../models/Settings");
const { requireParent } = require("../middleware/requireAdmin");
const { owingFor } = require("../lib/fees");

const router = express.Router();
router.use(requireParent);

// Looked up on every request, so removing a guardian email or marking a child as left
// takes away access immediately, even with an unexpired session.
router.use(async (req, res, next) => {
  try {
    res.set("Cache-Control", "no-store");
    req.children = await Learner.find({ guardianEmail: req.parent.email, status: { $ne: "left" } }).sort({ firstName: 1 }).lean();
    if (!req.children.length) return res.status(401).json({ error: "This account is no longer linked to a child." });
    next();
  } catch (err) {
    next(err);
  }
});

// Only the fields a parent should see (the staff "notes" field is never sent).
const publicChild = (c) => ({
  _id: c._id,
  firstName: c.firstName,
  lastName: c.lastName,
  dob: c.dob,
  program: c.program,
  status: c.status,
  enrolledOn: c.enrolledOn,
  monthlyFee: c.monthlyFee,
  guardianName: c.guardianName,
  guardianPhone: c.guardianPhone || "",
  address: c.address || "",
  medicalNotes: c.medicalNotes || "",
});

// A parent can only reach their own children. Same answer for "doesn't exist" and "not yours".
router.param("id", (req, res, next, id) => {
  req.child = req.children.find((c) => String(c._id) === id);
  if (!req.child) return res.status(404).json({ error: "Not found" });
  next();
});

router.get("/me", (req, res) => {
  res.json({ parent: { email: req.parent.email, name: req.parent.name }, children: req.children.map(publicChild) });
});

router.get("/notices", async (req, res, next) => {
  try {
    const classes = req.children.filter((c) => c.status === "active").map((c) => c.program);
    const items = await Notice.find({ audience: { $in: ["all", ...classes] } })
      .sort({ createdAt: -1 })
      .limit(30)
      .select("title body audience createdAt")
      .lean();
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.get("/children/:id/attendance", async (req, res, next) => {
  try {
    const since = new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10);
    const records = await Attendance.find({ learner: req.child._id, date: { $gte: since } })
      .sort({ date: -1 })
      .select("date present -_id")
      .lean();
    const present = records.filter((r) => r.present).length;
    res.json({ records, present, total: records.length, rate: records.length ? Math.round((present / records.length) * 100) : null });
  } catch (err) {
    next(err);
  }
});

router.get("/children/:id/fees", async (req, res, next) => {
  try {
    const [payments, settings] = await Promise.all([
      Payment.find({ learner: req.child._id }).sort({ period: -1, paidOn: -1 }).limit(36).select("amount period paidOn method reference").lean(),
      Settings.load(),
    ]);
    const paid = {};
    payments.forEach((p) => (paid[p.period] = (paid[p.period] || 0) + p.amount));
    const due = req.child.status === "active" ? owingFor(req.child, paid) : { owing: 0, months: [] };
    res.json({ currency: settings.currency, monthlyFee: req.child.monthlyFee || 0, ...due, payments });
  } catch (err) {
    next(err);
  }
});

// Parents may update contact details and medical notes only. Staff are shown what changed.
const EDITABLE = { guardianPhone: 40, address: 300, medicalNotes: 2000 };

router.patch("/children/:id", async (req, res, next) => {
  try {
    const changes = {};
    for (const [field, max] of Object.entries(EDITABLE)) {
      if (typeof req.body?.[field] !== "string") continue;
      const value = req.body[field].trim();
      if (value.length > max) return res.status(400).json({ error: `That entry is too long (max ${max} characters).` });
      if (value !== (req.child[field] || "")) changes[field] = value;
    }
    if (!Object.keys(changes).length) return res.json(publicChild(req.child));
    const updated = await Learner.findByIdAndUpdate(
      req.child._id,
      { $set: { ...changes, parentUpdatedAt: new Date() }, $addToSet: { parentUpdatedFields: { $each: Object.keys(changes) } } },
      { new: true }
    ).lean();
    res.json(publicChild(updated));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
