import { useParams, useSearchParams } from "react-router-dom";
import { AuthView } from "@neondatabase/auth/react";
import "./auth.css";

const SITE_URL = "https://new-school-designs.vercel.app";

export default function AuthPage() {
  const { path = "sign-in" } = useParams();
  const [searchParams] = useSearchParams();
  const callbackPath = searchParams.get("callbackURL") === "/admin" ? "/admin" : "/";
  const redirectTo = path === "forgot-password"
    ? `${SITE_URL}/auth/reset-password`
    : path === "sign-in"
      ? `${window.location.origin}${callbackPath}`
      : `${SITE_URL}/`;

  return (
    <div className="auth-page">
      <div className="auth-card">
        <AuthView
          path={path}
          redirectTo={redirectTo}
          credentials={{ forgotPassword: true }}
        />
      </div>
    </div>
  );
}
