import { z } from "zod";
import { BLOOD_GROUPS } from "../../lib/constants.js";
import { paginationSchema } from "../../lib/pagination.js";

export const searchDonorsQuerySchema = paginationSchema.extend({
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
  district: z.string().trim().min(1).optional(),
  upazila: z.string().trim().min(1).optional(),
});

export type SearchDonorsQuery = z.infer<typeof searchDonorsQuerySchema>;
