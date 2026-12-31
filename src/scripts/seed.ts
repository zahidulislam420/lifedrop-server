import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { connectDb, disconnectDb } from "../config/db.js";
import { env } from "../config/env.js";
import { BLOOD_GROUPS, type BloodGroup } from "../lib/constants.js";
import { DonationRequestModel } from "../models/donation-request.model.js";
import { FundingModel } from "../models/funding.model.js";
import { UserModel } from "../models/user.model.js";
import type { RequestStatus } from "../lib/constants.js";

interface SeedUser {
  name: string;
  email: string;
  password: string;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
  role: "donor" | "volunteer" | "admin";
  status: "active" | "blocked";
}

function avatarFor(name: string): string {
  const encoded = encodeURIComponent(name);
  return `https://ui-avatars.com/api/?name=${encoded}&background=b91c1c&color=ffffff&size=128`;
}

const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (days: number) => new Date(Date.now() + days * DAY);
const isoDate = (d: Date) => d.toISOString().slice(0, 10);

async function seed() {
  await connectDb();

  if (env.SEED_RESET) {
    await Promise.all([
      UserModel.deleteMany({}),
      DonationRequestModel.deleteMany({}),
      FundingModel.deleteMany({}),
    ]);
    console.log("🧹 Cleared users, requests and fundings (SEED_RESET=true)");
  }

  const adminEmail = env.SEED_ADMIN_EMAIL.toLowerCase();
  const donorPassword = "Donor@12345";

  const users: SeedUser[] = [
    {
      name: "LifeDrop Admin",
      email: adminEmail,
      password: env.SEED_ADMIN_PASSWORD,
      bloodGroup: "O+",
      district: "Dhaka",
      upazila: "Savar",
      role: "admin",
      status: "active",
    },
    {
      name: "Nusrat Jahan",
      email: "volunteer@lifedrop.app",
      password: "Volunteer@12345",
      bloodGroup: "A+",
      district: "Dhaka",
      upazila: "Dhamrai",
      role: "volunteer",
      status: "active",
    },
    {
      name: "Rahim Uddin",
      email: "rahim@example.com",
      password: donorPassword,
      bloodGroup: "O+",
      district: "Dhaka",
      upazila: "Savar",
      role: "donor",
      status: "active",
    },
    {
      name: "Ayesha Siddika",
      email: "ayesha@example.com",
      password: donorPassword,
      bloodGroup: "A-",
      district: "Chattogram",
      upazila: "Patiya",
      role: "donor",
      status: "active",
    },
    {
      name: "Tanvir Hasan",
      email: "tanvir@example.com",
      password: donorPassword,
      bloodGroup: "B+",
      district: "Khulna",
      upazila: "Dumuria",
      role: "donor",
      status: "active",
    },
    {
      name: "Farhana Akter",
      email: "farhana@example.com",
      password: donorPassword,
      bloodGroup: "AB+",
      district: "Rajshahi",
      upazila: "Paba",
      role: "donor",
      status: "active",
    },
    {
      name: "Sabbir Ahmed",
      email: "sabbir@example.com",
      password: donorPassword,
      bloodGroup: "O-",
      district: "Sylhet",
      upazila: "Jaintiapur",
      role: "donor",
      status: "active",
    },
    {
      name: "Mim Akter",
      email: "mim@example.com",
      password: donorPassword,
      bloodGroup: "B-",
      district: "Barishal",
      upazila: "Babuganj",
      role: "donor",
      status: "active",
    },
    {
      name: "Imran Kabir",
      email: "imran@example.com",
      password: donorPassword,
      bloodGroup: "A+",
      district: "Rangpur",
      upazila: "Gangachara",
      role: "donor",
      status: "active",
    },
    {
      name: "Sumaiya Islam",
      email: "sumaiya@example.com",
      password: donorPassword,
      bloodGroup: "AB-",
      district: "Mymensingh",
      upazila: "Trishal",
      role: "donor",
      status: "blocked",
    },
  ];

  const userByEmail = new Map<string, { id: string; name: string }>();

  for (const u of users) {
    const existing = await UserModel.findOne({ email: u.email });
    if (existing) {
      if (u.role === "admin") {
        existing.passwordHash = await bcrypt.hash(u.password, 12);
        existing.role = "admin";
        existing.status = "active";
        await existing.save();
      }
      userByEmail.set(u.email, { id: String(existing._id), name: existing.name });
      continue;
    }
    const created = await UserModel.create({
      name: u.name,
      email: u.email,
      passwordHash: await bcrypt.hash(u.password, 12),
      avatar: avatarFor(u.name),
      bloodGroup: u.bloodGroup,
      district: u.district,
      upazila: u.upazila,
      role: u.role,
      status: u.status,
    });
    userByEmail.set(u.email, { id: String(created._id), name: created.name });
  }
  console.log(`👤 Users ensured: ${userByEmail.size}`);

  // ---- Donation requests -------------------------------------------------
  const requestCount = await DonationRequestModel.countDocuments();
  if (requestCount === 0) {
    const requesters = [
      "rahim@example.com",
      "ayesha@example.com",
      "tanvir@example.com",
      "farhana@example.com",
      "sabbir@example.com",
      "mim@example.com",
    ];

    const requestSeeds: Array<{
      recipientName: string;
      recipientDistrict: string;
      recipientUpazila: string;
      hospitalName: string;
      fullAddress: string;
      bloodGroup: string;
      daysAhead: number;
      time: string;
      requestMessage: string;
      status: RequestStatus;
      createdAt: Date;
      donorEmail?: string;
    }> = [
      {
        recipientName: "Kamal Hossain",
        recipientDistrict: "Dhaka",
        recipientUpazila: "Savar",
        hospitalName: "Savar Upazila Health Complex",
        fullAddress: "Savar Bus Stand Road, Savar, Dhaka",
        bloodGroup: "O+",
        daysAhead: 1,
        time: "10:00",
        requestMessage: "My father needs O+ blood for a surgery tomorrow morning. Please help.",
        status: "pending",
        createdAt: daysFromNow(-0.2),
      },
      {
        recipientName: "Shirin Sultana",
        recipientDistrict: "Chattogram",
        recipientUpazila: "Patiya",
        hospitalName: "Patiya Upazila Health Complex",
        fullAddress: "Station Road, Patiya, Chattogram",
        bloodGroup: "A-",
        daysAhead: 2,
        time: "14:30",
        requestMessage: "Urgent A- blood needed for a thalassemia patient.",
        status: "pending",
        createdAt: daysFromNow(-1),
      },
      {
        recipientName: "Jahanara Begum",
        recipientDistrict: "Khulna",
        recipientUpazila: "Dumuria",
        hospitalName: "Dumuria Upazila Health Complex",
        fullAddress: "Bazar Road, Dumuria, Khulna",
        bloodGroup: "B+",
        daysAhead: 3,
        time: "09:00",
        requestMessage: "Need B+ blood for an emergency C-section. Family is arranging donors.",
        status: "pending",
        createdAt: daysFromNow(-3),
      },
      {
        recipientName: "Abdul Karim",
        recipientDistrict: "Rajshahi",
        recipientUpazila: "Paba",
        hospitalName: "Rajshahi Medical College Hospital",
        fullAddress: "Medical College Road, Rajshahi",
        bloodGroup: "O-",
        daysAhead: 4,
        time: "11:00",
        requestMessage: "O- blood required for an accident victim at RMCH.",
        status: "pending",
        createdAt: daysFromNow(-5),
      },
      {
        recipientName: "Ruma Khatun",
        recipientDistrict: "Sylhet",
        recipientUpazila: "Jaintiapur",
        hospitalName: "Jaintiapur Upazila Health Complex",
        fullAddress: "Jaintiapur Bazar, Sylhet",
        bloodGroup: "AB+",
        daysAhead: 0,
        time: "16:00",
        requestMessage: "AB+ blood needed for a patient with dengue complications today.",
        status: "inprogress",
        createdAt: daysFromNow(-6),
        donorEmail: "imran@example.com",
      },
      {
        recipientName: "Nazmul Islam",
        recipientDistrict: "Barishal",
        recipientUpazila: "Babuganj",
        hospitalName: "Sher-e-Bangla Medical College Hospital",
        fullAddress: "Band Road, Barishal",
        bloodGroup: "B-",
        daysAhead: 1,
        time: "13:00",
        requestMessage: "B- blood urgently needed for a surgery patient.",
        status: "inprogress",
        createdAt: daysFromNow(-8),
        donorEmail: "rahim@example.com",
      },
      {
        recipientName: "Hazrat Ali",
        recipientDistrict: "Rangpur",
        recipientUpazila: "Gangachara",
        hospitalName: "Rangpur Medical College Hospital",
        fullAddress: "Dhap Bazar Road, Rangpur",
        bloodGroup: "A+",
        daysAhead: -4,
        time: "10:30",
        requestMessage: "A+ blood needed for a road accident patient. Thank you to all donors.",
        status: "done",
        createdAt: daysFromNow(-12),
        donorEmail: "ayesha@example.com",
      },
      {
        recipientName: "Laila Yasmin",
        recipientDistrict: "Mymensingh",
        recipientUpazila: "Trishal",
        hospitalName: "Mymensingh Medical College Hospital",
        fullAddress: "Charpara, Mymensingh",
        bloodGroup: "O+",
        daysAhead: 2,
        time: "15:30",
        requestMessage: "Need O+ blood for a patient undergoing dialysis.",
        status: "canceled",
        createdAt: daysFromNow(-15),
      },
      {
        recipientName: "Mostafa Kamal",
        recipientDistrict: "Dhaka",
        recipientUpazila: "Dhamrai",
        hospitalName: "Dhamrai Upazila Health Complex",
        fullAddress: "Dhamrai Bus Stand, Dhaka",
        bloodGroup: "B+",
        daysAhead: 1,
        time: "12:00",
        requestMessage: "B+ blood needed for a patient in the ICU.",
        status: "pending",
        createdAt: daysFromNow(-2),
      },
      {
        recipientName: "Rehana Parvin",
        recipientDistrict: "Chattogram",
        recipientUpazila: "Patiya",
        hospitalName: "Chattogram Medical College Hospital",
        fullAddress: "KB Aman Ali Road, Chattogram",
        bloodGroup: "AB-",
        daysAhead: 5,
        time: "09:30",
        requestMessage: "AB- blood required for an upcoming operation.",
        status: "pending",
        createdAt: daysFromNow(-19),
      },
      {
        recipientName: "Sohag Mia",
        recipientDistrict: "Khulna",
        recipientUpazila: "Dumuria",
        hospitalName: "Khulna Medical College Hospital",
        fullAddress: "Sonadanga, Khulna",
        bloodGroup: "A+",
        daysAhead: -10,
        time: "11:30",
        requestMessage: "A+ blood was needed for an emergency surgery. Successfully completed.",
        status: "done",
        createdAt: daysFromNow(-35),
        donorEmail: "rahim@example.com",
      },
      {
        recipientName: "Taslima Begum",
        recipientDistrict: "Rajshahi",
        recipientUpazila: "Paba",
        hospitalName: "Rajshahi Medical College Hospital",
        fullAddress: "Rajshahi",
        bloodGroup: "O+",
        daysAhead: 1,
        time: "10:00",
        requestMessage: "O+ blood needed for a pregnant mother.",
        status: "inprogress",
        createdAt: daysFromNow(-50),
        donorEmail: "imran@example.com",
      },
    ];

    for (let i = 0; i < requestSeeds.length; i++) {
      const r = requestSeeds[i];
      const requester = userByEmail.get(requesters[i % requesters.length])!;
      const donor = r.donorEmail ? userByEmail.get(r.donorEmail) : undefined;
      const doc = await DonationRequestModel.create({
        requester: requester.id,
        recipientName: r.recipientName,
        recipientDistrict: r.recipientDistrict,
        recipientUpazila: r.recipientUpazila,
        hospitalName: r.hospitalName,
        fullAddress: r.fullAddress,
        bloodGroup: (BLOOD_GROUPS as readonly string[]).includes(r.bloodGroup)
          ? (r.bloodGroup as BloodGroup)
          : ("O+" as const),
        donationDate: isoDate(daysFromNow(r.daysAhead)),
        donationTime: r.time,
        requestMessage: r.requestMessage,
        status: r.status,
        donor: donor?.id ?? null,
      });
      await DonationRequestModel.updateOne(
        { _id: doc._id },
        { $set: { createdAt: r.createdAt } },
        { timestamps: false },
      );
    }
    console.log(`🩸 Donation requests created: ${requestSeeds.length}`);
  } else {
    console.log(`🩸 Donation requests already exist (${requestCount}), skipping`);
  }

  // ---- Fundings ----------------------------------------------------------
  const fundingCount = await FundingModel.countDocuments();
  if (fundingCount === 0) {
    const funders = [
      "rahim@example.com",
      "ayesha@example.com",
      "tanvir@example.com",
      "farhana@example.com",
      "sabbir@example.com",
      "mim@example.com",
      "imran@example.com",
    ];
    const amounts = [100, 250, 500, 150, 1000, 200, 300, 50, 400, 600, 120, 750];
    for (let i = 0; i < amounts.length; i++) {
      const u = userByEmail.get(funders[i % funders.length])!;
      const createdAt = daysFromNow(-(i * 9 + 1));
      const doc = await FundingModel.create({
        user: u.id,
        userName: u.name,
        amount: amounts[i],
        currency: env.PAYMENT_CURRENCY.toLowerCase(),
        paymentMethod: "demo",
        transactionId: `seed_${randomUUID()}`,
        status: "completed",
      });
      await FundingModel.updateOne(
        { _id: doc._id },
        { $set: { createdAt } },
        { timestamps: false },
      );
    }
    console.log(`💳 Fundings created: ${amounts.length}`);
  } else {
    console.log(`💳 Fundings already exist (${fundingCount}), skipping`);
  }

  console.log("\nSeed complete. Login credentials:");
  console.log(`  Admin:     ${adminEmail} / ${env.SEED_ADMIN_PASSWORD}`);
  console.log("  Volunteer: volunteer@lifedrop.app / Volunteer@12345");
  console.log(`  Donors:    rahim@example.com (and others) / ${donorPassword}`);
}

seed()
  .catch((err) => {
    console.error("❌ Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDb().catch(() => undefined);
  });
