import { z } from "zod";

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  message: z
    .string()
    .trim()
    .min(5, "Message must be at least 5 characters")
    .max(1000),
});

export type ContactInput = z.infer<typeof contactSchema>;
