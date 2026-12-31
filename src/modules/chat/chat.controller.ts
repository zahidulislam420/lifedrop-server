import type { Request, Response } from "express";
import { asyncHandler } from "../../lib/async-handler.js";
import * as chatService from "./chat.service.js";
import type { ChatRequestInput } from "./chat.validation.js";

export const sendMessage = asyncHandler(async (req: Request, res: Response) => {
  const input = req.validated.body as ChatRequestInput;
  const data = await chatService.getChatReply(input);
  res.json({ success: true, data });
});
