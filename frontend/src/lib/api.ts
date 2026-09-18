const BASE = "/api";

// Wired by <App> once Auth0 is ready: how to get a token, and what to do when
// the API (or Auth0) says we are not logged in.
let getToken: () => Promise<string | undefined> = () => Promise.reject(new Error("auth not ready"));
let onUnauthorized: () => void = () => {};
export function setAuthHandlers(h: { getToken: typeof getToken; onUnauthorized: typeof onUnauthorized }) {
  getToken = h.getToken;
  onUnauthorized = h.onUnauthorized;
}

const REDIRECT_STAMP = "auth:redirected";
let redirecting = false;

// Sends the user to Auth0 at most once per page load, and refuses to loop:
// if the previous page load already redirected and we are still getting 401s,
// the tenant and API disagree (audience/issuer) and another round trip won't help.
function unauthorized(): never {
  if (!redirecting) {
    redirecting = true;
    try {
      if (sessionStorage.getItem(REDIRECT_STAMP)) {
        sessionStorage.removeItem(REDIRECT_STAMP);
        throw new ApiError(401, {
          error: "auth_loop",
          message: "Sign-in failed: the API rejected the token. Check AUTH0_AUDIENCE / AUTH0_DOMAIN.",
        });
      }
      sessionStorage.setItem(REDIRECT_STAMP, "1");
    } catch (err) {
      if (err instanceof ApiError) throw err;
      // ignore storage failures (private mode, etc.) and fall through to redirect
    }
    onUnauthorized();
  }
  throw new ApiError(401, { error: "unauthenticated" });
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  let token: string | undefined;
  try {
    token = await getToken();
  } catch {
    token = undefined;
  }
  if (!token) {
    unauthorized();
  }
  const res = await fetch(BASE + path, {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...init?.headers },
  });
  // A 401 means the token was rejected; send the user back through Auth0.
  if (res.status === 401) unauthorized();
  try {
    sessionStorage.removeItem(REDIRECT_STAMP);
  } catch {
    // ignore storage failures
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, body);
  return body as T;
}

export class ApiError extends Error {
  constructor(public status: number, public body: any) {
    super(body?.error ?? `HTTP ${status}`);
  }
}

export const api = {
  get: <T>(p: string) => req<T>(p),
  post: <T>(p: string, body?: unknown) => req<T>(p, { method: "POST", body: JSON.stringify(body ?? {}) }),
  put: <T>(p: string, body?: unknown) => req<T>(p, { method: "PUT", body: JSON.stringify(body ?? {}) }),
  del: (p: string) => req<void>(p, { method: "DELETE" }),
};

// ---- Types (mirror the Prisma models) ----
export type SenderProvider = "SES" | "RESEND";
export type Sender = {
  id: string;
  name: string;
  email: string;
  provider: SenderProvider;
  region: string;
  hasCredentials: boolean;
};
export type Category = {
  id: string;
  slug: string;
  name: string;
  senderId: string;
  sender?: Sender;
  _count?: { templates: number };
  templates?: Template[];
};
export type Template = {
  id: string;
  slug: string;
  name: string;
  categoryId: string;
  category?: Category;
  _count?: { versions: number };
  versions?: Version[];
};
export type VersionStatus = "DRAFT" | "PUBLISHED";
export type Version = {
  id: string;
  version: number;
  templateId: string;
  subject: string;
  mjml: string;
  jsonSchema: any;
  status: VersionStatus;
  template?: Template;
};
export type RenderResult = { html: string; subject: string; errors: string[] };

export type EmailStatus = "SENT" | "FAILED";
export type EmailLog = {
  id: string;
  status: EmailStatus;
  to: string[];
  subject: string;
  category: string;
  template: string;
  version: number;
  senderEmail: string | null;
  messageId: string | null;
  dryRun: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  versionId: string | null;
  createdAt: string;
};
export type LogsResponse = { items: EmailLog[]; total: number; take: number; skip: number };
export type LogStats = { sent: number; failed: number; total: number };

export type ApiKeyScope = "ALL" | "SELECTED";
export type ApiKey = {
  id: string;
  name: string;
  prefix: string;
  hint: string;
  scope: ApiKeyScope;
  expiresAt: string | null;
  revokedAt: string | null;
  lastUsedAt: string | null;
  createdBy: string | null;
  createdAt: string;
  sender: { id: string; name: string; email: string };
  templates: { template: { id: string; slug: string; name: string } }[];
};
// Returned only by create: includes the raw key, shown to the user once.
export type CreatedApiKey = ApiKey & { key: string };

export type CreateApiKeyInput = {
  name: string;
  senderId: string;
  scope: ApiKeyScope;
  templateIds?: string[];
  expiresAt?: string; // ISO; omit for permanent
};

export const apiKeys = {
  list: () => api.get<ApiKey[]>("/api-keys"),
  create: (body: CreateApiKeyInput) => api.post<CreatedApiKey>("/api-keys", body),
  revoke: (id: string) => api.post<ApiKey>(`/api-keys/${id}/revoke`),
  remove: (id: string) => api.del(`/api-keys/${id}`),
};
