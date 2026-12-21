const express = require("express");
const cors = require("cors");
const { connectDb } = require("./db");
const enquiryRoutes = require("./routes/enquiries");
const authRoutes = require("./routes/auth");
const adminRoutes = require("./routes/admin");
const mediaRoutes = require("./routes/media");
const siteRoutes = require("./routes/site");
const parentRoutes = require("./routes/parent");

const app = express();

const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((o) => o.trim());

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "50kb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true }));

// Make sure Mongo is connected before any data route runs (needed on serverless cold starts).
app.use("/api", async (_req, _res, next) => {
  try {
    await connectDb();
    next();
  } catch (err) {
    next(err);
  }
});

app.use("/api/enquiries", enquiryRoutes);
app.use("/api/media", mediaRoutes);
app.use("/api/site", siteRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/parent", parentRoutes);

app.use((_req, res) => res.status(404).json({ error: "Not found" }));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  // Problems with the request body itself (from express.json): the client's fault, not a server error.
  if (err.type === "entity.too.large") return res.status(413).json({ error: "That's too much text to send in one go. Please shorten it." });
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "The request couldn't be read. Please try again." });

  if (err.name === "ValidationError") {
    return res.status(400).json({ error: `Please check: ${Object.keys(err.errors).join(", ")}` });
  }
  if (err.name === "CastError") return res.status(400).json({ error: `Invalid value for ${err.path}` });
  if (err.code === 11000) return res.status(409).json({ error: "That record already exists." });
  if (err.status === 400) return res.status(400).json({ error: err.message });

  console.error(err);
  if (err.http_code) return res.status(502).json({ error: `Cloudinary: ${err.message}` });
  res.status(500).json({ error: "Something went wrong on our side." });
});

module.exports = app;
