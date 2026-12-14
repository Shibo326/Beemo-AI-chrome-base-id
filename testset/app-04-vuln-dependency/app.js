import express from "express";
import lodash from "lodash";

export function createApp() {
  const app = express();
  app.use(express.json());
  // Planted test hole: dependency pinned to lodash@4.17.15,
  // which has a published prototype-pollution advisory (GHSA-29mw-wpgm-hmrw).
  app.post("/merge", (req, res) => {
    const merged = lodash.merge({}, req.body ?? {});
    res.json(merged);
  });
  app.get("/health", (req, res) => {
    res.json({ ok: true, lodash: lodash.VERSION });
  });
  return app;
}
