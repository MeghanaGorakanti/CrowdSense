import { AuthForm } from "@/components/auth/AuthForm";
import { useSession } from "@/lib/session";
import { Navigate } from "react-router-dom";

export default function Register() {
  const { user, loading } = useSession();
  if (!loading && user) return <Navigate to="/profile" replace />;
  return <AuthForm mode="register" />;
}
