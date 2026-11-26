// Website text that admins can edit (Admin → Settings). Only overrides are stored; the client
// falls back to its built-in defaults (client/lib/site.js) for anything left blank.

const TEXT = {
  tagline: 120,
  welcome: 300,
  intro: 1200,
  founder: 120,
  phone: 40,
  whatsapp: 40,
  email: 200,
  address1: 200,
  address2: 200,
  mapUrl: 600,
  ecdId: 120,
  npo: 60,
};
const CLASS_IDS = ["babies", "toddlers", "preschool"];
const CLASS_TEXT = { name: 60, ages: 60, summary: 400 };

const clean = (v, max) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

// Keep only known fields, trimmed and length-limited. Blank values are dropped so defaults apply.
function sanitizeSite(input = {}) {
  const out = {};
  for (const [key, max] of Object.entries(TEXT)) {
    const v = clean(input[key], max);
    if (v) out[key] = v;
  }
  if (out.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(out.email)) throw badRequest("Email address doesn't look right.");
  if (out.mapUrl && !/^https:\/\//i.test(out.mapUrl)) throw badRequest("Map link must start with https://");

  if (Array.isArray(input.hours)) {
    const hours = input.hours
      .slice(0, 8)
      .map((h) => ({ days: clean(h?.days, 80), time: clean(h?.time, 60) }))
      .filter((h) => h.days && h.time);
    if (hours.length) out.hours = hours;
  }

  const classes = {};
  for (const id of CLASS_IDS) {
    const c = input.classes?.[id];
    if (!c) continue;
    const entry = {};
    for (const [key, max] of Object.entries(CLASS_TEXT)) {
      const v = clean(c[key], max);
      if (v) entry[key] = v;
    }
    if (Array.isArray(c.details)) {
      const details = c.details.slice(0, 10).map((d) => clean(d, 200)).filter(Boolean);
      if (details.length) entry.details = details;
    }
    if (Object.keys(entry).length) classes[id] = entry;
  }
  if (Object.keys(classes).length) out.classes = classes;
  return out;
}

function badRequest(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

module.exports = { sanitizeSite };
