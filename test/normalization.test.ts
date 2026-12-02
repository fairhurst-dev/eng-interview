import {
  normalizeAccountType,
  parseCurrency,
} from "../src/client/normalization";

describe("parseCurrency", () => {
  it.each([
    ["$12,345.67", 12345.67],
    ["$0.00", 0],
    [" 1,250 ", 1250],
  ])("parses %s", (value, expected) => {
    expect(parseCurrency(value)).toBe(expected);
  });

  it("rejects text that is not a balance", () => {
    expect(() => parseCurrency("not available")).toThrow(
      "Unable to parse currency value",
    );
  });
});

describe("normalizeAccountType", () => {
  it.each([
    ["Acme Savings 401(k)", "401K"],
    ["Community 403(b) plan", "403B"],
    ["Governmental 457-b", "457B"],
    ["Traditional IRA", "IRA"],
    ["Pension benefit", "UNKNOWN"],
  ] as const)("maps %s to %s", (value, expected) => {
    expect(normalizeAccountType(value)).toBe(expected);
  });
});
