import { NormalizedAccount } from "../domain/account";
import { ProviderAuthError } from "../domain/errors";
import { RawAccount } from "../provider/mockProvider";
import { normalizeAccountType, parseCurrency } from "./normalization";

export interface SyncProviderOptions {
  providerBaseUrl: string;
  apiKey: string;
  scenario?: string;
}

interface ProviderPage {
  accounts: RawAccount[];
  nextPage: number | null;
}

function toNormalizedAccount(raw: RawAccount): NormalizedAccount {
  return {
    idempotencyKey: raw.planId,
    accountNumber: raw.acctNumber,
    employerName: raw.employer,
    accountType: normalizeAccountType(raw.plan),
    planName: raw.plan,
    totalBalance: parseCurrency(raw.balanceTotal),
    vestedBalance: parseCurrency(raw.balanceVested),
    canDoRolloverOnline: raw.rolloverEligible,
  };
}

async function fetchPage(
  options: SyncProviderOptions,
  page: number,
): Promise<ProviderPage> {
  const url = new URL("/mock-provider/accounts", options.providerBaseUrl);
  url.searchParams.set("page", String(page));
  if (options.scenario) url.searchParams.set("scenario", options.scenario);

  const response = await fetch(url, {
    headers: { "x-api-key": options.apiKey },
  });

  if (response.status === 401) {
    throw new ProviderAuthError();
  }

  if (!response.ok) {
    throw new Error("Provider request failed");
  }

  return (await response.json()) as ProviderPage;
}

export async function syncProvider(
  options: SyncProviderOptions,
): Promise<NormalizedAccount[]> {
  const page = await fetchPage(options, 1);
  return page.accounts.map(toNormalizedAccount);
}
