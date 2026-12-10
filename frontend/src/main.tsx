import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Auth0Provider } from "@auth0/auth0-react";
import App from "./App";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

type Auth0Config = { domain: string; clientId: string; audience: string };

// Auth0 settings live in backend env and are fetched at boot, so the same
// build runs against any tenant.
fetch("/api/auth/config")
  .then((r) => {
    if (!r.ok) throw new Error(`GET /api/auth/config failed: ${r.status}`);
    return r.json();
  })
  .then((config: Auth0Config) => {
    ReactDOM.createRoot(document.getElementById("root")!).render(
      <React.StrictMode>
        <Auth0Provider
          domain={config.domain}
          clientId={config.clientId}
          useRefreshTokens
          // With the default memory cache the refresh token is lost on every reload and the
          // SDK falls back to a third-party-cookie iframe that modern browsers block, so
          // users would see the login page on every reload.
          cacheLocation="localstorage"
          authorizationParams={{ audience: config.audience, redirect_uri: window.location.origin }}
        >
          <QueryClientProvider client={queryClient}>
            <BrowserRouter>
              <App />
            </BrowserRouter>
          </QueryClientProvider>
        </Auth0Provider>
      </React.StrictMode>
    );
  })
  .catch(() => {
    document.getElementById("root")!.textContent = "Could not load auth configuration. Reload to try again.";
  });
