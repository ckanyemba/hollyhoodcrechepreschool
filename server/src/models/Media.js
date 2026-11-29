const mongoose = require("mongoose");

const mediaSchema = new mongoose.Schema(
  {
    publicId: { type: String, required: true, unique: true },
    resourceType: { type: String, enum: ["image", "video"], required: true },
    url: { type: String, required: true },
    width: Number,
    height: Number,
    format: String,
    bytes: Number,
    duration: Number,
    caption: { type: String, trim: true, maxlength: 300 },
    category: { type: String, trim: true, maxlength: 60, default: "Everyday" },
    visible: { type: Boolean, default: true },
    featured: { type: Boolean, default: false },
    takenAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Media", mediaSchema);
