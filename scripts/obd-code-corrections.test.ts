import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
// The importer is a standalone Node script shared with its regression tests.
// @ts-expect-error Standalone JavaScript module has no generated declaration.
import { applyObdCodeCorrections } from "./obd-code-corrections.mjs";

describe("reviewed standard OBD definitions", () => {
  it("corrects upstream P0300 to random/multiple cylinder misfire on every import", () => {
    const rows = applyObdCodeCorrections([{ code: "P0300", description: "Cylinder 12 Contribution/Range Fault", category: "P" }]);
    expect(rows).toEqual([{ code: "P0300", description: "فقد اشتعال (تقطيع) عشوائي أو متعدد في أسطوانات المحرك", category: "P" }]);
    expect(applyObdCodeCorrections(rows)).toEqual(rows);
  });

  it("bundles the corrected P0300 definition for offline imports", () => {
    const rows = JSON.parse(readFileSync(new URL("../data/obd-codes.json", import.meta.url), "utf8")) as { code: string; description: string; category: string }[];
    expect(rows.filter(row => row.code === "P0300")).toEqual([{ code: "P0300", description: "فقد اشتعال (تقطيع) عشوائي أو متعدد في أسطوانات المحرك", category: "P" }]);
  });

  it("leaves unrelated standard definitions untouched", () => {
    const row = { code: "P0171", description: "System Too Lean (Bank 1)", category: "P" };
    expect(applyObdCodeCorrections([row])).toEqual([row]);
  });
});