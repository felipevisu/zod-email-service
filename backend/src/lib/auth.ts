import { Request, Response, NextFunction } from "express";
import { createRemoteJWKSet, jwtVerify, type JWTPayload, type JWTVerifyGetKey } from "jose";
import { HttpError } from "./http.js";

export type SessionUser = { sub: string; email: string };

// Issuer/audience come from env; missing values are a deploy error, not a 401.
function config() {
  const domain = process.env.AUTH0_DOMAIN;
  const audience = process.env.AUTH0_AUDIENCE;
  if (!domain || !audience) {
    throw new HttpError(500, "auth_misconfigured", { missing: "AUTH0_DOMAIN / AUTH0_AUDIENCE" });
  }
  return { domain, issuer: `https://${domain}/`, audience };
}

// Auth0's signing keys, fetched (and cached by jose) on first use.
let keys: JWTVerifyGetKey | undefined;
function keySet(domain: string): JWTVerifyGetKey {
  keys ??= createRemoteJWKSet(new URL(`https://${domain}/.well-known/jwks.json`));
  return keys;
}

// Test hook: verify against a local key set instead of the tenant's JWKS.
export function useKeySet(k: JWTVerifyGetKey) {
  keys = k;
}

// Email lives in a top-level claim or a namespaced one added by an Auth0 Action.
export function emailOf(payload: JWTPayload): string {
  if (typeof payload.email === "string") return payload.email;
  for (const [k, v] of Object.entries(payload)) {
    if (k.endsWith("/email") && typeof v === "string") return v;
  }
  return payload.sub ?? "";
}

export async function verifyToken(token: string): Promise<SessionUser | null> {
  const { domain, issuer, audience } = config();
  try {
    const { payload } = await jwtVerify(token, keySet(domain), { issuer, audience, algorithms: ["RS256"] });
    return payload.sub ? { sub: payload.sub, email: emailOf(payload) } : null;
  } catch {
    return null;
  }
}

// Gate for the management API: requires a valid Auth0 access token.
export async function requireUser(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization ?? "";
    const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
    const user = token ? await verifyToken(token) : null;
    if (!user) throw new HttpError(401, "unauthenticated");
    (req as Request & { user?: SessionUser }).user = user;
    next();
  } catch (e) {
    next(e);
  }
}
