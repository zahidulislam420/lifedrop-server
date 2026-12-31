import type { UserDoc } from "../models/user.model.js";

declare global {
  namespace Express {
    interface Request {
      user?: UserDoc;
      validated: {
        body?: unknown;
        query?: unknown;
        params?: unknown;
      };
    }
  }
}

export {};
