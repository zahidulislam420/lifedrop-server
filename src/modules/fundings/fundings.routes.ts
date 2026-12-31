import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import * as fundingsController from "./fundings.controller.js";
import {
  createFundingSchema,
  listFundingsQuerySchema,
  verifyFundingSchema,
} from "./fundings.validation.js";

export const fundingsRouter = Router();

fundingsRouter.use(requireAuth);

fundingsRouter.get(
  "/",
  validate({ query: listFundingsQuerySchema }),
  fundingsController.listFundings,
);

fundingsRouter.post(
  "/checkout",
  validate({ body: createFundingSchema }),
  fundingsController.checkout,
);

fundingsRouter.post(
  "/verify",
  validate({ body: verifyFundingSchema }),
  fundingsController.verify,
);
