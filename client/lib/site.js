// Everything about the school that appears on the site. Edit here.
export const site = {
  name: "Hollywood Star Pre-School",
  shortName: "Hollywood Star",
  fullName: "Hollywood Star Nursery & Pre-School",
  tagline: "Small Stars… Big Dreams",
  welcome:
    "Welcome to Hollywood Star Pre School, where every child is the star of their own learning journey!",
  intro:
    "At our ECD centre, we believe in nurturing young minds with creativity, care, and a solid educational foundation. Our play-based curriculum is designed to spark curiosity, build confidence, and develop the social, emotional, and cognitive skills needed for a bright future.",
  founder: "Sinqobile Norleen Cetshwayo",
  phone: "073 561 2386",
  phoneIntl: "+27735612386",
  whatsapp: "https://wa.me/27735612386",
  email: "hollywoodstarpreschool@gmail.com",
  addressLines: ["240 Embassy Building, Bree Street (Lilian Ngoyi Street)", "Johannesburg, Gauteng, 2001"],
  mapUrl: "https://www.google.com/maps/search/?api=1&query=Embassy+Building+240+Bree+Street+Johannesburg",
  ecdId: "E10282156 (Bronze Certificate)",
  npo: "054-736",
  // Opening hours: confirm with the school
  hours: [
    { days: "Monday – Friday", time: "06:30 – 17:30" },
    { days: "Weekends & public holidays", time: "Closed" },
  ],
};

export const programs = [
  {
    id: "babies",
    name: "Twinkle Stars",
    group: "Babies",
    ages: "3 – 18 months",
    colour: "#f9d976",
    summary: "Gentle routines, cuddles and sensory play in a calm, safe room.",
    details: [
      "Feeding and nap times follow your baby's own routine",
      "Daily feedback on meals, sleep and nappy changes",
      "Tummy time, music and soft sensory play",
    ],
  },
  {
    id: "toddlers",
    name: "Shining Stars",
    group: "Toddlers",
    ages: "18 months – 3 years",
    colour: "#a9c4f5",
    summary: "Exploring, moving and talking, with plenty of play every day.",
    details: [
      "Support with first words, self-feeding and potty training",
      "Messy play, building blocks, music and movement",
      "Story time and action songs",
    ],
  },
  {
    id: "preschool",
    name: "Rising Stars",
    group: "Pre-school",
    ages: "3 – 6 years",
    colour: "#f5b8a9",
    summary: "A play-based curriculum that gets children ready for Grade R.",
    details: [
      "Early literacy, numbers, colours and shapes",
      "Themed projects, art, outings and celebrations",
      "Making friends, sharing and building confidence",
    ],
  },
];

export const programName = (id) => programs.find((p) => p.id === id)?.name || (id === "unsure" ? "Not sure yet" : id);
