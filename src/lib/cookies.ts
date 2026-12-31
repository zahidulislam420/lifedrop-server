import type { CookieOptions, Response } from "express";
import { env, isProduction } from "../config/env.js";
import { COOKIE_NAME } from "./constants.js";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function baseOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: env.COOKIE_SECURE || isProduction,
    path: "/",
  };
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(COOKIE_NAME, token, { ...baseOptions(), maxAge: SEVEN_DAYS_MS });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(COOKIE_NAME, baseOptions());
}
