# Auth0 for the management UI/API

Replace the env-configured admin login (bcrypt + HS256 cookie session) with
Auth0. Pattern: SPA + API tokens. No social login. Signups disabled; users are
created by hand in the Auth0 dashboard. Any user with a valid token for the API
audience may use the dashboard.

## Auth0 (already exists in the tenant, reused)

- API identifier `https://ffaria/api` (the token audience).
- A post-login Action already adds the user's email to the access token.
- An Application of type Single Page Application. Either the existing one from
  the other product (add this app's origins) or a new one. Allowed Callback
  URLs, Allowed Logout URLs and Allowed Web Origins must include
  `http://localhost:5173` (Vite dev) and the production origin. Refresh Token
  Rotation on. Only the Database connection enabled; Disable Sign Ups on.

## Backend

Env:

```
AUTH0_DOMAIN=<tenant>.auth0.com
AUTH0_AUDIENCE=https://ffaria/api
AUTH0_CLIENT_ID=<spa client id>
```

`JWT_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` are removed.

`src/lib/auth.ts`:

- `requireUser` reads `Authorization: Bearer <token>`, verifies it with
  `jose.jwtVerify` (RS256) against `https://<AUTH0_DOMAIN>/.well-known/jwks.json`
  via `createRemoteJWKSet`, with `issuer = https://<AUTH0_DOMAIN>/` and
  `audience = AUTH0_AUDIENCE`. Missing/invalid token → `401 unauthenticated`.
  Missing env → `500 auth_misconfigured`.
- Sets `req.user = { sub, email }`. `email` is the top-level `email` claim,
  else the first claim whose key ends in `/email`, else `sub`.
- Exports a test hook to replace the key set with a local one
  (`createLocalJWKSet`).

`src/routes/auth.ts` keeps one public route, `GET /api/auth/config`, returning
`{ domain, clientId, audience }` from env. Login, logout and me are deleted.

`src/routes/apiKeys.ts`: `createdBy` = `req.user.email`.

Deleted: `src/scripts/hashPassword.ts`, the `auth:hash` npm script, the
`bcryptjs` and `cookie-parser` dependencies (and their `@types`), and the
`cookieParser()` middleware in `app.ts`.

## Frontend

- New dependency `@auth0/auth0-react`.
- `main.tsx` fetches `/api/auth/config`, then renders `Auth0Provider` with
  `domain`, `clientId`, `authorizationParams: { audience, redirect_uri:
  window.location.origin }`, `useRefreshTokens: true`.
- `lib/api.ts`: a module-level `setTokenGetter(fn)` registered once from the
  app; `req()` awaits it and sends `Authorization: Bearer`. If the getter
  throws or the API answers 401, the registered `onUnauthorized` handler runs
  (it calls `loginWithRedirect`). The `auth` object and `AuthUser` type are
  removed.
- `lib/auth.tsx` is deleted; `App.tsx` and `LoginPage.tsx` use `useAuth0()`
  directly. `App` shows "Loading…" while `isLoading`, `LoginPage` when not
  authenticated. Nav shows `user.email` and calls
  `logout({ logoutParams: { returnTo: window.location.origin } })`.
- `LoginPage` is a card with a single "Sign in" button → `loginWithRedirect()`.
  Login errors are shown by Auth0's Universal Login, not by us.

## Tests

- `test/setup.ts` generates an RS256 key pair once, installs
  `createLocalJWKSet` into the auth module, and sets `AUTH0_DOMAIN`,
  `AUTH0_AUDIENCE`, `AUTH0_CLIENT_ID`.
- `test/helpers.ts` exports `signTestToken(overrides?)` and `authedAgent(app)`,
  which returns a supertest agent with a default `Authorization` header. Other
  route tests are unchanged.
- `test/routes/auth.test.ts` covers: no token, malformed token, wrong
  signature, wrong audience, expired token → 401; valid token → 200 and
  `createdBy` uses the email claim; `GET /api/auth/config` returns env values.

## Docs

README "Auth" section rewritten: env vars, the Auth0 dashboard checklist above,
and the endpoint list updated.

## Out of scope

- Roles/permissions (RBAC). Add when a second user class exists.
- Storing users locally. The token is the only identity.
