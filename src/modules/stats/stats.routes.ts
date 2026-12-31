import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import * as statsController from "./stats.controller.js";

export const statsRouter = Router();

statsRouter.get(
  "/dashboard",
  requireAuth,
  requireRole("admin", "volunteer"),
  statsController.dashboardStats,
);
