import { z } from "zod";

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export interface Pagination {
  page: number;
  limit: number;
  skip: number;
}

export function toPagination(q: { page: number; limit: number }): Pagination {
  return { page: q.page, limit: q.limit, skip: (q.page - 1) * q.limit };
}

export function paginated<T>(
  items: T[],
  total: number,
  page: number,
  limit: number,
) {
  return {
    items,
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}
