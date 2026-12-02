import request from "supertest";
import { createApp, SyncFunction } from "../src/app";
import { ProviderUnavailableError } from "../src/domain/errors";
import { MOCK_API_KEY } from "../src/provider/mockProvider";
import { syncProvider } from "../src/client/providerClient";
import { startTestServer, TestServer } from "./helpers/testServer";

/*
 * Candidate tasks
 *
 * Remove `.skip` when you start the exercise. These tests describe the required
 * observable behavior, not a required implementation. Add focused tests of your
 * own as you discover edge cases.
 */
describe.skip("candidate acceptance scenarios", () => {
  describe("Task 1: filter synced accounts by type", () => {
    it("returns only accounts of the requested type", async () => {
      const sync: SyncFunction = async () => [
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
        {
          idempotencyKey: "plan-900",
          accountNumber: "••••4444",
          employerName: "N/A",
          accountType: "IRA",
          planName: "Traditional IRA",
          totalBalance: 5000,
          vestedBalance: 5000,
          canDoRolloverOnline: true,
        },
      ];
      const app = createApp(sync);

      await request(app).post("/sync").send({ apiKey: "any-key" }).expect(200);

      const response = await request(app)
        .get("/accounts?accountType=IRA")
        .expect(200);

      expect(response.body.accounts).toEqual([
        expect.objectContaining({ idempotencyKey: "plan-900" }),
      ]);
    });

    it("returns an empty list for an accountType with no matches, not an error", async () => {
      const sync: SyncFunction = async () => [];
      const app = createApp(sync);

      await request(app).post("/sync").send({ apiKey: "any-key" }).expect(200);

      const response = await request(app)
        .get("/accounts?accountType=457B")
        .expect(200);

      expect(response.body.accounts).toEqual([]);
    });
  });

  describe("Task 2: pagination, dedup, and provider state handling", () => {
    let server: TestServer;

    beforeAll(async () => {
      server = await startTestServer();
    });

    afterAll(async () => {
      await server.close();
    });

    const sync = (scenario: string) =>
      syncProvider({
        providerBaseUrl: server.baseUrl,
        apiKey: MOCK_API_KEY,
        scenario,
      });

    it("loads all provider pages, dedupes by idempotencyKey, and preserves provider order", async () => {
      await expect(sync("paginated")).resolves.toEqual([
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
        {
          idempotencyKey: "plan-200",
          accountNumber: "••••6789",
          employerName: "Bright Labs",
          accountType: "401K",
          planName: "Bright Labs Roth 401k",
          totalBalance: 8500.25,
          vestedBalance: 8500.25,
          canDoRolloverOnline: false,
        },
        {
          idempotencyKey: "plan-300",
          accountNumber: "••••2468",
          employerName: "Community Health",
          accountType: "403B",
          planName: "Community Health 403(b) Plan",
          totalBalance: 2000,
          vestedBalance: 1750,
          canDoRolloverOnline: true,
        },
      ]);
    });

    it("succeeds with an empty list when the provider has no accounts", async () => {
      await expect(sync("empty")).resolves.toEqual([]);
    });

    it("throws a specific, actionable error when the provider is unavailable", async () => {
      await expect(sync("unavailable")).rejects.toEqual(
        expect.any(ProviderUnavailableError),
      );
    });
  });
});
