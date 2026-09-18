import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import { TEST_EMAIL } from "../setup.js";
import { signTestToken, authedAgent } from "../helpers.js";

// createApp pulls in the prisma-backed routers; mock prisma so importing is safe.
const { prismaMock } = vi.hoisted(() => {
  const m = () => ({
    findMany: vi.fn(),
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    count: vi.fn(),
    groupBy: vi.fn(),
  });
  return {
    prismaMock: { sender: m(), category: m(), template: m(), version: m(), emailLog: m(), apiKey: m() },
  };
});
vi.mock("../../src/lib/prisma.js", () => ({ prisma: prismaMock }));

const { createApp } = await import("../../src/app.js");
const { emailOf } = await import("../../src/lib/auth.js");
const app = createApp();

const bearer = (t: string) => ({ Authorization: `Bearer ${t}` });

describe("requireUser (bearer token guard)", () => {
  it("401s without a token", async () => {
    const res = await request(app).get("/api/senders");
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("unauthenticated");
  });

  it("401s on a garbage token", async () => {
    const res = await request(app).get("/api/senders").set(bearer("not.a.jwt"));
    expect(res.status).toBe(401);
  });

  it("401s on a non-Bearer Authorization header", async () => {
    const token = await signTestToken();
    const res = await request(app).get("/api/senders").set("Authorization", `Basic ${token}`);
    expect(res.status).toBe(401);
  });

  it("401s on the wrong audience", async () => {
    const token = await signTestToken({}, { audience: "https://other/api" });
    const res = await request(app).get("/api/senders").set(bearer(token));
    expect(res.status).toBe(401);
  });

  it("401s on the wrong issuer", async () => {
    const token = await signTestToken({}, { issuer: "https://evil.auth0.com/" });
    const res = await request(app).get("/api/senders").set(bearer(token));
    expect(res.status).toBe(401);
  });

  it("401s on an expired token", async () => {
    const token = await signTestToken({}, { expiresAt: Math.floor(Date.now() / 1000) - 60 });
    const res = await request(app).get("/api/senders").set(bearer(token));
    expect(res.status).toBe(401);
  });

  it("401s on a token with a tampered payload", async () => {
    const [h, , s] = (await signTestToken()).split(".");
    const forged = Buffer.from(JSON.stringify({ sub: "auth0|x", email: "x@y.z" })).toString("base64url");
    const res = await request(app).get("/api/senders").set(bearer(`${h}.${forged}.${s}`));
    expect(res.status).toBe(401);
  });

  it("lets a valid token through", async () => {
    prismaMock.sender.findMany.mockResolvedValue([]);
    const agent = await authedAgent(app);
    const res = await agent.get("/api/senders");
    expect(res.status).toBe(200);
  });

  it("500s auth_misconfigured when AUTH0_DOMAIN is missing", async () => {
    const saved = process.env.AUTH0_DOMAIN;
    delete process.env.AUTH0_DOMAIN;
    try {
      const res = await request(app).get("/api/senders").set(bearer(await signTestToken({}, { issuer: `https://${saved}/` })));
      expect(res.status).toBe(500);
      expect(res.body.error).toBe("auth_misconfigured");
    } finally {
      process.env.AUTH0_DOMAIN = saved;
    }
  });
});

describe("emailOf", () => {
  it("prefers the top-level email claim", () => {
    expect(emailOf({ sub: "auth0|1", email: "a@b.c", "https://ffaria/email": "z@z.z" })).toBe("a@b.c");
  });
  it("falls back to a namespaced */email claim", () => {
    expect(emailOf({ sub: "auth0|1", "https://ffaria/email": "n@s.io" })).toBe("n@s.io");
  });
  it("falls back to sub", () => {
    expect(emailOf({ sub: "auth0|1" })).toBe("auth0|1");
  });
});

describe("POST /api/api-keys createdBy", () => {
  it("records the token email", async () => {
    prismaMock.sender.findUnique.mockResolvedValue({ id: "s1" });
    prismaMock.apiKey.create.mockResolvedValue({ id: "k1" });
    const agent = await authedAgent(app);
    const res = await agent.post("/api/api-keys").send({ name: "svc", senderId: "s1", scope: "ALL" });
    expect(res.status).toBe(201);
    expect(prismaMock.apiKey.create.mock.calls[0][0].data.createdBy).toBe(TEST_EMAIL);
  });
});

describe("GET /api/auth/config", () => {
  it("is public and returns the Auth0 settings", async () => {
    const res = await request(app).get("/api/auth/config");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      domain: "test.auth0.com",
      clientId: "test-client-id",
      audience: "https://ffaria/api",
    });
  });

  it("500s auth_misconfigured when an AUTH0_* variable is missing", async () => {
    const saved = process.env.AUTH0_CLIENT_ID;
    delete process.env.AUTH0_CLIENT_ID;
    try {
      const res = await request(app).get("/api/auth/config");
      expect(res.status).toBe(500);
      expect(res.body.error).toBe("auth_misconfigured");
    } finally {
      process.env.AUTH0_CLIENT_ID = saved;
    }
  });
});
