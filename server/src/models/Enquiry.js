const mongoose = require("mongoose");
const { PROGRAMS } = require("../lib/constants");

const STATUSES = ["new", "contacted", "tour_booked", "enrolled", "waitlist", "closed"];

const noteSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true, maxlength: 2000 },
    author: { type: String, required: true },
  },
  { timestamps: true }
);

const enquirySchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["enrolment", "contact"], default: "enrolment" },
    parentName: { type: String, required: true, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 200,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Invalid email"],
    },
    phone: { type: String, trim: true, maxlength: 40 },
    childName: { type: String, trim: true, maxlength: 120 },
    childDob: { type: Date },
    program: { type: String, enum: PROGRAMS, default: "unsure" },
    startDate: { type: Date },
    message: { type: String, trim: true, maxlength: 3000 },
    status: { type: String, enum: STATUSES, default: "new", index: true },
    notes: [noteSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Enquiry", enquirySchema);
module.exports.PROGRAMS = PROGRAMS;
module.exports.STATUSES = STATUSES;
