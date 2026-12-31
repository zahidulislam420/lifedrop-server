import bcrypt from "bcryptjs";
import { conflict, forbidden, unauthorized } from "../../lib/api-error.js";
import { resolveAvatar } from "../../lib/avatar.js";
import { signToken } from "../../lib/jwt.js";
import { toUserDTO, type UserLike } from "../../lib/serialize.js";
import { UserModel } from "../../models/user.model.js";
import type { LoginInput, RegisterInput } from "./auth.validation.js";

export async function registerUser(input: RegisterInput) {
  const existing = await UserModel.findOne({ email: input.email }).lean();
  if (existing) throw conflict("An account with this email already exists");

  const avatar = await resolveAvatar(input.avatar);
  const passwordHash = await bcrypt.hash(input.password, 12);

  const user = await UserModel.create({
    name: input.name,
    email: input.email,
    passwordHash,
    avatar,
    bloodGroup: input.bloodGroup,
    district: input.district,
    upazila: input.upazila,
    role: "donor",
    status: "active",
  });

  const token = signToken({ sub: String(user._id), role: user.role });
  return { token, user: toUserDTO(user as unknown as UserLike) };
}

export async function loginUser(input: LoginInput) {
  const user = await UserModel.findOne({ email: input.email }).select(
    "+passwordHash",
  );
  if (!user) throw unauthorized("Invalid email or password");

  const ok = await user.comparePassword(input.password);
  if (!ok) throw unauthorized("Invalid email or password");

  if (user.status === "blocked") {
    throw forbidden("Your account has been blocked. Contact an administrator.");
  }

  const token = signToken({ sub: String(user._id), role: user.role });
  return { token, user: toUserDTO(user as unknown as UserLike) };
}
