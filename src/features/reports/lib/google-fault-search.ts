import type { PartKind } from "./technical-code-knowledge";

export interface SearchVehicle {
  manufacturer?: string | null;
  model?: string | null;
  model_year?: number | null;
  engine?: string | null;
}

export const SEARCH_PART_LABELS: Record<PartKind, string> = {
  intake: "منظومة سحب الهواء", pcv: "صمام تهوية علبة المرفق PCV",
  maf: "حساس تدفق الهواء MAF", fuel: "منظومة تغذية الوقود",
  "front-o2": "حساس الأكسجين الأمامي", plugs: "بواجي المحرك",
  coils: "ملفات الإشعال", injector: "بخاخات الوقود",
  catalyst: "المحول الحفاز", thermostat: "ثرموستات المحرك",
  "coolant-sensor": "حساس حرارة سائل التبريد",
};

/** Search sends only the selected code, public vehicle specs and selected part, never VIN or account data. */
export function googleFaultSearchUrl(vehicle: SearchVehicle, codes: string[], part?: { name: string; partNumber?: string | null }) {
  const terms = [vehicle.manufacturer, vehicle.model, vehicle.model_year, vehicle.engine,
    ...new Set(codes.map(code => code.trim().toUpperCase()).filter(Boolean)),
    part?.name, part?.partNumber, part ? "فحص وتشخيص" : "أسباب العطل وتشخيصه",
  ].filter(value => value !== null && value !== undefined && String(value).trim() !== "");
  const url = new URL("https://www.google.com/search");
  url.searchParams.set("q", terms.join(" "));
  return url.toString();
}