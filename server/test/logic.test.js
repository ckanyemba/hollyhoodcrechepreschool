// Pure functions: no database needed.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { owingFor } = require("../src/lib/fees");
const { linearFit, forecast } = require("../src/lib/analytics");
const { sanitizeSite } = require("../src/lib/siteContent");

test("owingFor counts this month and the previous 3 from enrolment", () => {
  const now = new Date(2026, 11, 15); // 15 Dec 2026
  const learner = { monthlyFee: 1000, enrolledOn: new Date(2026, 9, 20) }; // joined in October
  assert.deepEqual(owingFor(learner, {}, now), { owing: 3000, months: ["2026-10", "2026-11", "2026-12"] });
  assert.deepEqual(owingFor(learner, { "2026-10": 1000, "2026-11": 400 }, now), { owing: 1600, months: ["2026-11", "2026-12"] });
  assert.deepEqual(owingFor({ monthlyFee: 1000, enrolledOn: new Date(2025, 0, 1) }, {}, now).months.length, 4, "capped at 4 months");
  assert.equal(owingFor({ monthlyFee: 0, enrolledOn: new Date(2026, 0, 1) }, {}, now).owing, 0, "no fee");
  assert.equal(owingFor({ monthlyFee: 1000 }, {}, now).owing, 0, "no start date");
});

test("linearFit and forecast", () => {
  const { slope } = linearFit([2, 4, 6, 8]);
  assert.ok(Math.abs(slope - 2) < 1e-9);
  assert.equal(forecast([0, 0, 0]), null, "no data");
  assert.equal(forecast([0, 0, 5, 6]), null, "fewer than 3 months");
  const f = forecast([0, 10, 12, 14, 16, 18]);
  assert.deepEqual(f.values, [20, 22, 24]);
  assert.ok(forecast([30, 20, 10, 5]).values.every((v) => v >= 0), "never negative");
});

test("sanitizeSite keeps only known, valid fields", () => {
  assert.deepEqual(sanitizeSite({ tagline: "", unknown: "x" }), {});
  assert.deepEqual(sanitizeSite({ hours: [{ days: "Mon", time: "" }, { days: "Tue", time: "9" }] }), { hours: [{ days: "Tue", time: "9" }] });
  assert.equal(sanitizeSite({ intro: "x".repeat(5000) }).intro.length, 1200);
  assert.throws(() => sanitizeSite({ email: "bad" }), /Email/);
  assert.throws(() => sanitizeSite({ mapUrl: "http://maps.example.com" }), /https/);
});
