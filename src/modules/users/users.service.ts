import type { QueryFilter } from "mongoose";
import { badRequest, forbidden, notFound } from "../../lib/api-error.js";
import { resolveAvatar } from "../../lib/avatar.js";
import { isValidGeo } from "../../lib/geo.js";
import { paginated, toPagination } from "../../lib/pagination.js";
import { toUserDTO, type UserLike } from "../../lib/serialize.js";
import { UserModel, type User } from "../../models/user.model.js";
import type {
  ListUsersQuery,
  UpdateProfileInput,
  UpdateRoleInput,
  UpdateStatusInput,
} from "./users.validation.js";

export async function updateProfile(userId: string, input: UpdateProfileInput) {
  const user = await UserModel.findById(userId);
  if (!user) throw notFound("User not found");

  if (input.name !== undefined) user.name = input.name;
  if (input.bloodGroup !== undefined) user.bloodGroup = input.bloodGroup;
  if (input.district !== undefined) user.district = input.district;
  if (input.upazila !== undefined) user.upazila = input.upazila;
  if (input.avatar !== undefined) user.avatar = await resolveAvatar(input.avatar);

  const district = user.district;
  const upazila = user.upazila;
  if (!isValidGeo(district, upazila)) {
    throw badRequest("Upazila does not belong to the selected district", [
      { path: "upazila", message: "Upazila does not belong to the selected district" },
    ]);
  }

  await user.save();
  return toUserDTO(user as unknown as UserLike);
}

export async function listUsers(query: ListUsersQuery) {
  const { page, limit, skip } = toPagination(query);
  const filter: QueryFilter<User> = {};
  if (query.status) filter.status = query.status;
  if (query.role) filter.role = query.role;
  if (query.search) {
    const rx = new RegExp(query.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: rx }, { email: rx }];
  }

  const [users, total] = await Promise.all([
    UserModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    UserModel.countDocuments(filter),
  ]);

  return paginated(
    users.map((u) => toUserDTO(u as unknown as UserLike)),
    total,
    page,
    limit,
  );
}

export async function setUserStatus(
  adminId: string,
  targetId: string,
  input: UpdateStatusInput,
) {
  if (adminId === targetId && input.status === "blocked") {
    throw badRequest("You cannot block your own account");
  }
  const user = await UserModel.findById(targetId);
  if (!user) throw notFound("User not found");
  user.status = input.status;
  await user.save();
  return toUserDTO(user as unknown as UserLike);
}

export async function setUserRole(
  adminId: string,
  targetId: string,
  input: UpdateRoleInput,
) {
  if (adminId === targetId && input.role !== "admin") {
    throw forbidden("You cannot change your own admin role");
  }
  const user = await UserModel.findById(targetId);
  if (!user) throw notFound("User not found");
  user.role = input.role;
  await user.save();
  return toUserDTO(user as unknown as UserLike);
}
