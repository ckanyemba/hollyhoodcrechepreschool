// Built-in website text. Admins can override any of it in Admin → Settings; blank fields fall back
// to these defaults. Use getSiteContent() (server components) or useSite() (client components)
// to read the live values; don't import the defaults directly into pages.

export const defaultSite = {
  name: "Hollywood Star Pre-School",
  shortName: "Hollywood Star",
  fullName: "Hollywood Star Nursery & Pre-School",
  tagline: "Small Stars… Big Dreams",
  welcome: "Welcome to Hollywood Star Pre School, where every child is the star of their own learning journey!",
  intro:
    "At our ECD centre, we believe in nurturing young minds with creativity, care, and a solid educational foundation. Our play-based curriculum is designed to spark curiosity, build confidence, and develop the social, emotional, and cognitive skills needed for a bright future.",
  founder: "Sinqobile Norleen Cetshwayo",
  phone: "073 561 2386",
  whatsapp: "", // blank = same number as phone
  email: "hollywoodstarpreschool@gmail.com",
  address1: "240 Embassy Building, Bree Street (Lilian Ngoyi Street)",
  address2: "Johannesburg, Gauteng, 2001",
  mapUrl: "https://www.google.com/maps/search/?api=1&query=Embassy+Building+240+Bree+Street+Johannesburg",
  ecdId: "E10282156 (Bronze Certificate)",
  npo: "054-736",
  hours: [
    { days: "Monday – Friday", time: "06:30 – 17:30" },
    { days: "Weekends & public holidays", time: "Closed" },
  ],
};

// Class ids, age-group labels and colours are fixed (the admin and analytics depend on them);
// name, ages, summary and details are editable.
export const defaultPrograms = [
  {
    id: "babies",
    group: "Babies",
    colour: "#f9d976",
    name: "Twinkle Stars",
    ages: "3 – 18 months",
    summary: "Gentle routines, cuddles and sensory play in a calm, safe room.",
    details: [
      "Feeding and nap times follow your baby's own routine",
      "Daily feedback on meals, sleep and nappy changes",
      "Tummy time, music and soft sensory play",
    ],
  },
  {
    id: "toddlers",
    group: "Toddlers",
    colour: "#a9c4f5",
    name: "Shining Stars",
    ages: "18 months – 3 years",
    summary: "Exploring, moving and talking, with plenty of play every day.",
    details: [
      "Support with first words, self-feeding and potty training",
      "Messy play, building blocks, music and movement",
      "Story time and action songs",
    ],
  },
  {
    id: "preschool",
    group: "Pre-school",
    colour: "#f5b8a9",
    name: "Rising Stars",
    ages: "3 – 6 years",
    summary: "A play-based curriculum that gets children ready for Grade R.",
    details: [
      "Early literacy, numbers, colours and shapes",
      "Themed projects, art, outings and celebrations",
      "Making friends, sharing and building confidence",
    ],
  },
];

// Fixed structure for the admin (ids and age-group labels never change).
export const classGroups = defaultPrograms.map(({ id, group }) => ({ id, group }));

// South African number -> international digits, e.g. "073 561 2386" -> "27735612386".
function intlDigits(phone) {
  const d = String(phone || "").replace(/\D/g, "");
  if (!d) return "";
  if (String(phone).trim().startsWith("+")) return d;
  return d.startsWith("0") ? `27${d.slice(1)}` : d;
}

// Merge saved overrides (from the API) over the defaults and derive links.
export function buildSite(saved = {}) {
  const s = { ...defaultSite };
  for (const [k, v] of Object.entries(saved || {})) {
    if (k in defaultSite && k !== "hours" && typeof v === "string" && v.trim()) s[k] = v;
  }
  if (Array.isArray(saved?.hours) && saved.hours.length) s.hours = saved.hours;

  const phoneDigits = intlDigits(s.phone);
  const waDigits = intlDigits(s.whatsapp || s.phone);
  const site = {
    ...s,
    phoneIntl: phoneDigits ? `+${phoneDigits}` : "",
    whatsappUrl: waDigits ? `https://wa.me/${waDigits}` : "",
    addressLines: [s.address1, s.address2].filter(Boolean),
  };

  const programs = defaultPrograms.map((p) => {
    const o = saved?.classes?.[p.id] || {};
    return {
      ...p,
      name: o.name || p.name,
      ages: o.ages || p.ages,
      summary: o.summary || p.summary,
      details: Array.isArray(o.details) && o.details.length ? o.details : p.details,
    };
  });

  return { site, programs };
}

export const programNameFrom = (programs, id) => programs.find((p) => p.id === id)?.name || (id === "unsure" ? "Not sure yet" : id);
