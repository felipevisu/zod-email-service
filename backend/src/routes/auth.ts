import { Router } from "express";
import { h, HttpError } from "../lib/http.js";

export const auth = Router();

// GET /api/auth/config — public. The SPA reads its Auth0 settings from here so
// nothing Auth0-specific is baked into the Vite build.
auth.get(
  "/config",
  h(async (_req, res) => {
    const { AUTH0_DOMAIN, AUTH0_CLIENT_ID, AUTH0_AUDIENCE } = process.env;
    if (!AUTH0_DOMAIN || !AUTH0_CLIENT_ID || !AUTH0_AUDIENCE) {
      throw new HttpError(500, "auth_misconfigured", { missing: "AUTH0_DOMAIN / AUTH0_CLIENT_ID / AUTH0_AUDIENCE" });
    }
    res.json({ domain: AUTH0_DOMAIN, clientId: AUTH0_CLIENT_ID, audience: AUTH0_AUDIENCE });
  })
);
