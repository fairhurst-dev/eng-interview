import { AccountType } from "../domain/account";

export function parseCurrency(value: string): number {
  const normalized = value.trim().replace(/[$,\s]/g, "");
  const amount = Number(normalized);

  if (!Number.isFinite(amount)) {
    throw new Error(`Unable to parse currency value: ${value}`);
  }

  return amount;
}

export function normalizeAccountType(value: string): AccountType {
  const normalized = value.toLowerCase().replace(/[().\s-]/g, "");

  if (normalized.includes("401k")) return "401K";
  if (normalized.includes("403b")) return "403B";
  if (normalized.includes("457b")) return "457B";
  if (normalized.includes("ira")) return "IRA";
  return "UNKNOWN";
}
