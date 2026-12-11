import { AuthForm } from "@/components/auth/AuthForm";
import { useSession } from "@/lib/session";
import { Navigate, useSearchParams } from "react-router-dom";

export default function Login() {
  const { user, loading } = useSession();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get("redirect") ?? "/profile";
  const destination = /^\/(?!\/)[^\s]*$/.test(redirect) && !redirect.startsWith("/login") && !redirect.startsWith("/register") ? redirect : "/profile";

  if (!loading && user) return <Navigate to={destination} replace />;
  return <AuthForm mode="login" destination={destination} />;
}
