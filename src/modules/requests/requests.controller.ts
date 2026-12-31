import type { Request, Response } from "express";
import { asyncHandler } from "../../lib/async-handler.js";
import * as requestsService from "./requests.service.js";
import type {
  CreateRequestInput,
  ListQuery,
  PublicListQuery,
  UpdateRequestInput,
  UpdateStatusInput,
} from "./requests.validation.js";

export const listPublic = asyncHandler(async (req: Request, res: Response) => {
  const query = req.validated.query as PublicListQuery;
  const data = await requestsService.listPublic(query);
  res.json({ success: true, data });
});

export const listMine = asyncHandler(async (req: Request, res: Response) => {
  const query = req.validated.query as ListQuery;
  const data = await requestsService.listMine(String(req.user!._id), query);
  res.json({ success: true, data });
});

export const listAll = asyncHandler(async (req: Request, res: Response) => {
  const query = req.validated.query as ListQuery;
  const data = await requestsService.listAll(query);
  res.json({ success: true, data });
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.validated.params as { id: string };
  const data = await requestsService.getById(id);
  res.json({ success: true, data });
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const input = req.validated.body as CreateRequestInput;
  const data = await requestsService.createRequest(req.user!, input);
  res.status(201).json({ success: true, data });
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.validated.params as { id: string };
  const input = req.validated.body as UpdateRequestInput;
  const data = await requestsService.updateRequest(id, req.user!, input);
  res.json({ success: true, data });
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.validated.params as { id: string };
  const data = await requestsService.deleteRequest(id, req.user!);
  res.json({ success: true, data });
});

export const donate = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.validated.params as { id: string };
  const data = await requestsService.donateToRequest(id, req.user!);
  res.json({ success: true, data });
});

export const updateStatus = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.validated.params as { id: string };
  const { status } = req.validated.body as UpdateStatusInput;
  const data = await requestsService.updateRequestStatus(id, req.user!, status);
  res.json({ success: true, data });
});
