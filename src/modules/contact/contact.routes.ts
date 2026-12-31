import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import * as contactController from "./contact.controller.js";
import { contactSchema } from "./contact.validation.js";

export const contactRouter = Router();

contactRouter.post(
  "/",
  validate({ body: contactSchema }),
  contactController.createContact,
);
