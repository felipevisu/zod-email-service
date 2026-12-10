import { useAuth0 } from "@auth0/auth0-react";
import { Button, Card } from "../components/ui";

export default function LoginPage() {
  const { loginWithRedirect, error } = useAuth0();
  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50 px-4">
      <Card className="w-full max-w-sm p-6">
        <div className="mb-6 text-center">
          <div className="font-semibold tracking-tight text-neutral-900 text-lg">✉ Email Service</div>
          <p className="text-sm text-neutral-500 mt-1">Sign in to manage templates and logs</p>
        </div>
        {error && <p className="text-sm text-red-600 mb-4">{error.message}</p>}
        <Button onClick={() => loginWithRedirect()} className="w-full justify-center">
          Sign in
        </Button>
      </Card>
    </div>
  );
}
