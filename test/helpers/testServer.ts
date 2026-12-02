import { Server } from "node:http";
import { AddressInfo } from "node:net";
import { createApp } from "../../src/app";

export interface TestServer {
  baseUrl: string;
  close: () => Promise<void>;
}

export async function startTestServer(): Promise<TestServer> {
  const server = await new Promise<Server>((resolve) => {
    const listening = createApp().listen(0, "127.0.0.1", () =>
      resolve(listening),
    );
  });
  const address = server.address() as AddressInfo;

  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    close: () =>
      new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      ),
  };
}
