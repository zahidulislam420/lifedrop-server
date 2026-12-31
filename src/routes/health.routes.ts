import { Router } from "express";
import { dbState } from "../config/db.js";

export const healthRouter = Router();

healthRouter.get("/", (_req, res) => {
  res.json({
    success: true,
    data: { status: "ok", db: dbState() },
  });
});
