const mongoose = require("mongoose");
const { DEFAULT_SETTINGS } = require("../lib/constants");

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "main", unique: true },
    programs: [
      {
        _id: false,
        program: { type: String, required: true },
        capacity: { type: Number, min: 0, default: 0 },
        monthlyFee: { type: Number, min: 0, default: 0 },
      },
    ],
    currency: { type: String, default: "R" },
    // Website text overrides edited in Admin → Settings (validated by lib/siteContent.js)
    site: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

settingsSchema.statics.load = async function () {
  return (await this.findOne({ key: "main" })) || (await this.create({ key: "main", ...DEFAULT_SETTINGS }));
};

module.exports = mongoose.model("Settings", settingsSchema);
