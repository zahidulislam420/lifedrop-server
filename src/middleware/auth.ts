import type { NextFunction, Request, RequestHandler, Response } from "express";
import { COOKIE_NAME, type UserRole } from "../lib/constants.js";
import { forbidden, unauthorized } from "../lib/api-error.js";
import { verifyToken } from "../lib/jwt.js";
import { UserModel } from "../models/user.model.js";

function extractToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    return header.slice(7).trim() || null;
  }
  const cookieToken = (req.cookies as Record<string, string> | undefined)?.[
    COOKIE_NAME
  ];
  return cookieToken || null;
}

export const requireAuth: RequestHandler = async (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  try {
    const token = extractToken(req);
    if (!token) throw unauthorized();

    let payload;
    try {
      payload = verifyToken(token);
    } catch {
      throw unauthorized("Session expired or invalid. Please log in again.");
    }

    const user = await UserModel.findById(payload.sub);
    if (!user) throw unauthorized("Account no longer exists");
    if (user.status === "blocked") {
      throw forbidden("Your account has been blocked. Contact an administrator.");
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};

export function requireRole(...roles: UserRole[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role as UserRole)) {
      return next(forbidden());
    }
    next();
  };
}
