import express, { Express, Request } from "express";
import { NormalizedAccount } from "./domain/account";
import { ProviderAuthError, ProviderUnavailableError } from "./domain/errors";
import { createMockProviderRouter } from "./provider/mockProvider";
import { syncProvider, SyncProviderOptions } from "./client/providerClient";

export type SyncFunction = (
  options: SyncProviderOptions,
) => Promise<NormalizedAccount[]>;

function requestBaseUrl(req: Request): string {
  return `${req.protocol}://${req.get("host")}`;
}

export function createApp(sync: SyncFunction = syncProvider): Express {
  const app = express();
  app.use(express.json());
  app.use("/mock-provider", createMockProviderRouter());

  let accounts: NormalizedAccount[] = [];

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.post("/sync", async (req, res) => {
    const { apiKey, scenario } = req.body as Record<string, unknown>;

    if (typeof apiKey !== "string" || apiKey.length === 0) {
      res.status(400).json({ error: "apiKey is required" });
      return;
    }

    try {
      const options: SyncProviderOptions = {
        providerBaseUrl: requestBaseUrl(req),
        apiKey,
      };
      if (typeof scenario === "string") options.scenario = scenario;

      accounts = await sync(options);
      res.json({ accounts });
    } catch (error) {
      if (error instanceof ProviderAuthError) {
        res.status(401).json({ error: error.message });
        return;
      }

      if (error instanceof ProviderUnavailableError) {
        res.status(503).json({ error: error.message });
        return;
      }

      if (error instanceof Error) {
        console.error("Unexpected sync failure", {
          name: error.name,
          message: error.message,
          stack: error.stack,
        });
      } else {
        console.error("Unexpected sync failure", {
          thrownValueType: typeof error,
        });
      }

      res.status(502).json({ error: "Unexpected sync failure" });
    }
  });

  app.get("/accounts", (_req, res) => {
    res.json({ accounts });
  });

  return app;
}
