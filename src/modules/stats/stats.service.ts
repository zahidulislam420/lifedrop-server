import { env } from "../../config/env.js";
import { FundingModel } from "../../models/funding.model.js";
import { DonationRequestModel } from "../../models/donation-request.model.js";
import { UserModel } from "../../models/user.model.js";

function startOfDay(d: Date): Date {
  const c = new Date(d);
  c.setHours(0, 0, 0, 0);
  return c;
}

function addDays(d: Date, n: number): Date {
  const c = new Date(d);
  c.setDate(c.getDate() + n);
  return c;
}

function startOfWeek(d: Date): Date {
  const c = startOfDay(d);
  const day = c.getDay(); // 0 Sun
  return addDays(c, -day);
}

function startOfMonth(d: Date): Date {
  const c = startOfDay(d);
  c.setDate(1);
  return c;
}

function dayLabel(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function monthLabel(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "short" });
}

export async function getDashboardStats() {
  const now = new Date();
  const dayStarts: Date[] = [];
  for (let i = 6; i >= 0; i--) dayStarts.push(addDays(startOfDay(now), -i));

  const weekStarts: Date[] = [];
  const currentWeekStart = startOfWeek(now);
  for (let i = 5; i >= 0; i--) weekStarts.push(addDays(currentWeekStart, -7 * i));

  const monthStarts: Date[] = [];
  for (let i = 5; i >= 0; i--) {
    const m = startOfMonth(now);
    m.setMonth(m.getMonth() - i);
    monthStarts.push(m);
  }

  const [totalUsers, totalDonors, totalRequests, requests, fundingAgg] =
    await Promise.all([
      UserModel.countDocuments(),
      UserModel.countDocuments({ role: "donor" }),
      DonationRequestModel.countDocuments(),
      DonationRequestModel.find({}, "status createdAt").lean(),
      FundingModel.aggregate<{ _id: null; total: number }>([
        { $match: { status: "completed", currency: env.PAYMENT_CURRENCY } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
    ]);

  const requestsByStatus = requests.reduce<Record<string, number>>(
    (acc, r) => {
      acc[r.status] = (acc[r.status] ?? 0) + 1;
      return acc;
    },
    { pending: 0, inprogress: 0, done: 0, canceled: 0 },
  );

  const countRange = (starts: Date[], nextStart: (i: number) => Date) =>
    starts.map((start, i) => {
      const end = nextStart(i);
      const count = requests.filter((r) => {
        const t = new Date(r.createdAt as Date).getTime();
        return t >= start.getTime() && t < end.getTime();
      }).length;
      return { label: dayLabel(start), count };
    });

  const daily = countRange(dayStarts, (i) =>
    i === dayStarts.length - 1 ? addDays(startOfDay(now), 1) : dayStarts[i + 1],
  );

  const weekly = weeklyLabels(weekStarts).map((label, i) => {
    const start = weekStarts[i];
    const end = addDays(start, 7);
    const count = requests.filter((r) => {
      const t = new Date(r.createdAt as Date).getTime();
      return t >= start.getTime() && t < end.getTime();
    }).length;
    return { label, count };
  });

  const monthly = monthStarts.map((start, i) => {
    const end =
      i === monthStarts.length - 1
        ? addDays(startOfMonth(now), 32)
        : monthStarts[i + 1];
    const count = requests.filter((r) => {
      const t = new Date(r.createdAt as Date).getTime();
      return t >= start.getTime() && t < end.getTime();
    }).length;
    return { label: monthLabel(start), count };
  });

  return {
    totalUsers,
    totalDonors,
    totalFunding: fundingAgg[0]?.total ?? 0,
    currency: env.PAYMENT_CURRENCY,
    totalRequests,
    requestsByStatus,
    chart: { daily, weekly, monthly },
  };
}

function weeklyLabels(weekStarts: Date[]): string[] {
  return weekStarts.map((d, i) =>
    i === weekStarts.length - 1 ? "This week" : `Wk ${dayLabel(d)}`,
  );
}
