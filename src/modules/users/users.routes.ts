import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import * as usersController from "./users.controller.js";
import {
  idParamsSchema,
  listUsersQuerySchema,
  updateProfileSchema,
  updateRoleSchema,
  updateStatusSchema,
} from "./users.validation.js";

export const usersRouter = Router();

usersRouter.use(requireAuth);

usersRouter.patch(
  "/me",
  validate({ body: updateProfileSchema }),
  usersController.updateMe,
);

usersRouter.get(
  "/",
  requireRole("admin"),
  validate({ query: listUsersQuerySchema }),
  usersController.listUsers,
);

usersRouter.patch(
  "/:id/status",
  requireRole("admin"),
  validate({ params: idParamsSchema, body: updateStatusSchema }),
  usersController.updateUserStatus,
);

usersRouter.patch(
  "/:id/role",
  requireRole("admin"),
  validate({ params: idParamsSchema, body: updateRoleSchema }),
  usersController.updateUserRole,
);
