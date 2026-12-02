import { Router } from "express";

export const MOCK_API_KEY = "use-ai-well-integrations";

const scenarios = ["baseline", "paginated", "empty", "unavailable"] as const;
type Scenario = (typeof scenarios)[number];

function scenarioFrom(value: unknown): Scenario {
  return scenarios.includes(value as Scenario)
    ? (value as Scenario)
    : "baseline";
}

export interface RawAccount {
  planId: string;
  acctNumber: string;
  employer: string;
  plan: string;
  balanceTotal: string;
  balanceVested: string;
  rolloverEligible: boolean;
}

function account(
  planId: string,
  acctNumber: string,
  employer: string,
  plan: string,
  balanceTotal: string,
  balanceVested: string,
  rolloverEligible: boolean,
): RawAccount {
  return {
    planId,
    acctNumber,
    employer,
    plan,
    balanceTotal,
    balanceVested,
    rolloverEligible,
  };
}

export function createMockProviderRouter(): Router {
  const router = Router();

  router.get("/accounts", (req, res) => {
    if (req.headers["x-api-key"] !== MOCK_API_KEY) {
      res
        .status(401)
        .json({ error: "The provider rejected the supplied API key" });
      return;
    }

    const scenario = scenarioFrom(req.query.scenario);
    const page = Number(req.query.page ?? 1);

    if (scenario === "unavailable") {
      res
        .status(503)
        .json({ error: "Account information is temporarily unavailable" });
      return;
    }

    if (scenario === "empty") {
      res.json({ accounts: [], nextPage: null });
      return;
    }

    if (scenario === "paginated") {
      if (page === 1) {
        res.json({
          accounts: [
            account(
              "plan-100",
              "••••1234",
              "Acme Corporation",
              "Acme Retirement Savings 401(k)",
              "$12,345.67",
              "$11,000.00",
              true,
            ),
            account(
              "plan-200",
              "••••6789",
              "Bright Labs",
              "Bright Labs Roth 401k",
              "$8,500.25",
              "$8,500.25",
              false,
            ),
          ],
          nextPage: 2,
        });
        return;
      }

      if (page === 2) {
        res.json({
          accounts: [
            account(
              "plan-200",
              "••••6789",
              "Bright Labs",
              "Bright Labs Roth 401k",
              "$8,500.25",
              "$8,500.25",
              false,
            ),
            account(
              "plan-300",
              "••••2468",
              "Community Health",
              "Community Health 403(b) Plan",
              "$2,000.00",
              "$1,750.00",
              true,
            ),
          ],
          nextPage: null,
        });
        return;
      }

      res.json({ accounts: [], nextPage: null });
      return;
    }

    res.json({
      accounts: [
        account(
          "plan-100",
          "••••1234",
          "Acme Corporation",
          "Acme Retirement Savings 401(k)",
          "$12,345.67",
          "$11,000.00",
          true,
        ),
      ],
      nextPage: null,
    });
  });

  return router;
}
