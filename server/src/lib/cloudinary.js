const { v2: cloudinary } = require("cloudinary");

const FOLDER = process.env.CLOUDINARY_FOLDER || "hollywood-star";

function configured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET
  );
}

function client() {
  if (!configured()) throw new Error("Cloudinary is not configured (CLOUDINARY_* env vars missing)");
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
}

// Turn a Cloudinary upload result into fields for the Media model.
function toMedia(r) {
  return {
    publicId: r.public_id,
    resourceType: r.resource_type === "video" ? "video" : "image",
    url: r.secure_url,
    width: r.width,
    height: r.height,
    format: r.format,
    bytes: r.bytes,
    duration: r.duration,
  };
}

module.exports = { client, configured, toMedia, FOLDER };
