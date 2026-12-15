import { useState } from "react";
import { Link, Navigate } from "react-router";
import { useAuth } from "../components/auth/AuthContext";
import Button from "../components/layout/Button";
import ErrorMessage from "../components/layout/ErrorMessage";

function LoginPage() {
  const { isAdmin, login } = useAuth();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  //Wait for the login check so an admin doesn't see the form flash before the redirect
  if (isAdmin === null) {
    return null;
  }

  //Also how a successful login leaves the page: login() sets isAdmin
  if (isAdmin) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      await login(password);
    } catch (err) {
      setError((err as Error).message);
      setIsSubmitting(false);
    }
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
  };

  return (
    <main className="grid min-h-dvh grid-cols-1 place-items-center px-[5%] py-10">
      <div className="bg-panel border-line w-full max-w-md rounded-sm border">
        <div className="bg-braid bg-page h-5.5 bg-repeat-x" />
        <div className="flex flex-col gap-6 p-6 md:p-8">
          <h1 className="text-5xl">Log in</h1>
          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            {/* The server ignores it. Password managers need a username to save and fill the password */}
            <input
              type="text"
              name="username"
              autoComplete="username"
              value="admin"
              readOnly
              hidden
            />
            <label className="field-label">
              Password
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={handlePasswordChange}
                className="bg-page"
              />
            </label>
            {error && <ErrorMessage>{error}</ErrorMessage>}
            <Button type="submit" variant="primary" isDisabled={isSubmitting}>
              {isSubmitting ? "Logging in..." : "Log in"}
            </Button>
          </form>
          <Link to="/" className="self-start underline underline-offset-4">
            Back to books
          </Link>
        </div>
      </div>
    </main>
  );
}

export default LoginPage;
