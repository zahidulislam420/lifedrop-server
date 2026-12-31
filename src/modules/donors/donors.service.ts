import type { QueryFilter } from "mongoose";
import { badRequest } from "../../lib/api-error.js";
import { isValidGeo } from "../../lib/geo.js";
import { paginated, toPagination } from "../../lib/pagination.js";
import { toPublicDonorDTO, type PublicUserLike } from "../../lib/serialize.js";
import { UserModel, type User } from "../../models/user.model.js";
import type { SearchDonorsQuery } from "./donors.validation.js";

export async function searchDonors(query: SearchDonorsQuery) {
  const { page, limit, skip } = toPagination(query);

  if (!query.bloodGroup && !query.district && !query.upazila) {
    throw badRequest("Provide at least a blood group, district, or upazila");
  }
  if (query.district && query.upazila && !isValidGeo(query.district, query.upazila)) {
    throw badRequest("Upazila does not belong to the selected district");
  }

  const filter: QueryFilter<User> = {
    status: "active",
    role: { $in: ["donor", "volunteer", "admin"] },
  };
  if (query.bloodGroup) filter.bloodGroup = query.bloodGroup;
  if (query.district) filter.district = query.district;
  if (query.upazila) filter.upazila = query.upazila;

  const [donors, total] = await Promise.all([
    UserModel.find(filter)
      .select("name avatar bloodGroup district upazila role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    UserModel.countDocuments(filter),
  ]);

  return paginated(
    donors.map((d) => toPublicDonorDTO(d as unknown as PublicUserLike)),
    total,
    page,
    limit,
  );
}
