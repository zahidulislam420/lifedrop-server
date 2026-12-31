import type { Request, Response } from "express";
import { asyncHandler } from "../../lib/async-handler.js";
import { ContactModel } from "../../models/contact.model.js";
import type { ContactInput } from "./contact.validation.js";

export const createContact = asyncHandler(
  async (req: Request, res: Response) => {
    const input = req.validated.body as ContactInput;
    const doc = await ContactModel.create(input);
    res.status(201).json({
      success: true,
      data: { id: String(doc._id), message: "Thank you! We will get back to you soon." },
    });
  },
);
