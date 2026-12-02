export type AccountType = "401K" | "403B" | "457B" | "IRA" | "UNKNOWN";

export interface NormalizedAccount {
  idempotencyKey: string;
  accountNumber: string;
  employerName: string;
  accountType: AccountType;
  planName: string;
  totalBalance: number;
  vestedBalance: number;
  canDoRolloverOnline: boolean;
}
