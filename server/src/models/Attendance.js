const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
  {
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    learner: { type: mongoose.Schema.Types.ObjectId, ref: "Learner", required: true },
    present: { type: Boolean, required: true },
  },
  { timestamps: true }
);
attendanceSchema.index({ date: 1, learner: 1 }, { unique: true });

module.exports = mongoose.model("Attendance", attendanceSchema);
