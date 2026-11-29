const mongoose = require("mongoose");

const staffSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    role: { type: String, trim: true, maxlength: 80 },
    program: { type: String, trim: true, maxlength: 40 },
    phone: { type: String, trim: true, maxlength: 40 },
    email: { type: String, trim: true, lowercase: true, maxlength: 200 },
    startDate: { type: Date },
    qualifications: { type: String, trim: true, maxlength: 500 },
    active: { type: Boolean, default: true },
    notes: { type: String, trim: true, maxlength: 2000 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Staff", staffSchema);
