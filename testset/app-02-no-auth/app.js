import express from "express";
import adminRouter from "./routes/admin.js";

export function createApp() {
  const app = express();
  app.use(express.json());
  app.use("/admin", adminRouter);
  app.get("/health", (req, res) => {
    res.json({ ok: true });
  });
  return app;
}
