import { useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { UserRound, ShieldCheck, ArrowRight, LogIn } from "lucide-react";
import { apiPatch } from "@/lib/api";
import { apiErrorMessage } from "@/lib/errors";
import { useSession } from "@/lib/session";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function Profile() {
  const { user, loading } = useSession();
  const cache = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  if (loading) {
    return (
      <main className="page-content container-page">
        <p className="section-description" data-testid="profile-loading">
          Loading your account…
        </p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="page-content container-page">
        <div className="auth-card text-center" data-testid="profile-login-required">
          <div className="icon-tile mx-auto">
            <LogIn size={22} />
          </div>
          <h1 className="page-title mt-4">Log in to see your profile</h1>
          <p className="section-description">
            Your profile is private — it needs a CrowdSense account.
          </p>
          <div className="flex gap-3 justify-center mt-6 flex-wrap">
            <Link to="/login?redirect=/profile" className={buttonVariants({})}>
              Log in
            </Link>
            <Link to="/register" className={buttonVariants({ variant: "outline" })}>
              Create an account
            </Link>
          </div>
        </div>
      </main>
    );
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaved(false);
    const display_name = String(new FormData(event.currentTarget).get("display_name") ?? "").trim();
    if (display_name.length < 1) {
      setError("Enter your name.");
      return;
    }
    if (display_name.length > 80) {
      setError("Use 80 characters or fewer.");
      return;
    }
    setBusy(true);
    try {
      await apiPatch("/auth/profile", { display_name });
      await cache.invalidateQueries({ queryKey: ["me"] });
      setSaved(true);
    } catch (e) {
      setError(apiErrorMessage(e, "Your profile could not be saved. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page-content container-page">
      <div className="profile-layout">
        <aside className="profile-nav">
          <span className="page-kicker">
            <UserRound size={15} />
            YOUR ACCOUNT
          </span>
          <Link to="/profile" className={buttonVariants({ variant: "secondary" })}>
            <UserRound />
            Profile
          </Link>
          <Link to="/locations" className={buttonVariants({ variant: "ghost" })}>
            Explore locations <ArrowRight />
          </Link>
          <Link to="/predict" className={buttonVariants({ variant: "ghost" })}>
            Predict using camera <ArrowRight />
          </Link>
          <Link to="/feedback" className={buttonVariants({ variant: "ghost" })}>
            <ShieldCheck />
            Give feedback
          </Link>
        </aside>
        <section className="profile-panel">
          <span className="page-kicker">GOOD TO HAVE YOU HERE</span>
          <h1 className="page-title" data-testid="profile-greeting">
            Hello, {user.display_name}.
          </h1>
          <p className="section-description">
            Your profile is private. Only you can view and update it.
          </p>
          <form className="auth-form" onSubmit={submit} noValidate>
            <div className="field">
              <Label htmlFor="display_name">Display name</Label>
              <Input
                key={user.display_name}
                name="display_name"
                id="display_name"
                data-testid="profile-name-input"
                defaultValue={user.display_name}
                maxLength={80}
                required
                autoComplete="name"
              />
            </div>
            <div className="field">
              <Label htmlFor="account-email">Email address</Label>
              <Input id="account-email" value={user.email} disabled data-testid="profile-email-input" />
              <span className="text-xs text-muted-foreground">Your sign-in email.</span>
            </div>
            {error && (
              <div className="form-error" role="alert" data-testid="profile-error">
                {error}
              </div>
            )}
            {saved && (
              <div className="form-success" role="status" data-testid="profile-saved">
                Your profile was saved.
              </div>
            )}
            <Button type="submit" disabled={busy} className="self-start h-10" data-testid="profile-save-button">
              {busy ? "Saving…" : "Save profile"}
            </Button>
          </form>
          <div className="notice mt-8">
            Your account is ready. Try the camera-based crowd estimate and tell us how accurate it
            feels through the feedback form.
          </div>
        </section>
      </div>
    </main>
  );
}
