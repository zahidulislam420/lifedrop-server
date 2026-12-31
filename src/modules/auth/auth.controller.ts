import type { Request, Response } from "express";
import { asyncHandler } from "../../lib/async-handler.js";
import { clearAuthCookie, setAuthCookie } from "../../lib/cookies.js";
import { toUserDTO, type UserLike } from "../../lib/serialize.js";
import * as authService from "./auth.service.js";
import type { LoginInput, RegisterInput } from "./auth.validation.js";

export const register = asyncHandler(async (req: Request, res: Response) => {
  const input = req.validated.body as RegisterInput;
  const { token, user } = await authService.registerUser(input);
  setAuthCookie(res, token);
  res.status(201).json({ success: true, data: user });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const input = req.validated.body as LoginInput;
  const { token, user } = await authService.loginUser(input);
  setAuthCookie(res, token);
  res.json({ success: true, data: user });
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  clearAuthCookie(res);
  res.json({ success: true, data: { message: "Logged out" } });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  res.json({
    success: true,
    data: toUserDTO(req.user as unknown as UserLike),
  });
});
