import geoData from "../data/bd-geo.json" with { type: "json" };

export interface District {
  name: string;
  upazilas: string[];
}

const districts = geoData as District[];
const districtMap = new Map(districts.map((d) => [d.name, d]));

export function listDistricts(): District[] {
  return districts;
}

export function isValidDistrict(district: string): boolean {
  return districtMap.has(district);
}

export function isValidUpazila(district: string, upazila: string): boolean {
  const d = districtMap.get(district);
  return !!d && d.upazilas.includes(upazila);
}

export function isValidGeo(district: string, upazila: string): boolean {
  return isValidUpazila(district, upazila);
}
