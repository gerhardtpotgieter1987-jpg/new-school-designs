import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { AuthView } from "@neondatabase/auth/react";
import { BrandLogo } from "@/components/brand-logo";
import "./auth.css";

/**
 * Legacy /auth/:path route.
 *
 * Public sign-up has been removed. Portal and admin sign-in now have their
 * own dedicated pages (/portal/sign-in and /admin/sign-in). This route only
 * handles password-reset flows and redirects old sign-in/sign-up links to
 * the correct dedicated page.
 */
export default function AuthPage() {
  const { path = "sign-in" } = useParams();

  useEffect(() => {
    if (path === "sign-in" || path === "sign-up") {
      window.location.replace(`${window.location.origin}/portal/sign-in`);
    }
  }, [path]);

  if (path === "sign-in" || path === "sign-up") {
    return null;
  }

  const redirectTo =
    path === "forgot-password"
      ? `${window.location.origin}/auth/reset-password`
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
