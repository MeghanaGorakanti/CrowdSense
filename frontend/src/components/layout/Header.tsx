import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { ArrowUpRight, LogOut, UserRound, Menu, X, Camera } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Brand } from "./Brand";
import { useSession, endSession } from "@/lib/session";
import { toast } from "sonner";

const navLinks = [
  { to: "/", label: "Home", end: true },
  { to: "/about", label: "About" },
  { to: "/features", label: "Features" },
  { to: "/predict", label: "Predict" },
  { to: "/locations", label: "Explore locations" },
  { to: "/feedback", label: "Feedback" },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const { user, loading } = useSession();
  const navigate = useNavigate();

  async function signOut() {
    setBusy(true);
    try {
      await endSession();
      setOpen(false);
      void navigate("/", { replace: true });
    } catch {
      toast.error("Could not sign out. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const links = navLinks.map(({ to, label, end }) => (
    <NavLink
      key={to}
      to={to}
      end={end}
      className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
      onClick={() => setOpen(false)}
    >
      {label}
    </NavLink>
  ));

  const actions = user ? (
    <>
      <Link
        to="/profile"
        className={buttonVariants({ variant: "ghost" })}
        onClick={() => setOpen(false)}
        data-testid="header-account-link"
      >
        <UserRound />
        My account
      </Link>
      <button
        className={buttonVariants({ variant: "outline", size: "icon" })}
        title="Sign out"
        aria-label="Sign out"
        data-testid="header-signout-button"
        disabled={busy}
        onClick={signOut}
      >
        <LogOut />
      </button>
    </>
  ) : (
    <>
      <Link
        to="/login"
        className={buttonVariants({ variant: "ghost" })}
        onClick={() => setOpen(false)}
        data-testid="header-login-link"
      >
        Log in
      </Link>
      <Link
        to="/register"
        className={buttonVariants({})}
        onClick={() => setOpen(false)}
        data-testid="header-register-link"
      >
        Get started <ArrowUpRight />
      </Link>
    </>
  );

  return (
    <header className="site-header">
      <div className="container-page header-inner">
        <Brand />
        <nav className="desktop-nav" aria-label="Main navigation">
          {links}
        </nav>
        <div className="header-actions">{actions}</div>
        <button
          className={buttonVariants({ variant: "ghost", size: "icon", class: "mobile-menu" })}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          data-testid="mobile-menu-trigger"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <nav className="mobile-nav" aria-label="Mobile navigation" data-testid="mobile-nav">
          {links}
          <Link to="/predict" className="nav-link" onClick={() => setOpen(false)}>
            <Camera size={15} className="inline" /> Predict using camera
          </Link>
          <div className="flex gap-3">{actions}</div>
        </nav>
      )}
    </header>
  );
}
