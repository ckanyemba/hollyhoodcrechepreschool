const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    learner: { type: mongoose.Schema.Types.ObjectId, ref: "Learner", required: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    // The month this payment covers, e.g. "2026-11"
    period: { type: String, required: true, match: /^\d{4}-\d{2}$/, index: true },
    paidOn: { type: Date, default: Date.now },
    method: { type: String, enum: ["cash", "eft", "card", "other"], default: "eft" },
    reference: { type: String, trim: true, maxlength: 120 },
    notes: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Payment", paymentSchema);
