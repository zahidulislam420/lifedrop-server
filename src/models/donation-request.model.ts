import { Schema, model, type InferSchemaType } from "mongoose";
import { BLOOD_GROUPS, REQUEST_STATUSES } from "../lib/constants.js";

const donationRequestSchema = new Schema(
  {
    requester: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    recipientName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    recipientDistrict: { type: String, required: true, trim: true },
    recipientUpazila: { type: String, required: true, trim: true },
    hospitalName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    fullAddress: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 200,
    },
    bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
    donationDate: { type: String, required: true },
    donationTime: { type: String, required: true },
    requestMessage: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 1000,
    },
    status: {
      type: String,
      enum: REQUEST_STATUSES,
      default: "pending",
      index: true,
    },
    donor: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);

donationRequestSchema.index({ status: 1, createdAt: -1 });
donationRequestSchema.index({ requester: 1, createdAt: -1 });
donationRequestSchema.index({
  bloodGroup: 1,
  recipientDistrict: 1,
  status: 1,
});

export type DonationRequest = InferSchemaType<typeof donationRequestSchema>;
export const DonationRequestModel = model(
  "DonationRequest",
  donationRequestSchema,
);
