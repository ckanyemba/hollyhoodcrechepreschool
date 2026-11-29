const mongoose = require("mongoose");

// Announcements from staff, shown to signed-in parents.
const noticeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    body: { type: String, required: true, trim: true, maxlength: 4000 },
    // "all", or a class id to show only to that class's parents
    audience: { type: String, enum: ["all", "babies", "toddlers", "preschool"], default: "all" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Notice", noticeSchema);
