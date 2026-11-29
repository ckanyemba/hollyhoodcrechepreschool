const express = require("express");
const mongoose = require("mongoose");

// Standard list/get/create/update/delete routes for an admin-managed model.
function crudRouter(Model, { fields, searchFields = [], filters = [], sort = { createdAt: -1 }, populate } = {}) {
  const router = express.Router();

  const pick = (body = {}) => Object.fromEntries(fields.filter((f) => f in body).map((f) => [f, body[f] === "" ? undefined : body[f]]));

  router.param("id", (req, res, next, id) => {
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ error: "Not found" });
    next();
  });

  router.get("/", async (req, res, next) => {
    try {
      const filter = {};
      for (const f of filters) if (req.query[f] !== undefined && req.query[f] !== "") filter[f] = req.query[f];
      if (req.query.q && searchFields.length) {
        const rx = new RegExp(String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        filter.$or = searchFields.map((f) => ({ [f]: rx }));
      }
      const limit = Math.min(1000, parseInt(req.query.limit, 10) || 500);
      let q = Model.find(filter).sort(sort).limit(limit);
      if (populate) q = q.populate(populate);
      res.json({ items: await q.lean() });
    } catch (err) {
      next(err);
    }
  });

  router.get("/:id", async (req, res, next) => {
    try {
      let q = Model.findById(req.params.id);
      if (populate) q = q.populate(populate);
      const doc = await q;
      if (!doc) return res.status(404).json({ error: "Not found" });
      res.json(doc);
    } catch (err) {
      next(err);
    }
  });

  router.post("/", async (req, res, next) => {
    try {
      res.status(201).json(await Model.create(pick(req.body)));
    } catch (err) {
      next(err);
    }
  });

  router.patch("/:id", async (req, res, next) => {
    try {
      const update = pick(req.body);
      const unset = Object.fromEntries(Object.keys(update).filter((k) => update[k] === undefined).map((k) => [k, 1]));
      Object.keys(unset).forEach((k) => delete update[k]);
      const doc = await Model.findByIdAndUpdate(
        req.params.id,
        { $set: update, ...(Object.keys(unset).length ? { $unset: unset } : {}) },
        { new: true, runValidators: true }
      );
      if (!doc) return res.status(404).json({ error: "Not found" });
      res.json(doc);
    } catch (err) {
      next(err);
    }
  });

  router.delete("/:id", async (req, res, next) => {
    try {
      const doc = await Model.findByIdAndDelete(req.params.id);
      if (!doc) return res.status(404).json({ error: "Not found" });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { crudRouter };
