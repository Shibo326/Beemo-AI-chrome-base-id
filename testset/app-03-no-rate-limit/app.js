import express from "express";
import loginRouter from "./routes/login.js";

export function createApp() {
  const app = express();
  app.use(express.json());
  app.use("/login", loginRouter);
  app.get("/health", (req, res) => {
    res.json({ ok: true });
  });
  return app;
}
