import { z } from "zod";
import {
  BLOOD_GROUPS,
  USER_ROLES,
  USER_STATUSES,
} from "../../lib/constants.js";
import { isValidGeo } from "../../lib/geo.js";
import { paginationSchema } from "../../lib/pagination.js";

export const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Invalid identifier");

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    avatar: z.string().min(1).optional(),
    bloodGroup: z.enum(BLOOD_GROUPS).optional(),
    district: z.string().trim().min(1).optional(),
    upazila: z.string().trim().min(1).optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.district !== undefined &&
      data.upazila !== undefined &&
      !isValidGeo(data.district, data.upazila)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["upazila"],
        message: "Upazila does not belong to the selected district",
      });
    }
  });

export const listUsersQuerySchema = paginationSchema.extend({
  status: z.enum(USER_STATUSES).optional(),
  role: z.enum(USER_ROLES).optional(),
  search: z.string().trim().max(80).optional(),
});

export const updateStatusSchema = z.object({
  status: z.enum(USER_STATUSES),
});

export const updateRoleSchema = z.object({
  role: z.enum(USER_ROLES),
});

export const idParamsSchema = z.object({ id: objectIdSchema });

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;
