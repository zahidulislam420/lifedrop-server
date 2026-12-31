import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import * as requestsController from "./requests.controller.js";
import {
  createRequestSchema,
  idParamsSchema,
  listQuerySchema,
  publicListQuerySchema,
  updateRequestSchema,
  updateStatusSchema,
} from "./requests.validation.js";

export const requestsRouter = Router();

// Public: pending requests only
requestsRouter.get(
  "/",
  validate({ query: publicListQuerySchema }),
  requestsController.listPublic,
);

// Authenticated routes (static paths before /:id)
requestsRouter.get(
  "/mine",
  requireAuth,
  validate({ query: listQuerySchema }),
  requestsController.listMine,
);

requestsRouter.get(
  "/all",
  requireAuth,
  requireRole("admin", "volunteer"),
  validate({ query: listQuerySchema }),
  requestsController.listAll,
);

requestsRouter.post(
  "/",
  requireAuth,
  validate({ body: createRequestSchema }),
  requestsController.create,
);

requestsRouter.get(
  "/:id",
  requireAuth,
  validate({ params: idParamsSchema }),
  requestsController.getOne,
);

requestsRouter.patch(
  "/:id",
  requireAuth,
  validate({ params: idParamsSchema, body: updateRequestSchema }),
  requestsController.update,
);

requestsRouter.delete(
  "/:id",
  requireAuth,
  validate({ params: idParamsSchema }),
  requestsController.remove,
);

requestsRouter.post(
  "/:id/donate",
  requireAuth,
  validate({ params: idParamsSchema }),
  requestsController.donate,
);

requestsRouter.patch(
  "/:id/status",
  requireAuth,
  validate({ params: idParamsSchema, body: updateStatusSchema }),
  requestsController.updateStatus,
);
