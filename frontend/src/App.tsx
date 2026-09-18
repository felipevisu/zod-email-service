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

function Nav() {
  const { user, logout } = useAuth0();
  const cls = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 rounded-md text-sm font-medium ${
      isActive ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-200"
    }`;
  return (
    <header className="border-b bg-white">
      <div className="mx-auto max-w-6xl px-4 h-14 flex items-center gap-2">
        <Link to="/" className="font-bold text-indigo-700 mr-4">
          ✉ Email Service
        </Link>
        <NavLink to="/" end className={cls}>
          Senders
        </NavLink>
        <NavLink to="/logs" className={cls}>
          Logs
        </NavLink>
        <NavLink to="/api-keys" className={cls}>
          API keys
        </NavLink>
        <div className="ml-auto flex items-center gap-3 text-sm text-slate-500">
          <span className="hidden sm:inline">{user?.email}</span>
          <button
            onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })}
            className="px-3 py-2 rounded-md font-medium text-slate-600 hover:bg-slate-200"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}

export default function App() {
  const { isLoading, isAuthenticated, getAccessTokenSilently, loginWithRedirect } = useAuth0();
  // Assigned during render (not in an effect) so child queries, whose effects
  // run before this component's, always find the handlers in place.
  setAuthHandlers({ getToken: () => getAccessTokenSilently() as Promise<string>, onUnauthorized: () => loginWithRedirect() });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400 text-sm">
        Loading…
      </div>
    );
  }

  if (!isAuthenticated) return <LoginPage />;

  return (
    <div className="min-h-screen">
      <Nav />
      <main className="mx-auto max-w-6xl px-4 py-6">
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
