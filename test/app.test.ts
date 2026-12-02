import request from "supertest";
import { createApp, SyncFunction } from "../src/app";
import {
  ProviderAuthError,
  ProviderUnavailableError,
} from "../src/domain/errors";

describe("app", () => {
  it("reports its health", async () => {
    await request(createApp()).get("/health").expect(200, { status: "ok" });
  });

  it("validates the sync request", async () => {
    await request(createApp())
      .post("/sync")
      .send({})
      .expect(400, { error: "apiKey is required" });
  });

  const syncedAccounts = [
    {
      idempotencyKey: "plan-100",
      accountNumber: "••••1234",
      employerName: "Acme Corporation",
      accountType: "401K" as const,
      planName: "Acme Retirement Savings 401(k)",
      totalBalance: 12345.67,
      vestedBalance: 11000,
      canDoRolloverOnline: true,
    },
    {
      idempotencyKey: "plan-300",
      accountNumber: "••••2468",
      employerName: "Community Health",
      accountType: "403B" as const,
      planName: "Community Health 403(b) Plan",
      totalBalance: 2000,
      vestedBalance: 1750,
      canDoRolloverOnline: true,
    },
  ];

  async function appWithSyncedAccounts() {
    const sync: jest.MockedFunction<SyncFunction> = jest.fn();
    sync.mockResolvedValue(syncedAccounts);
    const app = createApp(sync);

    await request(app).post("/sync").send({ apiKey: "test-key" }).expect(200);
    return app;
  }

  it("returns all synced accounts when accountType is omitted", async () => {
    const app = await appWithSyncedAccounts();

    const response = await request(app).get("/accounts").expect(200);

    expect(response.body.accounts).toEqual(syncedAccounts);
  });

  it("returns only accounts matching a valid accountType", async () => {
    const app = await appWithSyncedAccounts();

    const response = await request(app)
      .get("/accounts?accountType=401K")
      .expect(200);

    expect(response.body.accounts).toEqual([syncedAccounts[0]]);
  });

  it("returns an empty list when no synced account matches a valid accountType", async () => {
    const app = await appWithSyncedAccounts();

    await request(app)
      .get("/accounts?accountType=IRA")
      .expect(200, { accounts: [] });
  });

  it("returns 400 for an unsupported accountType", async () => {
    const app = await appWithSyncedAccounts();

    await request(app)
      .get("/accounts?accountType=INVALID")
      .expect(400, { error: "Invalid accountType" });
  });

  it("syncs accounts and stores them for later retrieval", async () => {
    const sync: jest.MockedFunction<SyncFunction> = jest.fn();
    sync.mockResolvedValue([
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

    const app = createApp(sync);

    await request(app)
      .post("/sync")
      .send({ apiKey: "test-key", scenario: "baseline" })
      .expect(200);

    expect(sync).toHaveBeenCalledWith({
      providerBaseUrl: expect.stringMatching(/^http:\/\/127\.0\.0\.1:/),
      apiKey: "test-key",
      scenario: "baseline",
    });

    const response = await request(app).get("/accounts").expect(200);
    expect(response.body.accounts).toHaveLength(1);
    expect(response.body.accounts[0].idempotencyKey).toBe("plan-100");
  });

  it.each([
    [new ProviderAuthError(), 401],
    [new ProviderUnavailableError("provider is down"), 503],
    [new Error("unexpected failure"), 502],
  ])("maps %s to HTTP %s", async (error, expectedStatus) => {
    const consoleError = jest.spyOn(console, "error").mockImplementation();
    const sync: jest.MockedFunction<SyncFunction> = jest.fn();
    sync.mockRejectedValue(error);

    await request(createApp(sync))
      .post("/sync")
      .send({ apiKey: "test-key" })
      .expect(expectedStatus);

    consoleError.mockRestore();
  });
});
