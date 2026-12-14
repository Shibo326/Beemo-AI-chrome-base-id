import express from "express";

export function createApp() {
  const app = express();
  app.get("/health", (req, res) => {
    res.json({ ok: true, app: "app-05-clean" });
  });
  app.get("/time", (req, res) => {
    res.json({ now: new Date().toISOString() });
  });
  return app;
}
