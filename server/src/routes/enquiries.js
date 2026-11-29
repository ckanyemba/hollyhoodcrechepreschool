const express = require("express");
const Enquiry = require("../models/Enquiry");
const { rateLimit } = require("../middleware/rateLimit");

const router = express.Router();

// Public: parents submit an enrolment or contact enquiry.
router.post("/", rateLimit({ windowMs: 10 * 60 * 1000, max: 5 }), async (req, res, next) => {
  try {
    const b = req.body || {};

    // Honeypot field: real users never fill this in.
    if (b.website) return res.status(201).json({ ok: true });

    const enquiry = await Enquiry.create({
      type: b.type === "contact" ? "contact" : "enrolment",
      parentName: b.parentName,
      email: b.email,
      phone: b.phone,
      childName: b.childName,
      childDob: b.childDob || undefined,
      program: b.program || undefined,
      startDate: b.startDate || undefined,
      message: b.message,
    });
    res.status(201).json({ ok: true, id: enquiry._id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
