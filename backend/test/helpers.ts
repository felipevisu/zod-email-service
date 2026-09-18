import request from "supertest";
import type { Express } from "express";
import { SignJWT, type JWTPayload } from "jose";
import { TEST_EMAIL, TEST_KID, TEST_PRIVATE_KEY } from "./setup.js";

type TokenOpts = { issuer?: string; audience?: string; expiresAt?: string | number };

/** Signs an Auth0-shaped access token with the test key. Override claims/opts to build bad tokens. */
export async function signTestToken(claims: JWTPayload = {}, opts: TokenOpts = {}) {
  return new SignJWT({ email: TEST_EMAIL, ...claims })
    .setProtectedHeader({ alg: "RS256", kid: TEST_KID })
    .setSubject("auth0|test-user")
    .setIssuer(opts.issuer ?? `https://${process.env.AUTH0_DOMAIN}/`)
    .setAudience(opts.audience ?? process.env.AUTH0_AUDIENCE!)
    .setIssuedAt()
    .setExpirationTime(opts.expiresAt ?? "1h")
    .sign(TEST_PRIVATE_KEY);
}

/** A supertest agent that sends a valid bearer token on every request. */
export async function authedAgent(app: Express) {
  const agent = request.agent(app);
  agent.set("Authorization", `Bearer ${await signTestToken()}`);
  return agent;
}
