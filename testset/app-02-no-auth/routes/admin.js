import express from "express";

// Planted test hole: admin route handlers with no auth middleware anywhere.
const router = express.Router();

router.get("/users", (req, res) => {
  res.json([{ id: 1, name: "a" }, { id: 2, name: "b" }]);
});

router.post("/settings", (req, res) => {
  res.json({ updated: true });
});

router.delete("/users/:id", (req, res) => {
  res.json({ deleted: req.params.id });
});

export default router;
