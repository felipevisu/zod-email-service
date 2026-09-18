import { Router } from "express";

export const auth = Router();

// GET /api/auth/config — public. The SPA reads its Auth0 settings from here so
// nothing Auth0-specific is baked into the Vite build.
auth.get("/config", (_req, res) => {
  res.json({
    domain: process.env.AUTH0_DOMAIN,
    clientId: process.env.AUTH0_CLIENT_ID,
    audience: process.env.AUTH0_AUDIENCE,
  });
});
