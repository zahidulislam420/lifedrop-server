import type { Request, Response } from "express";
import { asyncHandler } from "../../lib/async-handler.js";
import * as statsService from "./stats.service.js";

export const dashboardStats = asyncHandler(
  async (_req: Request, res: Response) => {
    const data = await statsService.getDashboardStats();
    res.json({ success: true, data });
  },
);
