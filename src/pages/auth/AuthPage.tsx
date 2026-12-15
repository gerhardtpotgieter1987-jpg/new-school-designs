import { useParams, useSearchParams } from "react-router-dom";
import { AuthView } from "@neondatabase/auth/react";
import { BrandLogo } from "@/components/brand-logo";
import "./auth.css";

export default function AuthPage() {
  const { path = "sign-in" } = useParams();
  const [searchParams] = useSearchParams();
  const callbackPath = searchParams.get("callbackURL") === "/admin" ? "/admin" : "/";
  const redirectTo = path === "forgot-password"
    ? `${window.location.origin}/auth/reset-password`
    : path === "sign-in"
      ? `${window.location.origin}${callbackPath}`
      : `${window.location.origin}/`;

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <BrandLogo className="auth-logo" />
          <span className="auth-tagline">New School Designs</span>
        </div>
        <AuthView
          path={path}
          redirectTo={redirectTo}
          credentials={{ forgotPassword: true }}
        />
      </div>
    </div>
  );
}
