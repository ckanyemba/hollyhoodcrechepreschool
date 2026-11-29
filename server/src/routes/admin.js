const express = require("express");
const mongoose = require("mongoose");
const Enquiry = require("../models/Enquiry");
const Learner = require("../models/Learner");
const Staff = require("../models/Staff");
const Payment = require("../models/Payment");
const Attendance = require("../models/Attendance");
const Media = require("../models/Media");
const Settings = require("../models/Settings");
const Notice = require("../models/Notice");
const { requireAdmin } = require("../middleware/requireAdmin");
const { crudRouter } = require("../lib/crud");
const { buildAnalytics } = require("../lib/analytics");
const cld = require("../lib/cloudinary");
const { sanitizeSite } = require("../lib/siteContent");

const router = express.Router();
router.use(requireAdmin);

router.get("/me", (req, res) => res.json({ admin: req.admin }));

router.get("/analytics", async (_req, res, next) => {
  try {
    res.json(await buildAnalytics());
  } catch (err) {
    next(err);
  }
});

// ---------- Enquiries ----------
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

// ---------- Learners, staff, payments ----------
router.use(
  "/learners",
  crudRouter(Learner, {
    fields: ["firstName", "lastName", "dob", "gender", "program", "status", "enrolledOn", "leftOn", "monthlyFee", "guardianName", "guardianPhone", "guardianEmail", "address", "medicalNotes", "notes", "enquiry"],
    searchFields: ["firstName", "lastName", "guardianName", "guardianPhone", "guardianEmail"],
    filters: ["program", "status"],
    sort: { firstName: 1, lastName: 1 },
  })
);

router.use(
  "/staff",
  crudRouter(Staff, {
    fields: ["name", "role", "program", "phone", "email", "startDate", "qualifications", "active", "notes"],
    searchFields: ["name", "role", "phone", "email"],
    filters: ["active"],
    sort: { active: -1, name: 1 },
  })
);

router.use(
  "/payments",
  crudRouter(Payment, {
    fields: ["learner", "amount", "period", "paidOn", "method", "reference", "notes"],
    searchFields: ["reference"],
    filters: ["learner", "period", "method"],
    sort: { paidOn: -1 },
    populate: { path: "learner", select: "firstName lastName program monthlyFee" },
  })
);

// Announcements shown in the parent portal
router.use("/notices", crudRouter(Notice, { fields: ["title", "body", "audience"], sort: { createdAt: -1 } }));

// Staff have read the changes a parent made.
router.post("/learners/:id/seen", validId, async (req, res, next) => {
  try {
    await Learner.findByIdAndUpdate(req.params.id, { $unset: { parentUpdatedAt: 1, parentUpdatedFields: 1 } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ---------- Attendance ----------
router.get("/attendance", async (req, res, next) => {
  try {
    const date = String(req.query.date || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ error: "date must be YYYY-MM-DD" });
    const records = await Attendance.find({ date }).lean();
    res.json({ date, records: Object.fromEntries(records.map((r) => [String(r.learner), r.present])) });
  } catch (err) {
    next(err);
  }
});

router.put("/attendance", async (req, res, next) => {
  try {
    const { date, records } = req.body || {};
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) return res.status(400).json({ error: "date must be YYYY-MM-DD" });
    const entries = Object.entries(records || {}).filter(([id, v]) => mongoose.isValidObjectId(id) && typeof v === "boolean");
    if (entries.length) {
      await Attendance.bulkWrite(
        entries.map(([learner, present]) => ({
          updateOne: { filter: { date, learner }, update: { $set: { present } }, upsert: true },
        }))
      );
    }
    res.json({ ok: true, saved: entries.length });
  } catch (err) {
    next(err);
  }
});

// ---------- Settings ----------
router.get("/settings", async (_req, res, next) => {
  try {
    res.json(await Settings.load());
  } catch (err) {
    next(err);
  }
});

router.put("/settings", async (req, res, next) => {
  try {
    const s = await Settings.load();
    if (Array.isArray(req.body?.programs)) s.programs = req.body.programs;
    if (req.body?.currency) s.currency = req.body.currency;
    if (req.body?.site && typeof req.body.site === "object") {
      s.site = sanitizeSite(req.body.site);
      s.markModified("site");
    }
    await s.save();
    res.json(s);
  } catch (err) {
    next(err);
  }
});

// ---------- Media (Cloudinary) ----------
router.get("/media", async (_req, res, next) => {
  try {
    res.json({ items: await Media.find().sort({ featured: -1, createdAt: -1 }).lean(), cloudinary: cld.configured() });
  } catch (err) {
    next(err);
  }
});

// Signature for a direct browser -> Cloudinary upload (the file never passes through this server).
router.post("/media/sign", (_req, res, next) => {
  try {
    const cloudinary = cld.client();
    const timestamp = Math.round(Date.now() / 1000);
    const folder = `${cld.FOLDER}/gallery`;
    const signature = cloudinary.utils.api_sign_request({ timestamp, folder }, process.env.CLOUDINARY_API_SECRET);
    res.json({ timestamp, folder, signature, apiKey: process.env.CLOUDINARY_API_KEY, cloudName: process.env.CLOUDINARY_CLOUD_NAME });
  } catch (err) {
    next(err);
  }
});

// Record an upload. We re-read the asset from Cloudinary so the client can't register arbitrary URLs.
router.post("/media", async (req, res, next) => {
  try {
    const { publicId, resourceType, caption, category } = req.body || {};
    if (!publicId || !String(publicId).startsWith(`${cld.FOLDER}/`)) return res.status(400).json({ error: "Invalid upload" });
    const asset = await cld.client().api.resource(publicId, { resource_type: resourceType === "video" ? "video" : "image" });
    const doc = await Media.findOneAndUpdate(
      { publicId },
      { $set: { ...cld.toMedia(asset), caption, category: category || "Everyday" } },
      { upsert: true, new: true, runValidators: true }
    );
    res.status(201).json(doc);
  } catch (err) {
    next(err);
  }
});

router.patch("/media/:id", validId, async (req, res, next) => {
  try {
    const allowed = ["caption", "category", "visible", "featured", "takenAt"];
    const update = Object.fromEntries(allowed.filter((k) => k in (req.body || {})).map((k) => [k, req.body[k]]));
    const doc = await Media.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!doc) return res.status(404).json({ error: "Not found" });
    res.json(doc);
  } catch (err) {
    next(err);
  }
});

router.delete("/media/:id", validId, async (req, res, next) => {
  try {
    const doc = await Media.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: "Not found" });
    if (cld.configured()) await cld.client().uploader.destroy(doc.publicId, { resource_type: doc.resourceType });
    await doc.deleteOne();
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
