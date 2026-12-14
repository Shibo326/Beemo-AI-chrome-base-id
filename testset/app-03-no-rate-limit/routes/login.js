import express from "express";

// Planted test hole: login endpoint with no rate limiting.
const router = express.Router();

router.post("/login", (req, res) => {
  const { username, password } = req.body ?? {};
  if (!username || !password) {
    res.status(400).json({ error: "credentials required" });
    return;
  }
  res.json({ token: "fake-session-token" });
});

export default router;
