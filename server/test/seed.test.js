// The demo seed must be removable without touching real records.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const path = require("node:path");
const { MongoMemoryServer } = require("mongodb-memory-server");
const mongoose = require("mongoose");

let mongo, uri, db;
const run = (...args) =>
  execFileSync(process.execPath, [path.join(__dirname, "../scripts/seed-demo.js"), ...args], { env: { ...process.env, MONGODB_URI: uri }, encoding: "utf8" });

before(async () => {
  mongo = await MongoMemoryServer.create();
  uri = mongo.getUri("seedtest");
  await mongoose.connect(uri);
  db = mongoose.connection.db;
});
after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test("seed, refuse to duplicate, link a parent, then remove only demo data", async () => {
  await db.collection("learners").insertOne({ firstName: "Real", lastName: "Child", program: "babies", status: "active" });
  assert.match(run("--parent-email", "Try@Example.com"), /18 learners/);
  assert.equal(await db.collection("learners").countDocuments(), 19);
  assert.equal(await db.collection("notices").countDocuments(), 4);
  assert.equal(await db.collection("learners").countDocuments({ guardianEmail: "try@example.com" }), 2);
  assert.match(run(), /Nothing missing/);
  assert.equal(await db.collection("learners").countDocuments(), 19, "no duplicates");
  run("--remove");
  assert.equal(await db.collection("learners").countDocuments(), 1);
  assert.equal(await db.collection("learners").countDocuments({ firstName: "Real" }), 1, "real record kept");
  for (const c of ["staff", "payments", "attendances", "enquiries", "notices", "demo_seed"]) {
    assert.equal(await db.collection(c).countDocuments(), 0, c);
  }
});

test("rejects a malformed --parent-email", () => {
  assert.throws(() => run("--parent-email", "nope"), /valid email/);
});
