import type { Request, Response } from "express";
import { asyncHandler } from "../../lib/async-handler.js";
import * as usersService from "./users.service.js";
import type {
  ListUsersQuery,
  UpdateProfileInput,
  UpdateRoleInput,
  UpdateStatusInput,
} from "./users.validation.js";

export const updateMe = asyncHandler(async (req: Request, res: Response) => {
  const input = req.validated.body as UpdateProfileInput;
  const user = await usersService.updateProfile(String(req.user!._id), input);
  res.json({ success: true, data: user });
});

export const listUsers = asyncHandler(async (req: Request, res: Response) => {
  const query = req.validated.query as ListUsersQuery;
  const data = await usersService.listUsers(query);
  res.json({ success: true, data });
});

export const updateUserStatus = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = req.validated.params as { id: string };
    const input = req.validated.body as UpdateStatusInput;
    const user = await usersService.setUserStatus(String(req.user!._id), id, input);
    res.json({ success: true, data: user });
  },
);

export const updateUserRole = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = req.validated.params as { id: string };
    const input = req.validated.body as UpdateRoleInput;
    const user = await usersService.setUserRole(String(req.user!._id), id, input);
    res.json({ success: true, data: user });
  },
);
