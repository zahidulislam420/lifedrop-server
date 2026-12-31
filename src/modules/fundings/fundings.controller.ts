import type { Request, Response } from "express";
import { asyncHandler } from "../../lib/async-handler.js";
import * as fundingsService from "./fundings.service.js";
import type {
  CreateFundingInput,
  ListFundingsQuery,
  VerifyFundingInput,
} from "./fundings.validation.js";

export const listFundings = asyncHandler(async (req: Request, res: Response) => {
  const query = req.validated.query as ListFundingsQuery;
  const data = await fundingsService.listFundings(query);
  res.json({ success: true, data });
});

export const checkout = asyncHandler(async (req: Request, res: Response) => {
  const input = req.validated.body as CreateFundingInput;
  const data = await fundingsService.createCheckout(req.user!, input);
  res.status(201).json({ success: true, data });
});

export const verify = asyncHandler(async (req: Request, res: Response) => {
  const input = req.validated.body as VerifyFundingInput;
  const data = await fundingsService.verifyCheckout(req.user!, input);
  res.json({ success: true, data });
});
