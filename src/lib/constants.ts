export const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export const USER_ROLES = ["donor", "volunteer", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ["active", "blocked"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const REQUEST_STATUSES = [
  "pending",
  "inprogress",
  "done",
  "canceled",
] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const FUNDING_STATUSES = ["completed", "pending", "failed"] as const;
export type FundingStatus = (typeof FUNDING_STATUSES)[number];

export const COOKIE_NAME = "lifedrop_token";
