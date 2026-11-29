// Upload the photos and videos in the Data folder to Cloudinary and register them in MongoDB.
//
//   cd server
//   node --env-file=.env scripts/upload-media.js            # defaults to ../Data
//   node --env-file=.env scripts/upload-media.js "D:\Photos"
//
// Safe to re-run: files already on Cloudinary are skipped (same public id).
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const cld = require("../src/lib/cloudinary");
const Media = require("../src/models/Media");

const IMAGE = /\.(jpe?g|png|webp|gif|heic)$/i;
const VIDEO = /\.(mp4|mov|m4v|webm|3gp)$/i;

// "WhatsApp Image 2026-11-26 at 12.13.03 (1).jpeg" -> "img-2026-11-26-121303-1"
function publicIdFor(file) {
  const base = path.parse(file).name;
  const m = base.match(/(\d{4}-\d{2}-\d{2}) at (\d{2})\.(\d{2})\.(\d{2})(?: \((\d+)\))?/);
  const kind = VIDEO.test(file) ? "vid" : "img";
  if (m) return `${kind}-${m[1]}-${m[2]}${m[3]}${m[4]}${m[5] ? `-${m[5]}` : ""}`;
  return base.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function takenAtFor(file) {
  const m = file.match(/(\d{4})-(\d{2})-(\d{2}) at (\d{2})\.(\d{2})\.(\d{2})/);
  return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : undefined;
}

async function main() {
  const dir = path.resolve(process.argv[2] || path.join(__dirname, "..", "..", "Data"));
  const cloudinary = cld.client();
  const files = fs.readdirSync(dir).filter((f) => IMAGE.test(f) || VIDEO.test(f)).sort();
  console.log(`Found ${files.length} files in ${dir}`);

  const useDb = Boolean(process.env.MONGODB_URI);
  if (useDb) await mongoose.connect(process.env.MONGODB_URI);
  else console.warn("MONGODB_URI not set: uploading to Cloudinary only, not adding to the gallery database.");

  let uploaded = 0;
  let skipped = 0;
  let failed = 0;
  for (const [i, file] of files.entries()) {
    const isLogo = /^logo\./i.test(file);
    const isVideo = VIDEO.test(file);
    const folder = `${cld.FOLDER}/${isLogo ? "brand" : "gallery"}`;
    const publicId = `${folder}/${isLogo ? "logo" : publicIdFor(file)}`;
    const resource_type = isVideo ? "video" : "image";
    const label = `[${i + 1}/${files.length}] ${file}`;
    try {
      let result;
      try {
        result = await cloudinary.api.resource(publicId, { resource_type });
        skipped++;
        console.log(`${label}: already uploaded`);
      } catch (e) {
        if (e.error?.http_code !== 404 && e.http_code !== 404) throw e;
        const opts = { public_id: publicId, resource_type, overwrite: false };
        result = isVideo
          ? // upload_large does not return a promise of the final result; wait for its callback instead.
            await new Promise((resolve, reject) =>
              cloudinary.uploader.upload_large(path.join(dir, file), { ...opts, chunk_size: 6_000_000 }, (err, res) => (err ? reject(err) : resolve(res)))
            )
          : await cloudinary.uploader.upload(path.join(dir, file), opts);
        uploaded++;
        console.log(`${label}: uploaded -> ${result?.secure_url}`);
      }
      if (!result?.public_id || !result?.secure_url) throw new Error("Cloudinary returned no asset details");
      if (useDb && !isLogo) {
        await Media.updateOne(
          { publicId: result.public_id },
          { $set: cld.toMedia(result), $setOnInsert: { takenAt: takenAtFor(file), category: isVideo ? "Videos" : "Everyday" } },
          { upsert: true }
        );
      }
    } catch (err) {
      failed++;
      console.error(`${label}: FAILED - ${err.message || err.error?.message || err}`);
    }
  }

  console.log(`\nDone. Uploaded ${uploaded}, already there ${skipped}, failed ${failed}.`);
  if (useDb) await mongoose.disconnect();
  if (failed) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
