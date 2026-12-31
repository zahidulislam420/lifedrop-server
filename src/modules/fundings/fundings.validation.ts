import { z } from "zod";
import { paginationSchema } from "../../lib/pagination.js";

// BDT amounts (Stripe's minimum charge for BDT is 50.00).
export const FUNDING_MIN_AMOUNT = 50;
export const FUNDING_MAX_AMOUNT = 500000;

export const createFundingSchema = z.object({
  amount: z.coerce
    .number({ message: "Enter a valid amount" })
    .finite("Enter a valid amount")
    .min(FUNDING_MIN_AMOUNT, `Minimum funding amount is ${FUNDING_MIN_AMOUNT} BDT`)
    .max(FUNDING_MAX_AMOUNT, `Maximum funding amount is ${FUNDING_MAX_AMOUNT} BDT`)
    .transform((value) => Math.round(value * 100) / 100),
});

export const verifyFundingSchema = z.object({
  sessionId: z.string().trim().min(5, "Session id is required"),
});

export const listFundingsQuerySchema = paginationSchema;

export type CreateFundingInput = z.infer<typeof createFundingSchema>;
export type VerifyFundingInput = z.infer<typeof verifyFundingSchema>;
export type ListFundingsQuery = z.infer<typeof listFundingsQuerySchema>;
