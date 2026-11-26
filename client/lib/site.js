// Edit these details to match the real centre. Everything on the site reads from here.
export const site = {
  name: "Hollyhood Creche Center",
  shortName: "Hollyhood",
  tagline: "A warm, safe place to play, learn and grow.",
  phone: "+27 00 000 0000",
  email: "hello@hollyhoodcreche.example",
  address: "12 Example Street, Your Suburb, Your City",
  mapUrl: "https://maps.google.com/?q=Your+City",
  hours: [
    { days: "Monday – Friday", time: "06:30 – 17:30" },
    { days: "Saturday, Sunday & public holidays", time: "Closed" },
  ],
};

export const programs = [
  {
    id: "babies",
    name: "Little Sprouts",
    ages: "3 – 18 months",
    ratio: "1 carer : 4 babies",
    colour: "var(--peach)",
    summary: "Gentle routines, cuddles and sensory play in a calm, quiet room.",
    details: [
      "Feeding and nap times follow your baby's own schedule",
      "Daily notes on meals, sleep and nappy changes",
      "Tummy time, music and soft sensory play",
    ],
  },
  {
    id: "toddlers",
    name: "Busy Bees",
    ages: "18 months – 3 years",
    ratio: "1 carer : 6 toddlers",
    colour: "var(--sun)",
    summary: "Exploring, moving and talking, with lots of outdoor time.",
    details: [
      "Support with first words, self-feeding and potty training",
      "Messy play, sand, water and gardening",
      "Story time and action songs every day",
    ],
  },
  {
    id: "preschool",
    name: "Bright Buds",
    ages: "3 – 5 years",
    ratio: "1 teacher : 10 children",
    colour: "var(--leaf)",
    summary: "Play-based learning that gets children ready for Grade R.",
    details: [
      "Early literacy, numbers and fine-motor skills",
      "Themed projects, art and simple science",
      "Making friends, sharing and taking turns",
    ],
  },
  {
    id: "aftercare",
    name: "Aftercare",
    ages: "5 – 9 years",
    ratio: "1 carer : 12 children",
    colour: "var(--sky)",
    summary: "Homework help, a healthy snack and free play until pick-up.",
    details: ["Supervised homework time", "Afternoon snack included", "Outdoor games and quiet reading corner"],
  },
];
