const mongoose = require("mongoose");
const { PROGRAMS } = require("../lib/constants");

const learnerSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true, maxlength: 80 },
    lastName: { type: String, required: true, trim: true, maxlength: 80 },
    dob: { type: Date },
    gender: { type: String, enum: ["girl", "boy", "other", ""], default: "" },
    program: { type: String, enum: PROGRAMS, required: true },
    status: { type: String, enum: ["active", "waitlist", "left"], default: "active", index: true },
    enrolledOn: { type: Date, default: Date.now },
    leftOn: { type: Date },
    monthlyFee: { type: Number, min: 0, default: 0 },
    guardianName: { type: String, trim: true, maxlength: 120 },
    guardianPhone: { type: String, trim: true, maxlength: 40 },
    guardianEmail: { type: String, trim: true, lowercase: true, maxlength: 200 },
    address: { type: String, trim: true, maxlength: 300 },
    medicalNotes: { type: String, trim: true, maxlength: 2000 },
    notes: { type: String, trim: true, maxlength: 2000 },
    enquiry: { type: mongoose.Schema.Types.ObjectId, ref: "Enquiry" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Learner", learnerSchema);
