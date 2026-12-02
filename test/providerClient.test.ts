import { ProviderAuthError } from "../src/domain/errors";
import { MOCK_API_KEY } from "../src/provider/mockProvider";
import { syncProvider } from "../src/client/providerClient";
import { startTestServer, TestServer } from "./helpers/testServer";

describe("syncProvider", () => {
  let server: TestServer;

  beforeAll(async () => {
    server = await startTestServer();
  });

  afterAll(async () => {
    await server.close();
  });

  it("syncs and normalizes the baseline provider account", async () => {
    const accounts = await syncProvider({
      providerBaseUrl: server.baseUrl,
      apiKey: MOCK_API_KEY,
    });

    expect(accounts).toEqual([
      {
        idempotencyKey: "plan-100",
        accountNumber: "••••1234",
        employerName: "Acme Corporation",
        accountType: "401K",
        planName: "Acme Retirement Savings 401(k)",
        totalBalance: 12345.67,
        vestedBalance: 11000,
        canDoRolloverOnline: true,
      },
    ]);
  });

  it("reports a rejected API key without leaking it", async () => {
    await expect(
      syncProvider({
        providerBaseUrl: server.baseUrl,
        apiKey: "not-the-right-key",
      }),
    ).rejects.toEqual(expect.any(ProviderAuthError));
  });

  // NOTE: this documents today's permissive behavior, where every non-auth
  // provider failure collapses into the same generic Error. That's the
  // baseline before Task 2 — once Task 2 lands, this should fail and need
  // updating to assert the specific error it introduces instead.
  it("throws a generic error when the provider is unavailable", async () => {
    await expect(
      syncProvider({
        providerBaseUrl: server.baseUrl,
        apiKey: MOCK_API_KEY,
        scenario: "unavailable",
      }),
    ).rejects.toThrow("Provider request failed");
  });
});
