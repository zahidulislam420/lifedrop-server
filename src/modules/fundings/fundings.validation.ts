import { z } from "zod";
import { paginationSchema } from "../../lib/pagination.js";

export const createFundingSchema = z.object({
  amount: z.coerce
    .number()
    .min(1, "Minimum funding amount is 1")
    .max(100000, "Maximum funding amount is 100000"),
});

export const verifyFundingSchema = z.object({
  sessionId: z.string().trim().min(5, "Session id is required"),
});

export const listFundingsQuerySchema = paginationSchema;

export type CreateFundingInput = z.infer<typeof createFundingSchema>;
export type VerifyFundingInput = z.infer<typeof verifyFundingSchema>;
export type ListFundingsQuery = z.infer<typeof listFundingsQuerySchema>;
