import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import * as chatController from "./chat.controller.js";
import { chatRequestSchema } from "./chat.validation.js";

export const chatRouter = Router();

chatRouter.post(
  "/",
  validate({ body: chatRequestSchema }),
  chatController.sendMessage,
);
