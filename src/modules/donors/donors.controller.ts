import type { Request, Response } from "express";
import { asyncHandler } from "../../lib/async-handler.js";
import * as donorsService from "./donors.service.js";
import type { SearchDonorsQuery } from "./donors.validation.js";

export const searchDonors = asyncHandler(async (req: Request, res: Response) => {
  const query = req.validated.query as SearchDonorsQuery;
  const data = await donorsService.searchDonors(query);
  res.json({ success: true, data });
});
