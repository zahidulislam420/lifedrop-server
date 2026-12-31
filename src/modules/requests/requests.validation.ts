import { z } from "zod";
import { BLOOD_GROUPS, REQUEST_STATUSES } from "../../lib/constants.js";
import { isValidGeo } from "../../lib/geo.js";
import { paginationSchema } from "../../lib/pagination.js";

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
  .refine((v) => !Number.isNaN(new Date(`${v}T00:00:00Z`).getTime()), "Invalid date");

const timeString = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm format");

const requestFields = {
  recipientName: z
    .string()
    .trim()
    .min(2, "Recipient name is required")
    .max(80),
  recipientDistrict: z.string().trim().min(1, "Select a district"),
  recipientUpazila: z.string().trim().min(1, "Select an upazila"),
  hospitalName: z.string().trim().min(2, "Hospital name is required").max(120),
  fullAddress: z.string().trim().min(2, "Full address is required").max(200),
  bloodGroup: z.enum(BLOOD_GROUPS, { message: "Select a blood group" }),
  donationDate: dateString,
  donationTime: timeString,
  requestMessage: z
    .string()
    .trim()
    .min(5, "Write a short message")
    .max(1000),
};

export const createRequestSchema = z
  .object(requestFields)
  .superRefine((data, ctx) => {
    if (!isValidGeo(data.recipientDistrict, data.recipientUpazila)) {
      ctx.addIssue({
        code: "custom",
        path: ["recipientUpazila"],
        message: "Upazila does not belong to the selected district",
      });
    }
  });

export const updateRequestSchema = z
  .object({
    recipientName: requestFields.recipientName.optional(),
    recipientDistrict: requestFields.recipientDistrict.optional(),
    recipientUpazila: requestFields.recipientUpazila.optional(),
    hospitalName: requestFields.hospitalName.optional(),
    fullAddress: requestFields.fullAddress.optional(),
    bloodGroup: requestFields.bloodGroup.optional(),
    donationDate: dateString.optional(),
    donationTime: timeString.optional(),
    requestMessage: requestFields.requestMessage.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

export const updateStatusSchema = z.object({
  status: z.enum(["done", "canceled"]),
});

export const idParamsSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid identifier"),
});

export const publicListQuerySchema = paginationSchema.extend({
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
  district: z.string().trim().min(1).optional(),
});

export const listQuerySchema = paginationSchema.extend({
  status: z.enum(REQUEST_STATUSES).optional(),
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
});

export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type UpdateRequestInput = z.infer<typeof updateRequestSchema>;
export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;
export type PublicListQuery = z.infer<typeof publicListQuerySchema>;
export type ListQuery = z.infer<typeof listQuerySchema>;
