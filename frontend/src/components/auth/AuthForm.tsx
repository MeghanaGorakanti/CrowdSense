import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiPost } from "@/lib/api";
import { apiErrorMessage } from "@/lib/errors";
import { beginSession } from "@/lib/session";
import type { SessionUser } from "@/lib/types";

export function AuthForm({
  mode,
  destination = "/profile",
}: {
  mode: "login" | "register";
  destination?: string;
}) {
  const register = mode === "register";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [show, setShow] = useState(false);
  const navigate = useNavigate();
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const input = {
      email: String(form.get("email") ?? "").trim(),
      password: String(form.get("password") ?? ""),
      display_name: String(form.get("display_name") ?? "").trim(),
    };
    if (register) {
      if (input.display_name.length < 1) {
        setError("Enter your name.");
        return;
      }
      if (input.display_name.length > 80) {
        setError("Use 80 characters or fewer for your name.");
        return;
      }
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (register && input.password.length < 8) {
      setError("Use at least 8 characters for your password.");
      return;
    }
    if (!register && input.password.length < 1) {
      setError("Enter your password.");
      return;
    }
    setBusy(true);
    try {
      if (register) {
        await apiPost<SessionUser>("/auth/register", {
          display_name: input.display_name,
          email: input.email,
          password: input.password,
        });
      } else {
        await apiPost<SessionUser>("/auth/login", {
          email: input.email,
          password: input.password,
        });
      }
      beginSession();
      void navigate(destination, { replace: true });
    } catch (e) {
      setError(apiErrorMessage(e, "Account access failed. Please check your details and try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="icon-tile">
          <ShieldCheck size={24} />
        </div>
        <h1>{register ? "Join CrowdSense" : "Welcome back"}</h1>
        <p>
          {register
            ? "A better visit starts with a little insight."
            : "Log in to your CrowdSense account."}
        </p>
        <form className="auth-form" onSubmit={submit} noValidate>
          {register && (
            <div className="field">
              <Label htmlFor="display_name">Your name</Label>
              <Input
                id="display_name"
                name="display_name"
                data-testid="register-name-input"
                autoComplete="name"
                placeholder="Your full name"
                maxLength={80}
                required
              />
            </div>
          )}
          <div className="field">
            <Label htmlFor="email">Email address</Label>
            <Input
              id="email"
              name="email"
              type="email"
              data-testid="auth-email-input"
              autoComplete="email"
              placeholder="you@example.com"
              required
              maxLength={254}
            />
          </div>
          <div className="field">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input
                id="password"
                name="password"
                type={show ? "text" : "password"}
                data-testid="auth-password-input"
                autoComplete={register ? "new-password" : "current-password"}
                placeholder={register ? "At least 8 characters" : "Enter your password"}
                className="pr-12"
                required
                minLength={register ? 8 : 1}
                maxLength={128}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1"
                aria-label={show ? "Hide password" : "Show password"}
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff /> : <Eye />}
              </Button>
            </div>
          </div>
          {error && (
            <div className="form-error" role="alert" data-testid="auth-error-message">
              {error}
            </div>
          )}
          <Button type="submit" className="h-11 w-full" disabled={busy} data-testid="auth-submit-button">
            {busy ? "Please wait…" : register ? "Create account" : "Log in"}
            {!busy && <ArrowRight />}
          </Button>
        </form>
        <p className="text-center mt-6">
          {register ? "Already have an account?" : "New to CrowdSense?"}{" "}
          <Link
            to={register ? "/login" : "/register"}
            className="text-primary font-semibold"
            data-testid="auth-switch-link"
          >
            {register ? "Log in" : "Create an account"}
          </Link>
        </p>
      </div>
    </main>
  );
}
