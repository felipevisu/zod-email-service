import { generateKeyPair, exportJWK, createLocalJWKSet } from "jose";
import { useKeySet } from "../src/lib/auth.js";

process.env.AUTH0_DOMAIN = "test.auth0.com";
process.env.AUTH0_AUDIENCE = "https://ffaria/api";
process.env.AUTH0_CLIENT_ID = "test-client-id";
// Unrelated to auth: sender credentials at rest are AES-sealed with a key
// derived from JWT_SECRET (src/lib/crypto.ts). Still required until that's migrated off the name.
process.env.JWT_SECRET = "test-jwt-secret";
// SEND_API_KEY intentionally left unset: the send gate is open in test mode.

export const TEST_EMAIL = "admin@example.com";
export const TEST_KID = "test-key";

// One RS256 key pair per test file: tokens are signed with the private key and
// the auth module verifies them against the public key instead of Auth0's JWKS.
const { publicKey, privateKey } = await generateKeyPair("RS256");
const jwk = await exportJWK(publicKey);
useKeySet(createLocalJWKSet({ keys: [{ ...jwk, kid: TEST_KID, alg: "RS256", use: "sig" }] }));

export const TEST_PRIVATE_KEY = privateKey;
