import { describe, expect, it } from "vitest";
import { createAccountQueryClient, mayShowAccount } from "./account-query-cache";

describe("authenticated account cache boundary", () => {
  it("never shares synthetic vehicles between cache instances", async () => {
    const previous = createAccountQueryClient();
    const next = createAccountQueryClient();
    const key = ["vehicles"];
    previous.setQueryData(key, [{ name: "synthetic previous vehicle" }]);
    expect(next.getQueryData(key)).toBeUndefined();
    previous.clear();
    // Even an old callback completing after departure can only write to its old client.
    previous.setQueryData(key, [{ name: "synthetic late result" }]);
    expect(next.getQueryData(key)).toBeUndefined();
    next.setQueryData(key, [{ name: "synthetic next vehicle" }]);
    expect(next.getQueryData(key)).toEqual([{ name: "synthetic next vehicle" }]);
    previous.clear();
    next.clear();
  });
  it("hides the old route during sign-out or account transition", () => {
    expect(mayShowAccount("fixture-a", "fixture-a")).toBe(true);
    expect(mayShowAccount("fixture-a", null)).toBe(false);
    expect(mayShowAccount("fixture-a", "fixture-b")).toBe(false);
    expect(mayShowAccount("fixture-b", "fixture-b")).toBe(true);
  });
});
