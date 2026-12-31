import { z } from "zod";

export const chatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(4000),
});

export const chatRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Message cannot be empty")
    .max(1000, "Message must be 1000 characters or fewer"),
  history: z.array(chatMessageSchema).max(10).optional().default([]),
});

export type ChatRequestInput = z.infer<typeof chatRequestSchema>;
export type ChatTurn = z.infer<typeof chatMessageSchema>;
