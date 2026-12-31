import { randomUUID } from "node:crypto";
import Stripe from "stripe";
import type { Types } from "mongoose";
import { env } from "../../config/env.js";
import { badRequest, forbidden, notFound } from "../../lib/api-error.js";
import { paginated, toPagination } from "../../lib/pagination.js";
import { FundingModel } from "../../models/funding.model.js";
import type { UserDoc } from "../../models/user.model.js";
import type {
  CreateFundingInput,
  ListFundingsQuery,
  VerifyFundingInput,
} from "./fundings.validation.js";

let stripeClient: Stripe | null = null;
function getStripe(): Stripe | null {
  if (!env.STRIPE_SECRET_KEY) return null;
  if (!stripeClient) stripeClient = new Stripe(env.STRIPE_SECRET_KEY);
  return stripeClient;
}

interface FundingLike {
  _id: Types.ObjectId | string;
  user: Types.ObjectId | string;
  userName: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  transactionId: string;
  status: string;
  createdAt?: Date;
}

function toFundingDTO(f: FundingLike) {
  return {
    id: String(f._id),
    userId: String(f.user),
    userName: f.userName,
    amount: f.amount,
    currency: f.currency,
    paymentMethod: f.paymentMethod,
    transactionId: f.transactionId,
    status: f.status,
    date: f.createdAt,
  };
}

export async function listFundings(query: ListFundingsQuery) {
  const { page, limit, skip } = toPagination(query);

  // Only completed contributions in the configured currency count toward the list and totals.
  const match = { status: "completed" as const, currency: env.PAYMENT_CURRENCY };

  const [docs, total, sumAgg] = await Promise.all([
    FundingModel.find(match)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    FundingModel.countDocuments(match),
    FundingModel.aggregate<{ _id: null; total: number }>([
      { $match: match },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
  ]);

  return {
    ...paginated(
      docs.map((d) => toFundingDTO(d as unknown as FundingLike)),
      total,
      page,
      limit,
    ),
    totalAmount: sumAgg[0]?.total ?? 0,
    currency: env.PAYMENT_CURRENCY,
  };
}

export async function createCheckout(user: UserDoc, input: CreateFundingInput) {
  const stripe = getStripe();

  if (!stripe) {
    const funding = await FundingModel.create({
      user: user._id,
      userName: user.name,
      amount: input.amount,
      currency: env.PAYMENT_CURRENCY,
      paymentMethod: "demo",
      transactionId: `demo_${randomUUID()}`,
      status: "completed",
    });
    return { mode: "demo" as const, funding: toFundingDTO(funding as unknown as FundingLike) };
  }

  // Stripe expects the amount in the currency's smallest unit (paisa for BDT, cents for USD).
  const amountInSmallestUnit = Math.round(input.amount * 100);
  const metadata = {
    userId: String(user._id),
    userName: user.name,
    amount: input.amount.toFixed(2),
    currency: env.PAYMENT_CURRENCY,
  };

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    client_reference_id: String(user._id),
    customer_email: user.email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: env.PAYMENT_CURRENCY,
          unit_amount: amountInSmallestUnit,
          product_data: {
            name: "LifeDrop — Blood Donation Fund",
            description: `Support from ${user.name}`,
          },
        },
      },
    ],
    metadata,
    payment_intent_data: { metadata },
    success_url: `${env.CLIENT_ORIGIN}/dashboard/funding?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${env.CLIENT_ORIGIN}/dashboard/funding?canceled=1`,
  });

  if (!session.url) throw badRequest("Could not start checkout");
  return { mode: "stripe" as const, url: session.url };
}

export async function verifyCheckout(user: UserDoc, input: VerifyFundingInput) {
  const stripe = getStripe();
  if (!stripe) throw badRequest("Stripe is not configured");

  let session: Stripe.Checkout.Session;
  try {
    session = await stripe.checkout.sessions.retrieve(input.sessionId);
  } catch (error) {
    if (error instanceof Stripe.errors.StripeError) {
      throw badRequest("Checkout session could not be found or has expired");
    }
    throw error;
  }
  if (!session) throw notFound("Checkout session not found");

  // A session can only ever be confirmed by the account that created it.
  if (session.metadata?.userId !== String(user._id)) {
    throw forbidden("This payment does not belong to your account");
  }

  if (session.payment_status !== "paid") {
    throw badRequest("Payment has not been completed");
  }

  const existing = await FundingModel.findOne({ transactionId: session.id });
  if (existing) {
    if (String(existing.user) !== String(user._id)) {
      throw forbidden("This payment does not belong to your account");
    }
    return toFundingDTO(existing as unknown as FundingLike);
  }

  const amount = Math.round(session.amount_total ?? 0) / 100;
  if (!Number.isFinite(amount) || amount <= 0) {
    throw badRequest("Payment amount is invalid");
  }

  try {
    const funding = await FundingModel.create({
      user: user._id,
      userName: user.name,
      amount,
      currency: (session.currency ?? env.PAYMENT_CURRENCY).toLowerCase(),
      paymentMethod: "stripe",
      transactionId: session.id,
      status: "completed",
    });
    return toFundingDTO(funding as unknown as FundingLike);
  } catch (error) {
    // Two concurrent verifies for the same session: return the row the other one created.
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      const duplicate = await FundingModel.findOne({ transactionId: session.id });
      if (duplicate) return toFundingDTO(duplicate as unknown as FundingLike);
    }
    throw error;
  }
}
