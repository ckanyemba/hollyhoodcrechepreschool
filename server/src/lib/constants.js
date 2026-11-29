// Programme ids are shared with client/lib/site.js. "aftercare" is kept so older enquiries stay valid.
const PROGRAMS = ["babies", "toddlers", "preschool", "aftercare", "unsure"];

// Age bands in months, used to foresee which learners need to move up a class.
const PROGRAM_AGE_MONTHS = {
  babies: { min: 3, max: 18, next: "toddlers" },
  toddlers: { min: 18, max: 36, next: "preschool" },
  preschool: { min: 36, max: 72, next: null }, // next: Grade R at primary school
};

const DEFAULT_SETTINGS = {
  programs: [
    { program: "babies", capacity: 12, monthlyFee: 2200 },
    { program: "toddlers", capacity: 20, monthlyFee: 2000 },
    { program: "preschool", capacity: 40, monthlyFee: 1800 },
  ],
  currency: "R",
};

module.exports = { PROGRAMS, PROGRAM_AGE_MONTHS, DEFAULT_SETTINGS };
