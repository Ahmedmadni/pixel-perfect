import { describe, expect, it } from "vitest";
import { googleFaultSearchUrl } from "./google-fault-search";

describe("vehicle-scoped Google fault search", () => {
  it("combines the selected car, fault and actual part number", () => {
    const url = new URL(googleFaultSearchUrl({ manufacturer: "Hyundai", model: "Elantra", model_year: 2011, engine: "1.6" }, ["p0300"], { name: "بواجي المحرك", partNumber: "ABC-123" }));
    expect(url.origin + url.pathname).toBe("https://www.google.com/search");
    expect(url.searchParams.get("q")).toBe("Hyundai Elantra 2011 1.6 P0300 بواجي المحرك ABC-123 فحص وتشخيص");
  });
  it("handles missing specifications and deduplicates codes without inventing a part", () => {
    const url = new URL(googleFaultSearchUrl({ manufacturer: null, model: "Elantra" }, ["p0171", "P0171", ""]));
    expect(url.searchParams.get("q")).toBe("Elantra P0171 أسباب العطل وتشخيصه");
  });
  it("does not send extra private vehicle fields", () => {
    const vehicle = { model: "Elantra", vin: "PRIVATE-VIN", plate_number: "PRIVATE-PLATE", name: "PRIVATE-NAME" };
    const query = new URL(googleFaultSearchUrl(vehicle, ["P0300"])).searchParams.get("q");
    expect(query).toBe("Elantra P0300 أسباب العطل وتشخيصه");
  });
});