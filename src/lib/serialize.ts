import type { Types } from "mongoose";
import type { UserRole, UserStatus, BloodGroup } from "./constants.js";

export interface UserLike {
  _id: Types.ObjectId | string;
  name: string;
  email: string;
  avatar: string;
  bloodGroup: string;
  district: string;
  upazila: string;
  role: string;
  status: string;
  createdAt?: Date;
}

export interface PublicUserLike {
  _id: Types.ObjectId | string;
  name: string;
  avatar: string;
  bloodGroup: string;
  district: string;
  upazila: string;
  role: string;
}

export function toUserDTO(u: UserLike) {
  return {
    id: String(u._id),
    name: u.name,
    email: u.email,
    avatar: u.avatar,
    bloodGroup: u.bloodGroup as BloodGroup,
    district: u.district,
    upazila: u.upazila,
    role: u.role as UserRole,
    status: u.status as UserStatus,
    createdAt: u.createdAt,
  };
}

export function toPublicDonorDTO(u: PublicUserLike) {
  return {
    id: String(u._id),
    name: u.name,
    avatar: u.avatar,
    bloodGroup: u.bloodGroup as BloodGroup,
    district: u.district,
    upazila: u.upazila,
    role: u.role as UserRole,
  };
}

interface RequesterLike {
  _id: Types.ObjectId | string;
  name: string;
  email?: string;
  avatar?: string;
}

interface DonorLike {
  _id: Types.ObjectId | string;
  name: string;
  email?: string;
}

export interface RequestLike {
  _id: Types.ObjectId | string;
  requester: RequesterLike | Types.ObjectId | string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
  status: string;
  donor?: DonorLike | Types.ObjectId | string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

function isPopulated(
  value: unknown,
): value is { _id: Types.ObjectId | string; name: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    "_id" in value
  );
}

export function toRequestDTO(r: RequestLike) {
  const requester = isPopulated(r.requester)
    ? {
        id: String(r.requester._id),
        name: r.requester.name,
        email: (r.requester as RequesterLike).email ?? "",
        avatar: (r.requester as RequesterLike).avatar ?? "",
      }
    : { id: String(r.requester), name: "", email: "", avatar: "" };

  const donor = isPopulated(r.donor)
    ? {
        id: String(r.donor._id),
        name: r.donor.name,
        email: (r.donor as DonorLike).email ?? "",
      }
    : null;

  return {
    id: String(r._id),
    recipientName: r.recipientName,
    recipientDistrict: r.recipientDistrict,
    recipientUpazila: r.recipientUpazila,
    hospitalName: r.hospitalName,
    fullAddress: r.fullAddress,
    bloodGroup: r.bloodGroup as BloodGroup,
    donationDate: r.donationDate,
    donationTime: r.donationTime,
    requestMessage: r.requestMessage,
    status: r.status,
    requester,
    donor,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

/** Public request card: pending list — hides email/full address/requester id. */
export function toPublicRequestDTO(r: RequestLike) {
  const requester = isPopulated(r.requester)
    ? { name: r.requester.name, avatar: (r.requester as RequesterLike).avatar ?? "" }
    : { name: "", avatar: "" };
  const donor = isPopulated(r.donor) ? { name: r.donor.name } : null;

  return {
    id: String(r._id),
    recipientName: r.recipientName,
    recipientDistrict: r.recipientDistrict,
    recipientUpazila: r.recipientUpazila,
    hospitalName: r.hospitalName,
    bloodGroup: r.bloodGroup as BloodGroup,
    donationDate: r.donationDate,
    donationTime: r.donationTime,
    requestMessage: r.requestMessage,
    status: r.status,
    requester,
    donor,
    createdAt: r.createdAt,
  };
}
