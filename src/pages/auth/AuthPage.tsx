import { useParams, useSearchParams } from "react-router-dom";
import { AuthView } from "@neondatabase/auth/react";
import { BrandLogo } from "@/components/brand-logo";
import "./auth.css";

export default function AuthPage() {
  const { path = "sign-in" } = useParams();
  const [searchParams] = useSearchParams();
  const callbackPath = searchParams.get("callbackURL") === "/admin" ? "/admin" : "/";

  // Admin accounts are created on Neon — no public sign-up allowed.
  // Redirect any sign-up attempt to the sign-in page.
  if (path === "sign-up") {
    window.location.replace(`${window.location.origin}/auth/sign-in?callbackURL=${callbackPath}`);
    return null;
  }

  const redirectTo = path === "forgot-password"
    ? `${window.location.origin}/auth/reset-password`
    : `${window.location.origin}${callbackPath}`;

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <BrandLogo className="auth-logo" />
          <span className="auth-tagline">New School Designs</span>
        </div>
        <AuthView
          path="sign-in"
          redirectTo={redirectTo}
          credentials={{ forgotPassword: true }}
        />
      </div>
    </div>
  );
}
