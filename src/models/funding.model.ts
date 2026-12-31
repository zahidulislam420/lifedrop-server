import { Schema, model, type InferSchemaType } from "mongoose";
import { FUNDING_STATUSES } from "../lib/constants.js";

const fundingSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    userName: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0.01 },
    currency: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      default: "usd",
    },
    paymentMethod: {
      type: String,
      enum: ["stripe", "demo"],
      required: true,
    },
    transactionId: { type: String, required: true, unique: true },
    status: {
      type: String,
      enum: FUNDING_STATUSES,
      default: "completed",
    },
  },
  { timestamps: true },
);

fundingSchema.index({ createdAt: -1 });

export type Funding = InferSchemaType<typeof fundingSchema>;
export const FundingModel = model("Funding", fundingSchema);
