import type { QueryFilter } from "mongoose";
import {
  badRequest,
  conflict,
  forbidden,
  notFound,
} from "../../lib/api-error.js";
import { isValidGeo } from "../../lib/geo.js";
import { paginated, toPagination } from "../../lib/pagination.js";
import {
  toPublicRequestDTO,
  toRequestDTO,
  type RequestLike,
} from "../../lib/serialize.js";
import {
  DonationRequestModel,
  type DonationRequest,
} from "../../models/donation-request.model.js";
import type { UserDoc } from "../../models/user.model.js";
import type {
  CreateRequestInput,
  ListQuery,
  PublicListQuery,
  UpdateRequestInput,
} from "./requests.validation.js";

const POPULATE = [
  { path: "requester", select: "name email avatar" },
  { path: "donor", select: "name email" },
];

async function findPopulated(id: string) {
  return DonationRequestModel.findById(id).populate(POPULATE);
}

export async function listPublic(query: PublicListQuery) {
  const { page, limit, skip } = toPagination(query);
  const filter: QueryFilter<DonationRequest> = { status: "pending" };
  if (query.bloodGroup) filter.bloodGroup = query.bloodGroup;
  if (query.district) filter.recipientDistrict = query.district;

  const [docs, total] = await Promise.all([
    DonationRequestModel.find(filter)
      .populate(POPULATE)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    DonationRequestModel.countDocuments(filter),
  ]);

  return paginated(
    docs.map((d) => toPublicRequestDTO(d as unknown as RequestLike)),
    total,
    page,
    limit,
  );
}

export async function listMine(userId: string, query: ListQuery) {
  const { page, limit, skip } = toPagination(query);
  const filter: QueryFilter<DonationRequest> = { requester: userId };
  if (query.status) filter.status = query.status;
  if (query.bloodGroup) filter.bloodGroup = query.bloodGroup;

  const [docs, total] = await Promise.all([
    DonationRequestModel.find(filter)
      .populate(POPULATE)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    DonationRequestModel.countDocuments(filter),
  ]);

  return paginated(
    docs.map((d) => toRequestDTO(d as unknown as RequestLike)),
    total,
    page,
    limit,
  );
}

export async function listAll(query: ListQuery) {
  const { page, limit, skip } = toPagination(query);
  const filter: QueryFilter<DonationRequest> = {};
  if (query.status) filter.status = query.status;
  if (query.bloodGroup) filter.bloodGroup = query.bloodGroup;

  const [docs, total] = await Promise.all([
    DonationRequestModel.find(filter)
      .populate(POPULATE)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    DonationRequestModel.countDocuments(filter),
  ]);

  return paginated(
    docs.map((d) => toRequestDTO(d as unknown as RequestLike)),
    total,
    page,
    limit,
  );
}

export async function getById(id: string) {
  const doc = await findPopulated(id);
  if (!doc) throw notFound("Donation request not found");
  return toRequestDTO(doc as unknown as RequestLike);
}

export async function createRequest(user: UserDoc, input: CreateRequestInput) {
  if (user.status === "blocked") {
    throw forbidden("Blocked users cannot create donation requests");
  }
  const doc = await DonationRequestModel.create({
    ...input,
    requester: user._id,
    status: "pending",
    donor: null,
  });
  const populated = await findPopulated(String(doc._id));
  return toRequestDTO(populated as unknown as RequestLike);
}

export async function updateRequest(
  id: string,
  user: UserDoc,
  input: UpdateRequestInput,
) {
  const doc = await DonationRequestModel.findById(id);
  if (!doc) throw notFound("Donation request not found");

  const isOwner = String(doc.requester) === String(user._id);
  if (!isOwner && user.role !== "admin") throw forbidden();

  Object.assign(doc, input);
  if (!isValidGeo(doc.recipientDistrict, doc.recipientUpazila)) {
    throw badRequest("Upazila does not belong to the selected district", [
      {
        path: "recipientUpazila",
        message: "Upazila does not belong to the selected district",
      },
    ]);
  }
  await doc.save();
  const populated = await findPopulated(id);
  return toRequestDTO(populated as unknown as RequestLike);
}

export async function deleteRequest(id: string, user: UserDoc) {
  const doc = await DonationRequestModel.findById(id);
  if (!doc) throw notFound("Donation request not found");
  const isOwner = String(doc.requester) === String(user._id);
  if (!isOwner && user.role !== "admin") throw forbidden();
  await doc.deleteOne();
  return { id, deleted: true };
}

export async function donateToRequest(id: string, user: UserDoc) {
  const doc = await DonationRequestModel.findById(id);
  if (!doc) throw notFound("Donation request not found");
  if (String(doc.requester) === String(user._id)) {
    throw badRequest("You cannot donate to your own request");
  }
  if (doc.status !== "pending") {
    throw conflict("This request is no longer open for donations");
  }
  doc.status = "inprogress";
  doc.donor = user._id;
  await doc.save();
  const populated = await findPopulated(id);
  return toRequestDTO(populated as unknown as RequestLike);
}

export async function updateRequestStatus(
  id: string,
  user: UserDoc,
  status: "done" | "canceled",
) {
  const doc = await DonationRequestModel.findById(id);
  if (!doc) throw notFound("Donation request not found");

  const isOwner = String(doc.requester) === String(user._id);
  const isAssignedDonor = String(doc.donor ?? "") === String(user._id);
  const isAdmin = user.role === "admin";
  const isVolunteer = user.role === "volunteer";

  if (!isOwner && !isAdmin && !isVolunteer && !isAssignedDonor) {
    throw forbidden();
  }

  if (doc.status !== "inprogress") {
    const adminCancelPending =
      doc.status === "pending" && status === "canceled" && isAdmin;
    if (!adminCancelPending) {
      throw conflict(
        "Status can only be updated from in-progress (done/canceled)",
      );
    }
  }

  doc.status = status;
  await doc.save();
  const populated = await findPopulated(id);
  return toRequestDTO(populated as unknown as RequestLike);
}
