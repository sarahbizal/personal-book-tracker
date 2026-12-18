import { once } from "node:events";
import type { Server } from "node:http";
import type { Express } from "express";
import request from "supertest";
import { afterAll, expect } from "vitest";
import { app } from "../src/app.js";

//Matches ADMIN_PASSWORD_HASH in .env.test
export const TEST_PASSWORD = "test-admin-password";

const servers: Server[] = [];

//Supertest's own server listens on every address, so it can land on a port another program
//is using on 127.0.0.1. That program then answers the test. Listening there ourselves rules that out
export async function startServer(app: Express): Promise<Server> {
  const server = app.listen(0, "127.0.0.1");
  servers.push(server);
  await once(server, "listening");
  return server;
}

export const server = await startServer(app);

afterAll(() => {
  for (const server of servers) server.close();
});

export type AdminAgent = ReturnType<typeof request.agent>;

export async function loginAsAdmin(): Promise<AdminAgent> {
  const agent = request.agent(server);
  const res = await agent
    .post("/api/v1/auth/login")
    .send({ password: TEST_PASSWORD });
  expect(res.status).toBe(200);
  return agent;
}

//Deletes the session row so test runs don't pile up sessions
export async function logoutAdmin(agent: AdminAgent | undefined) {
  await agent?.post("/api/v1/auth/logout");
}

//Checks after every delete has run, so one failure doesn't leave the rest of the books behind
export async function deleteBooks(
  agent: AdminAgent,
  ids: (number | undefined)[],
) {
  const failed = [];
  for (const id of ids) {
    if (!id) continue;
    const { status } = await agent.delete(`/api/v1/books/${id}`);
    if (status !== 200) failed.push({ id, status });
  }
  expect(failed).toEqual([]);
}
