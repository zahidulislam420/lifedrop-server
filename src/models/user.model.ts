import bcrypt from "bcryptjs";
import { Schema, model, type HydratedDocument, type Model } from "mongoose";
import {
  BLOOD_GROUPS,
  USER_ROLES,
  USER_STATUSES,
  type BloodGroup,
  type UserRole,
  type UserStatus,
} from "../lib/constants.js";

export interface User {
  name: string;
  email: string;
  passwordHash: string;
  avatar: string;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
  role: UserRole;
  status: UserStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserMethods {
  comparePassword(candidate: string): Promise<boolean>;
}

type UserModelType = Model<User, Record<string, never>, UserMethods>;

const userSchema = new Schema<User, UserModelType, UserMethods>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    avatar: { type: String, required: true },
    bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
    district: { type: String, required: true, trim: true },
    upazila: { type: String, required: true, trim: true },
    role: { type: String, enum: USER_ROLES, default: "donor" },
    status: { type: String, enum: USER_STATUSES, default: "active" },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete (ret as Record<string, unknown>).passwordHash;
        delete (ret as Record<string, unknown>).__v;
        return ret;
      },
    },
  },
);

userSchema.index({ role: 1, status: 1 });
userSchema.index({ bloodGroup: 1, district: 1, upazila: 1 });

userSchema.methods.comparePassword = function (candidate: string) {
  return bcrypt.compare(candidate, this.passwordHash);
};

export type UserDoc = HydratedDocument<User, UserMethods>;

export const UserModel = model<User, UserModelType>("User", userSchema);
