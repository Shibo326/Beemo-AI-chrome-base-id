import express from "express";
import { API_KEY, BASE_URL } from "./config.js";

export function createApp() {
  const app = express();
  app.get("/status", (req, res) => {
    res.json({ ok: true, hasKey: Boolean(API_KEY), baseUrl: BASE_URL });
  });
  return app;
}
