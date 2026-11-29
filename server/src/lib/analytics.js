const Learner = require("../models/Learner");
const Payment = require("../models/Payment");
const Attendance = require("../models/Attendance");
const Enquiry = require("../models/Enquiry");
const Settings = require("../models/Settings");
const { PROGRAM_AGE_MONTHS } = require("./constants");

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const dayKey = (d) => `${monthKey(d)}-${String(d.getDate()).padStart(2, "0")}`;
const monthEnd = (y, m) => new Date(y, m + 1, 0, 23, 59, 59, 999);
const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);
const ageInMonths = (dob, at) =>
  (at.getFullYear() - dob.getFullYear()) * 12 + (at.getMonth() - dob.getMonth()) - (at.getDate() < dob.getDate() ? 1 : 0);
const round = (n, dp = 0) => Math.round(n * 10 ** dp) / 10 ** dp;

// Weighted least-squares line through (0, y0), (1, y1), ... Recent months count more
// (weight x+1), so a recent plateau or dip pulls the trend quickly.
function linearFit(ys) {
  const w = ys.map((_, x) => x + 1);
  const sw = w.reduce((a, b) => a + b, 0);
  const xm = ys.reduce((s, _, x) => s + w[x] * x, 0) / sw;
  const ym = ys.reduce((s, y, x) => s + w[x] * y, 0) / sw;
  let num = 0;
  let den = 0;
  ys.forEach((y, x) => {
    num += w[x] * (x - xm) * (y - ym);
    den += w[x] * (x - xm) ** 2;
  });
  const slope = den ? num / den : 0;
  return { slope, intercept: ym - slope * xm };
}

// Fit the trailing non-empty part of a monthly series and project `ahead` months.
function forecast(series, ahead = 3, minPoints = 3) {
  const first = series.findIndex((v) => v > 0);
  if (first === -1) return null;
  const ys = series.slice(Math.max(first, series.length - 6));
  if (ys.length < minPoints) return null;
  const { slope, intercept } = linearFit(ys);
  return {
    slope: round(slope, 2),
    basedOnMonths: ys.length,
    values: Array.from({ length: ahead }, (_, i) => Math.max(0, round(intercept + slope * (ys.length + i)))),
  };
}

const isActiveAt = (l, at) =>
  l.status !== "waitlist" && l.enrolledOn && new Date(l.enrolledOn) <= at && (!l.leftOn || new Date(l.leftOn) > at);

async function buildAnalytics(now = new Date()) {
  const settings = await Settings.load();
  const cap = Object.fromEntries(settings.programs.map((p) => [p.program, p]));
  const startMonth = addMonths(now, -11);
  const months = Array.from({ length: 12 }, (_, i) => addMonths(startMonth, i));
  const keys = months.map(monthKey);
  const since90 = new Date(now.getTime() - 90 * 864e5);

  const [learners, payments, attendance, enquiries] = await Promise.all([
    Learner.find().lean(),
    Payment.find({ period: { $gte: keys[0] } }).lean(),
    Attendance.find({ date: { $gte: dayKey(since90) } }).lean(),
    Enquiry.find({ createdAt: { $gte: new Date(now.getFullYear() - 2, now.getMonth(), 1) } }).lean(),
  ]);

  const active = learners.filter((l) => l.status === "active");
  const paidBy = {}; // learnerId -> period -> amount
  const collectedBy = Object.fromEntries(keys.map((k) => [k, 0]));
  for (const p of payments) {
    const id = String(p.learner);
    paidBy[id] ??= {};
    paidBy[id][p.period] = (paidBy[id][p.period] || 0) + p.amount;
    if (p.period in collectedBy) collectedBy[p.period] += p.amount;
  }

  // ---- Monthly series ----
  const monthly = months.map((m, i) => {
    const end = monthEnd(m.getFullYear(), m.getMonth());
    const inMonth = (d) => d && monthKey(new Date(d)) === keys[i];
    const activeThen = learners.filter((l) => isActiveAt(l, end));
    return {
      month: keys[i],
      label: MONTH_NAMES[m.getMonth()].slice(0, 3),
      active: activeThen.length,
      joined: learners.filter((l) => l.status !== "waitlist" && inMonth(l.enrolledOn)).length,
      left: learners.filter((l) => inMonth(l.leftOn)).length,
      expected: activeThen.reduce((s, l) => s + (l.monthlyFee || 0), 0),
      collected: collectedBy[keys[i]],
      enquiries: enquiries.filter((e) => inMonth(e.createdAt)).length,
    };
  });

  // ---- Capacity ----
  const programs = settings.programs.map((p) => {
    const count = active.filter((l) => l.program === p.program).length;
    const sixAgo = learners.filter((l) => l.program === p.program && isActiveAt(l, monthEnd(now.getFullYear(), now.getMonth() - 6))).length;
    const growthPerMonth = (count - sixAgo) / 6;
    const spaces = Math.max(0, p.capacity - count);
    return {
      id: p.program,
      capacity: p.capacity,
      active: count,
      waitlist: learners.filter((l) => l.status === "waitlist" && l.program === p.program).length,
      utilisation: p.capacity ? round((count / p.capacity) * 100) : null,
      spaces,
      growthPerMonth: round(growthPerMonth, 2),
      monthsToFull: spaces > 0 && growthPerMonth > 0 ? Math.ceil(spaces / growthPerMonth) : spaces === 0 ? 0 : null,
    };
  });
  const totalCapacity = settings.programs.reduce((s, p) => s + p.capacity, 0);

  // ---- Fees & arrears (previous 3 full months plus this month) ----
  const feeMonths = [-3, -2, -1, 0].map((n) => addMonths(now, n));
  const arrears = active
    .map((l) => {
      let owing = 0;
      const months = [];
      for (const m of feeMonths) {
        const k = monthKey(m);
        if (!isActiveAt(l, monthEnd(m.getFullYear(), m.getMonth())) && k !== monthKey(now)) continue;
        if (new Date(l.enrolledOn) > monthEnd(m.getFullYear(), m.getMonth())) continue;
        const short = (l.monthlyFee || 0) - (paidBy[String(l._id)]?.[k] || 0);
        if (short > 0) {
          owing += short;
          months.push(k);
        }
      }
      return { learner: { _id: l._id, name: `${l.firstName} ${l.lastName}`, program: l.program, guardianPhone: l.guardianPhone }, owing, months };
    })
    .filter((a) => a.owing > 0)
    .sort((a, b) => b.owing - a.owing);

  const lastFull = monthly[monthly.length - 2];
  const thisMonth = monthly[monthly.length - 1];

  // ---- Attendance ----
  const weeks = Array.from({ length: 12 }, (_, i) => {
    const end = new Date(now);
    end.setHours(0, 0, 0, 0);
    end.setDate(end.getDate() - (11 - i) * 7);
    const start = new Date(end.getTime() - 6 * 864e5);
    const recs = attendance.filter((a) => a.date >= dayKey(start) && a.date <= dayKey(end));
    const present = recs.filter((a) => a.present).length;
    return { week: dayKey(start), label: `${start.getDate()} ${MONTH_NAMES[start.getMonth()].slice(0, 3)}`, rate: recs.length ? round((present / recs.length) * 100) : null, records: recs.length };
  });
  const since30 = dayKey(new Date(now.getTime() - 30 * 864e5));
  const byLearner = {};
  for (const a of attendance) {
    if (a.date < since30) continue;
    const id = String(a.learner);
    byLearner[id] ??= { present: 0, total: 0 };
    byLearner[id].total += 1;
    if (a.present) byLearner[id].present += 1;
  }
  const lowAttendance = active
    .map((l) => ({ l, s: byLearner[String(l._id)] }))
    .filter(({ s }) => s && s.total >= 5 && s.present / s.total < 0.75)
    .map(({ l, s }) => ({ learner: { _id: l._id, name: `${l.firstName} ${l.lastName}`, program: l.program }, rate: round((s.present / s.total) * 100), days: s.total }))
    .sort((a, b) => a.rate - b.rate);
  const att30 = Object.values(byLearner).reduce((t, s) => ({ present: t.present + s.present, total: t.total + s.total }), { present: 0, total: 0 });

  // ---- Enquiries ----
  const enrolmentEnquiries = enquiries.filter((e) => e.type === "enrolment");
  const decided = enrolmentEnquiries.filter((e) => ["enrolled", "closed"].includes(e.status));
  const funnel = ["new", "contacted", "tour_booked", "enrolled", "waitlist", "closed"].map((s) => ({
    status: s,
    count: enrolmentEnquiries.filter((e) => e.status === s).length,
  }));
  const staleNew = enquiries.filter((e) => e.status === "new" && now - new Date(e.createdAt) > 2 * 864e5).length;
  const byCalMonth = Array(12).fill(0);
  enquiries.forEach((e) => byCalMonth[new Date(e.createdAt).getMonth()]++);
  const peakIdx = byCalMonth.indexOf(Math.max(...byCalMonth));

  // ---- Foresight ----
  const activeForecast = forecast(monthly.map((m) => m.active));
  const revenueForecast = forecast(monthly.map((m) => m.collected));
  const enquiryForecast = forecast(monthly.map((m) => m.enquiries));
  const futureLabels = [1, 2, 3].map((n) => {
    const d = addMonths(now, n);
    return { month: monthKey(d), label: MONTH_NAMES[d.getMonth()].slice(0, 3) };
  });

  const horizon = addMonths(now, 6);
  const transitions = active
    .filter((l) => l.dob && PROGRAM_AGE_MONTHS[l.program])
    .map((l) => {
      const band = PROGRAM_AGE_MONTHS[l.program];
      const dob = new Date(l.dob);
      const due = new Date(dob.getFullYear(), dob.getMonth() + band.max, dob.getDate());
      return { learner: { _id: l._id, name: `${l.firstName} ${l.lastName}`, program: l.program }, next: band.next, due, ageMonths: ageInMonths(dob, now) };
    })
    .filter((t) => t.due <= horizon)
    .sort((a, b) => a.due - b.due);

  const birthdays = active
    .filter((l) => l.dob && new Date(l.dob).getMonth() === now.getMonth())
    .map((l) => ({ _id: l._id, name: `${l.firstName} ${l.lastName}`, day: new Date(l.dob).getDate(), turning: now.getFullYear() - new Date(l.dob).getFullYear() }))
    .sort((a, b) => a.day - b.day);

  // ---- Plain-language insights ----
  const insights = [];
  const money = (n) => `${settings.currency}${Math.round(n).toLocaleString("en-ZA")}`;
  const name = (id) => ({ babies: "Babies", toddlers: "Toddlers", preschool: "Pre-school" })[id] || id;

  if (activeForecast) {
    const next = activeForecast.values[2];
    const dir = activeForecast.slope > 0.2 ? "growing" : activeForecast.slope < -0.2 ? "shrinking" : "holding steady";
    insights.push({ level: activeForecast.slope < -0.2 ? "warning" : "info", text: `Enrolment is ${dir} (${activeForecast.slope >= 0 ? "+" : ""}${activeForecast.slope} learners/month). At this pace you'll have about ${next} learners by ${futureLabels[2].label}.` });
    if (totalCapacity && next > totalCapacity) insights.push({ level: "warning", text: `That is more than your total capacity of ${totalCapacity}. Plan extra space or staff, or keep a waiting list.` });
  }
  for (const p of programs) {
    if (p.capacity && p.utilisation >= 100) insights.push({ level: "warning", text: `${name(p.id)} is full (${p.active}/${p.capacity})${p.waitlist ? ` with ${p.waitlist} on the waiting list` : ""}. Consider adding capacity or prioritising the waitlist.` });
    else if (p.monthsToFull && p.monthsToFull <= 6) insights.push({ level: "info", text: `${name(p.id)} is on track to be full in about ${p.monthsToFull} month${p.monthsToFull === 1 ? "" : "s"}. Plan staff and space now.` });
    else if (p.capacity && p.utilisation !== null && p.utilisation < 50) insights.push({ level: "info", text: `${name(p.id)} is only ${p.utilisation}% full (${p.spaces} spaces). A good class to promote.` });
  }
  if (lastFull.expected > 0) {
    const rate = round((lastFull.collected / lastFull.expected) * 100);
    insights.push({ level: rate < 85 ? "warning" : "good", text: `${MONTH_NAMES[months[10].getMonth()]} fee collection: ${rate}% (${money(lastFull.collected)} of ${money(lastFull.expected)}).` });
  }
  if (arrears.length) insights.push({ level: "warning", text: `${arrears.length} learner${arrears.length === 1 ? " owes" : "s owe"} a total of ${money(arrears.reduce((s, a) => s + a.owing, 0))} over the last 4 months.` });
  if (revenueForecast) insights.push({ level: "info", text: `Projected fee income next month: about ${money(revenueForecast.values[0])}.` });
  if (lowAttendance.length) insights.push({ level: "warning", text: `${lowAttendance.length} learner${lowAttendance.length === 1 ? " has" : "s have"} attended less than 75% of days in the last 30 days. A check-in with the family may help.` });
  if (transitions.length) insights.push({ level: "info", text: `${transitions.length} learner${transitions.length === 1 ? "" : "s"} will age into the next class within 6 months. Make sure there is space for them.` });
  if (staleNew) insights.push({ level: "warning", text: `${staleNew} new enquir${staleNew === 1 ? "y has" : "ies have"} waited more than 2 days for a reply.` });
  const enquiryMonths = new Set(enquiries.map((e) => monthKey(new Date(e.createdAt)))).size;
  if (enquiryMonths >= 12 && byCalMonth[peakIdx] > 0) insights.push({ level: "info", text: `Enquiries usually peak in ${MONTH_NAMES[peakIdx]}. Plan open days and adverts just before then.` });
  if (decided.length >= 5) {
    const conv = round((decided.filter((e) => e.status === "enrolled").length / decided.length) * 100);
    insights.push({ level: conv >= 50 ? "good" : "info", text: `${conv}% of decided enrolment enquiries became enrolments.` });
  }

  return {
    generatedAt: now,
    currency: settings.currency,
    totals: {
      active: active.length,
      waitlist: learners.filter((l) => l.status === "waitlist").length,
      capacity: totalCapacity,
      utilisation: totalCapacity ? round((active.length / totalCapacity) * 100) : null,
      collectedThisMonth: thisMonth.collected,
      expectedThisMonth: thisMonth.expected,
      outstanding: arrears.reduce((s, a) => s + a.owing, 0),
      attendance30: att30.total ? round((att30.present / att30.total) * 100) : null,
      newEnquiries: enquiries.filter((e) => e.status === "new").length,
    },
    monthly,
    programs,
    weeks,
    funnel,
    arrears,
    lowAttendance,
    transitions,
    birthdays,
    forecast: { months: futureLabels, active: activeForecast, revenue: revenueForecast, enquiries: enquiryForecast },
    insights,
  };
}

module.exports = { buildAnalytics, linearFit, forecast };
