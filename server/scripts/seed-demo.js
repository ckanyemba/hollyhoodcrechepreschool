// Demo data for reviewing the admin dashboard: learners, guardians, staff, fees, attendance and enquiries.
//
//   cd server
//   npm run seed:demo            # add demo data (refuses if demo data is already present)
//   npm run seed:demo -- --reset # remove previous demo data, then add it again (dates move to "today")
//   npm run seed:demo:remove     # remove exactly the records this script created
//   npm run seed:demo -- --parent-email you@gmail.com   # let that Google account try the parent portal
//
// If demo data from an earlier version is already present, only what is missing (notices) is added.
//
// Every record created is listed in the `demo_seed` collection, so removal never touches real data.
// It does not create gallery media or change Settings, so the public website is unaffected.
// All people are fictional; emails use example.com and phone numbers use the 000 range.
const mongoose = require("mongoose");
const Learner = require("../src/models/Learner");
const Staff = require("../src/models/Staff");
const Payment = require("../src/models/Payment");
const Attendance = require("../src/models/Attendance");
const Enquiry = require("../src/models/Enquiry");
const Settings = require("../src/models/Settings");
const Notice = require("../src/models/Notice");

const TRACK = "demo_seed";

// ---------- deterministic randomness (same data on every run) ----------
let state = 20261126;
const rand = () => {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

// ---------- date helpers (all relative to today) ----------
const TODAY = new Date();
TODAY.setHours(12, 0, 0, 0);
const daysAgo = (n) => new Date(TODAY.getTime() - n * 864e5);
const monthsAgo = (n, day = 1) => new Date(TODAY.getFullYear(), TODAY.getMonth() - n, day, 9);
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const ym = (d) => ymd(d).slice(0, 7);
// Date of birth for a child who is `months` old today (plus a few days' jitter).
const bornMonthsAgo = (months, day) => new Date(TODAY.getFullYear(), TODAY.getMonth() - months, day ?? 1 + Math.floor(rand() * 27));

// South African public holidays that fall on weekdays are skipped in the register.
const HOLIDAYS = new Set(["01-01", "03-21", "04-27", "05-01", "06-16", "08-09", "09-24", "12-16", "12-25", "12-26"]);
const isSchoolDay = (d) => d.getDay() > 0 && d.getDay() < 6 && !HOLIDAYS.has(ymd(d).slice(5));

// ---------- the people ----------
// `months`: age today. `joined`: months since enrolment. `attendance`: typical rate.
// `owes`: recent months unpaid (fees-owing list). `partial`: paid only part of last month.
const LEARNERS = [
  // Babies: Twinkle Stars
  { firstName: "Amahle", lastName: "Dlamini", gender: "girl", program: "babies", months: 9, joined: 5, guardian: ["Nomvula Dlamini", "mother"] },
  { firstName: "Lwazi", lastName: "Khumalo", gender: "boy", program: "babies", months: 16, joined: 10, guardian: ["Sipho Khumalo", "father"], medicalNotes: "Mild eczema. Use the fragrance-free cream in his bag." },
  { firstName: "Karabo", lastName: "Molefe", gender: "girl", program: "babies", months: 12, birthday: true, joined: 7, guardian: ["Palesa Molefe", "mother"], attendance: 0.6 },
  { firstName: "Luca", lastName: "Pereira", gender: "boy", program: "babies", months: 7, joined: 2, guardian: ["Ana Pereira", "mother"] },

  // Toddlers: Shining Stars
  { firstName: "Thandeka", lastName: "Mokoena", gender: "girl", program: "toddlers", months: 34, joined: 11, guardian: ["Lerato Mokoena", "mother"] },
  { firstName: "Kagiso", lastName: "Sithole", gender: "boy", program: "toddlers", months: 26, joined: 9, guardian: ["Bongani Sithole", "father"], owes: 2 },
  { firstName: "Zoe", lastName: "van der Merwe", gender: "girl", program: "toddlers", months: 22, joined: 6, guardian: ["Marike van der Merwe", "mother"], medicalNotes: "Peanut allergy. EpiPen kept in the office." },
  { firstName: "Siyabonga", lastName: "Zulu", gender: "boy", program: "toddlers", months: 30, joined: 8, guardian: ["Zanele Zulu", "grandmother"] },
  { firstName: "Imani", lastName: "Osei", gender: "girl", program: "toddlers", months: 20, joined: 3, guardian: ["Kwame Osei", "father"], partial: true },

  // Pre-school: Rising Stars
  { firstName: "Neo", lastName: "Mahlangu", gender: "boy", program: "preschool", months: 60, birthday: true, joined: 12, guardian: ["Dineo Mahlangu", "mother"] },
  { firstName: "Ayanda", lastName: "Nkosi", gender: "girl", program: "preschool", months: 49, joined: 11, guardian: ["Thabo Nkosi", "father"] },
  { firstName: "Liam", lastName: "Naidoo", gender: "boy", program: "preschool", months: 44, joined: 9, guardian: ["Priya Naidoo", "mother"], medicalNotes: "Asthma. Inhaler in his school bag; use before outdoor running games." },
  { firstName: "Boitumelo", lastName: "Tau", gender: "girl", program: "preschool", months: 67, joined: 10, guardian: ["Kefilwe Tau", "mother"], owes: 3, attendance: 0.62 },
  { firstName: "Ethan", lastName: "Mthembu", gender: "boy", program: "preschool", months: 39, joined: 4, guardian: ["Nandi Mthembu", "mother"] },
  { firstName: "Refilwe", lastName: "Modise", gender: "girl", program: "preschool", months: 52, joined: 1, guardian: ["Tshepo Modise", "father"] },

  // Waiting list and a learner who has left
  { firstName: "Olwethu", lastName: "Ngcobo", gender: "girl", program: "babies", months: 5, status: "waitlist", guardian: ["Ntombi Ngcobo", "mother"] },
  { firstName: "Mihlali", lastName: "Jacobs", gender: "boy", program: "toddlers", months: 19, status: "waitlist", guardian: ["Chantel Jacobs", "mother"] },
  { firstName: "Tumi", lastName: "Mabena", gender: "boy", program: "preschool", months: 62, joined: 11, leftMonthsAgo: 2, guardian: ["Grace Mabena", "mother"] },
];

const STAFF = [
  { name: "Busisiwe Ndlovu", role: "Principal", phone: "071 000 0101", qualifications: "ECD Level 5, First Aid Level 1", startMonthsAgo: 60 },
  { name: "Precious Maseko", role: "Teacher", program: "babies", phone: "071 000 0102", qualifications: "ECD Level 4, Infant First Aid", startMonthsAgo: 30 },
  { name: "Lindiwe Shabalala", role: "Teacher", program: "toddlers", phone: "071 000 0103", qualifications: "ECD Level 4", startMonthsAgo: 24 },
  { name: "Mpho Radebe", role: "Teacher", program: "preschool", phone: "071 000 0104", qualifications: "B.Ed Foundation Phase (in progress), ECD Level 4", startMonthsAgo: 36 },
  { name: "Ruth Mahlaba", role: "Assistant", program: "preschool", phone: "071 000 0105", qualifications: "ECD Level 1", startMonthsAgo: 8 },
  { name: "Gugu Mthethwa", role: "Cook", phone: "071 000 0106", qualifications: "Food handling certificate", startMonthsAgo: 40 },
  { name: "Samuel Phiri", role: "Cleaner", phone: "071 000 0107", startMonthsAgo: 18 },
  { name: "Nokuthula Zwane", role: "Assistant", program: "toddlers", phone: "071 000 0108", qualifications: "ECD Level 1", startMonthsAgo: 20, active: false, notes: "Left to study full-time. Welcome back for holiday cover." },
];

const ENQUIRY_MESSAGES = [
  "Do you have space for next month? I work in town so the location is perfect.",
  "What are your fees and do you provide meals?",
  "Can we come for a visit on Saturday?",
  "My child has a peanut allergy. How do you manage allergies?",
  "Is there aftercare for older siblings?",
  "We are moving to Joburg CBD and need a pre-school close to Bree Street.",
  "Do you help with potty training?",
  "What time do you open in the morning?",
];

const NOTICES = [
  { title: "December closing dates", body: "We close for the holidays on Tuesday 15 December and reopen on Monday 11 January. Please collect blankets and spare clothes before we close.", audience: "all", daysAgo: 2 },
  { title: "Year-end concert", body: "Join us on Friday 11 December at 10:00 for our year-end concert. Each child may bring two family members.", audience: "all", daysAgo: 9 },
  { title: "Babies: please send extra nappies", body: "With the warmer weather we are changing more often. Please send a few extra nappies and a sun hat.", audience: "babies", daysAgo: 4 },
  { title: "Rising Stars: Grade R readiness", body: "Short parent meetings for children moving to Grade R. Ask your child's teacher for a time.", audience: "preschool", daysAgo: 6 },
];

async function addNotices(track) {
  const docs = NOTICES.map(({ daysAgo: ago, ...n }) => ({ ...n, createdAt: daysAgo(ago), updatedAt: daysAgo(ago) }));
  const notices = await Notice.insertMany(docs, { timestamps: false });
  await track.updateOne({ _id: "demo" }, { $set: { notices: notices.map((n) => n._id) } });
  console.log(`Added ${notices.length} parent notices`);
}

// Point two demo learners (one baby, one pre-schooler) at a real Google email so the portal can be tried.
async function linkParent(track, email) {
  const { learners = [] } = await track.findOne({ _id: "demo" });
  const demo = { _id: { $in: learners }, status: "active" };
  const picks = (await Promise.all(["babies", "preschool"].map((program) => Learner.findOne({ ...demo, program }).sort({ firstName: 1 })))).filter(Boolean);
  for (const l of picks) await Learner.updateOne({ _id: l._id }, { $set: { guardianEmail: email.toLowerCase() } });
  console.log(`Demo parent login linked to ${picks.map((l) => l.firstName).join(" and ")}`);
}

function parentEmailArg() {
  const i = process.argv.indexOf("--parent-email");
  if (i < 0) return null;
  const email = process.argv[i + 1] || "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("--parent-email needs a valid email address");
  return email;
}

async function main() {
  const mode = process.argv.includes("--remove") ? "remove" : process.argv.includes("--reset") ? "reset" : "seed";
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not set (put it in server/.env)");
  const parentEmail = parentEmailArg();
  await mongoose.connect(process.env.MONGODB_URI);
  const track = mongoose.connection.db.collection(TRACK);
  const dbName = mongoose.connection.db.databaseName;
  const existing = await track.findOne({ _id: "demo" });

  if (mode === "remove" || mode === "reset") {
    if (!existing) console.log("No demo data found.");
    else {
      const models = { learners: Learner, staff: Staff, payments: Payment, attendance: Attendance, enquiries: Enquiry, notices: Notice };
      for (const [key, Model] of Object.entries(models)) {
        const { deletedCount } = await Model.deleteMany({ _id: { $in: existing[key] || [] } });
        console.log(`Removed ${deletedCount} ${key}`);
      }
      await track.deleteOne({ _id: "demo" });
    }
    if (mode === "remove") return mongoose.disconnect();
  } else if (existing) {
    console.log(`Demo data is already in "${dbName}" (seeded ${existing.createdAt.toISOString().slice(0, 10)}).`);
    if (!existing.notices) await addNotices(track);
    else console.log("Nothing missing. Use --reset to recreate it or --remove to delete it.");
    if (parentEmail) await linkParent(track, parentEmail);
    return mongoose.disconnect();
  }

  const settings = await Settings.load();
  const fee = Object.fromEntries(settings.programs.map((p) => [p.program, p.monthlyFee]));
  const ids = { learners: [], staff: [], payments: [], attendance: [], enquiries: [] };
  // Record progress as we go so a failed run can still be removed cleanly.
  await track.insertOne({ _id: "demo", createdAt: new Date(), ...ids });
  const save = (key, docs) => {
    ids[key].push(...docs.map((d) => d._id));
    return track.updateOne({ _id: "demo" }, { $set: { [key]: ids[key] } });
  };

  // ---- Enquiries (12 months, peaks in January and October/November) ----
  const enquiryDocs = [];
  const enquiryFor = new Map();
  for (const l of LEARNERS) {
    // Most enrolled learners came through a website enquiry about 3 weeks before they started.
    if (l.status === "waitlist" || rand() < 0.75) {
      const created = l.status === "waitlist" ? daysAgo(10 + Math.floor(rand() * 40)) : daysAgo(l.joined * 30.4 + 21);
      const doc = {
        type: "enrolment",
        parentName: l.guardian[0],
        email: `${l.guardian[0].toLowerCase().replace(/[^a-z]+/g, ".")}@example.com`,
        phone: `072 000 ${String(1000 + enquiryDocs.length).slice(-4)}`,
        childName: `${l.firstName} ${l.lastName}`,
        childDob: bornMonthsAgo(l.months, 12),
        program: l.program,
        startDate: l.joined != null ? monthsAgo(l.joined) : monthsAgo(-2),
        message: pick(ENQUIRY_MESSAGES),
        status: l.status === "waitlist" ? "waitlist" : "enrolled",
        createdAt: created,
        updatedAt: created,
        notes: [
          { text: "Called back, booked a visit for this week.", author: "demo@hollywoodstar.example", createdAt: new Date(created.getTime() + 864e5) },
          ...(l.status === "waitlist" ? [{ text: "Class is full. Added to the waiting list; parent happy to wait.", author: "demo@hollywoodstar.example", createdAt: new Date(created.getTime() + 3 * 864e5) }] : []),
        ],
      };
      enquiryFor.set(l, doc);
      enquiryDocs.push(doc);
    }
  }
  const extraParents = [
    ["Mandla Cele", "toddlers", "new", 0], ["Fatima Patel", "preschool", "new", 1], ["Johan Botha", "babies", "new", 5],
    ["Rethabile Letsoalo", "preschool", "contacted", 9], ["Sarah Mensah", "toddlers", "tour_booked", 12],
    ["Kabelo Moloi", "preschool", "closed", 40], ["Noxolo Mabaso", "babies", "closed", 75], ["David Chikwanha", "preschool", "contacted", 120],
    ["Lindo Hlongwane", "toddlers", "closed", 200], ["Anele Mkhize", "preschool", "closed", 300], ["Itumeleng Sebola", "babies", "closed", 320],
  ];
  for (const [name, program, status, ago] of extraParents) {
    const created = daysAgo(ago + rand() * 0.5);
    enquiryDocs.push({
      type: "enrolment", parentName: name, email: `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@example.com`,
      phone: `072 000 ${String(2000 + enquiryDocs.length).slice(-4)}`, childName: `Child of ${name.split(" ")[0]}`,
      childDob: bornMonthsAgo(program === "babies" ? 8 : program === "toddlers" ? 26 : 50), program, message: pick(ENQUIRY_MESSAGES),
      status, createdAt: created, updatedAt: created,
      notes: status === "closed" ? [{ text: "Chose a school closer to home.", author: "demo@hollywoodstar.example", createdAt: new Date(created.getTime() + 2 * 864e5) }] : [],
    });
  }
  enquiryDocs.push({
    type: "contact", parentName: "Thulani Mbatha", email: "thulani.mbatha@example.com", phone: "072 000 3001",
    message: "Do you accept learners mid-year? And is there parking nearby for drop-off?", status: "new",
    createdAt: daysAgo(0.2), updatedAt: daysAgo(0.2), notes: [],
  });
  // insertMany with timestamps off so our createdAt dates are kept.
  const enquiries = await Enquiry.insertMany(enquiryDocs, { timestamps: false });
  await save("enquiries", enquiries);

  // ---- Learners ----
  const learnerDocs = LEARNERS.map((l) => ({
    firstName: l.firstName,
    lastName: l.lastName,
    gender: l.gender,
    // Birthday children are born in this calendar month (a few days either side of today), so
    // "Birthdays this month" has entries; `months` is a whole number of years for them.
    dob: l.birthday
      ? new Date(TODAY.getFullYear() - l.months / 12, TODAY.getMonth(), Math.max(1, Math.min(28, TODAY.getDate() + (l.firstName === "Neo" ? 2 : -3))))
      : bornMonthsAgo(l.months),
    program: l.program,
    status: l.status || (l.leftMonthsAgo ? "left" : "active"),
    enrolledOn: l.joined != null ? monthsAgo(l.joined, 1 + Math.floor(rand() * 10)) : daysAgo(20),
    leftOn: l.leftMonthsAgo ? monthsAgo(l.leftMonthsAgo, 28) : undefined,
    monthlyFee: fee[l.program] ?? 0,
    guardianName: `${l.guardian[0]} (${l.guardian[1]})`,
    guardianPhone: `073 000 ${String(1000 + LEARNERS.indexOf(l)).slice(-4)}`,
    guardianEmail: `${l.guardian[0].toLowerCase().replace(/[^a-z]+/g, ".")}@example.com`,
    address: pick(["Marshalltown", "Braamfontein", "Hillbrow", "Joubert Park", "Newtown", "Doornfontein", "Fordsburg"]) + ", Johannesburg",
    medicalNotes: l.medicalNotes,
    enquiry: enquiries.find((e) => e.childName === `${l.firstName} ${l.lastName}`)?._id,
  }));
  const learners = await Learner.insertMany(learnerDocs);
  await save("learners", learners);
  const byName = new Map(learners.map((d, i) => [d, LEARNERS[i]]));

  // ---- Staff ----
  const staff = await Staff.insertMany(
    STAFF.map((s) => ({
      ...s,
      email: `${s.name.toLowerCase().replace(/[^a-z]+/g, ".")}@example.com`,
      startDate: monthsAgo(s.startMonthsAgo, 15),
      active: s.active ?? true,
      startMonthsAgo: undefined,
    }))
  );
  await save("staff", staff);

  // ---- Fees: one payment per month from enrolment to now ----
  const paymentDocs = [];
  for (const [doc, spec] of byName) {
    if (doc.status === "waitlist") continue;
    const start = new Date(doc.enrolledOn.getFullYear(), doc.enrolledOn.getMonth(), 1);
    const last = doc.leftOn ? new Date(doc.leftOn.getFullYear(), doc.leftOn.getMonth(), 1) : new Date(TODAY.getFullYear(), TODAY.getMonth(), 1);
    for (let m = new Date(start); m <= last; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
      const monthsBack = (TODAY.getFullYear() - m.getFullYear()) * 12 + TODAY.getMonth() - m.getMonth();
      if (spec.owes && monthsBack < spec.owes) continue; // in arrears for the most recent months
      const isCurrent = monthsBack === 0;
      if (isCurrent && rand() < 0.12) continue; // fees are due in the first week; a few families are late
      const paidOn = new Date(m.getFullYear(), m.getMonth(), Math.min(1 + Math.floor(rand() * 7), isCurrent ? TODAY.getDate() : 28), 10);
      const amount = spec.partial && monthsBack === 1 ? Math.round(doc.monthlyFee / 2) : doc.monthlyFee;
      const method = pick(["eft", "eft", "eft", "cash", "card"]);
      paymentDocs.push({
        learner: doc._id,
        amount,
        period: ym(m),
        paidOn,
        method,
        reference: method === "eft" ? `${doc.lastName.toUpperCase().replace(/\s/g, "")}-${ym(m).replace("-", "")}` : method === "cash" ? `RCPT ${1000 + paymentDocs.length}` : undefined,
        notes: amount < doc.monthlyFee ? "Part payment; balance promised by month end." : undefined,
      });
    }
  }
  const payments = await Payment.insertMany(paymentDocs);
  await save("payments", payments);

  // ---- Attendance: school days over the last ~14 weeks ----
  const attendanceDocs = [];
  for (let back = 98; back >= 0; back--) {
    const day = daysAgo(back);
    if (!isSchoolDay(day)) continue;
    for (const [doc, spec] of byName) {
      if (doc.status === "waitlist" || doc.enrolledOn > day || (doc.leftOn && doc.leftOn < day)) continue;
      // Slight dip in winter-flu style weeks around 6–7 weeks ago.
      const base = (spec.attendance ?? 0.93) - (back >= 42 && back <= 52 ? 0.08 : 0);
      attendanceDocs.push({ date: ymd(day), learner: doc._id, present: rand() < base });
    }
  }
  const attendance = await Attendance.insertMany(attendanceDocs);
  await save("attendance", attendance);

  await addNotices(track);
  if (parentEmail) await linkParent(track, parentEmail);

  console.log(`Seeded demo data into "${dbName}":`);
  console.log(`  ${learners.length} learners (${learners.filter((l) => l.status === "active").length} active, ${learners.filter((l) => l.status === "waitlist").length} waiting list, ${learners.filter((l) => l.status === "left").length} left)`);
  console.log(`  ${staff.length} staff, ${enquiries.length} enquiries, ${payments.length} payments, ${attendance.length} attendance records`);
  console.log(`Remove it any time with: npm run seed:demo:remove`);
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error("Seeding failed:", err.message);
  console.error("Anything created so far is tracked; run `npm run seed:demo:remove` to clean up.");
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
