import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodType } from "zod";
import { ApiError, type FieldError } from "../lib/api-error.js";

interface ValidateSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

export function validate(schemas: ValidateSchemas): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const errors: FieldError[] = [];
    const validated: Request["validated"] = {};

    for (const key of ["body", "query", "params"] as const) {
      const schema = schemas[key];
      if (!schema) continue;
      const result = schema.safeParse(req[key] ?? {});
      if (result.success) {
        validated[key] = result.data;
      } else {
        for (const issue of result.error.issues) {
          errors.push({
            path: [key, ...issue.path.map(String)].join("."),
            message: issue.message,
          });
        }
      }
    }

    if (errors.length > 0) {
      return next(new ApiError(422, "Validation failed", errors));
    }

    req.validated = validated;
    next();
  };
}
