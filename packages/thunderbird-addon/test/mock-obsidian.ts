// The shared mock server in place of Obsidian, and a connection to it as pairing gives it
import { pair, type Connection } from "@quiet-tasks/app-client";
import { MockServer, type MockOptions } from "@quiet-tasks/app-client/mock";

export const startMock = (options: MockOptions = {}): Promise<MockServer> => new MockServer({ port: 0, autoApproveMs: 0, ...options }).start();

export async function connectTo(mock: MockServer): Promise<Connection> {
  const result = await pair({ name: "Thunderbird", kind: "thunderbird", ports: [mock.port], pollMs: 5 }).result;
  if (result.state !== "approved") throw new Error(`Pairing ended with "${result.state}"`);
  return result.connection;
}
