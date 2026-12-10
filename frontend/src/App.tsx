import { Link, NavLink, Route, Routes } from "react-router-dom";
import TemplateDetailPage from "./pages/TemplateDetailPage";
import VersionEditorPage from "./pages/VersionEditorPage";
import SendersPage from "./pages/SendersPage";
import SenderDetailPage from "./pages/SenderDetailPage";
import LogsPage from "./pages/LogsPage";
import ApiKeysPage from "./pages/ApiKeysPage";
import LoginPage from "./pages/LoginPage";
import { useAuth0 } from "@auth0/auth0-react";
import { setAuthHandlers } from "./lib/api";

const navItem = ({ isActive }: { isActive: boolean }) =>
  `flex items-center h-8 px-2.5 rounded-md text-[13px] font-medium transition-colors ${
    isActive
      ? "bg-gradient-to-b from-white to-neutral-100 text-neutral-900 shadow-[inset_0_1px_0_white,0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.06)]"
      : "text-neutral-500 hover:bg-black/[0.04] hover:text-neutral-800"
  }`;

function Sidebar() {
  const { user, logout } = useAuth0();
  return (
    <aside className="w-60 shrink-0 h-screen sticky top-0 flex flex-col bg-neutral-50 border-r border-black/[0.06] p-3">
      <Link to="/" className="flex items-center gap-2 px-1.5 h-9 mb-4">
        <span className="grid place-items-center size-6 rounded-md bg-neutral-800 text-neutral-50 text-xs">✉</span>
        <span className="font-semibold tracking-tight text-neutral-900">Email Service</span>
      </Link>
      <nav className="flex flex-col gap-0.5">
        <NavLink to="/" end className={navItem}>Senders</NavLink>
        <NavLink to="/logs" className={navItem}>Logs</NavLink>
        <NavLink to="/api-keys" className={navItem}>API keys</NavLink>
      </nav>
      <div className="mt-auto border-t border-black/[0.06] pt-3 px-1.5 flex items-center gap-2">
        <span className="grid place-items-center size-7 rounded-full bg-neutral-200 text-neutral-700 text-xs font-medium uppercase">
          {user?.email?.[0] ?? "?"}
        </span>
        <span className="flex-1 truncate text-xs text-neutral-500">{user?.email}</span>
        <button
          onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })}
          className="text-xs font-medium text-neutral-500 hover:text-neutral-900"
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}

export default function App() {
  const { isLoading, isAuthenticated, getAccessTokenSilently, loginWithRedirect } = useAuth0();
  // Assigned during render (not in an effect) so child queries, whose effects
  // run before this component's, always find the handlers in place.
  setAuthHandlers({ getToken: () => getAccessTokenSilently(), onUnauthorized: () => loginWithRedirect() });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-neutral-400 text-sm">
        Loading…
      </div>
    );
  }

  if (!isAuthenticated) return <LoginPage />;

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 min-w-0 px-8 py-6 max-w-6xl">
        <Routes>
          <Route path="/" element={<SendersPage />} />
          <Route path="/senders/:senderId" element={<SenderDetailPage />} />
          <Route path="/templates/:templateId" element={<TemplateDetailPage />} />
          <Route path="/versions/:versionId" element={<VersionEditorPage />} />
          <Route path="/logs" element={<LogsPage />} />
          <Route path="/api-keys" element={<ApiKeysPage />} />
        </Routes>
      </main>
    </div>
  );
}
