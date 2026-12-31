import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import * as donorsController from "./donors.controller.js";
import { searchDonorsQuerySchema } from "./donors.validation.js";

export const donorsRouter = Router();

donorsRouter.get(
  "/",
  validate({ query: searchDonorsQuerySchema }),
  donorsController.searchDonors,
);
