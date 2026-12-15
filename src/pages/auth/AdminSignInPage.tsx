import { Link } from "react-router-dom";
import { AuthView } from "@neondatabase/auth/react";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import "./auth.css";

export default function AdminSignInPage() {
  return (
    <div className="auth-page auth-page--admin">
      <Link to="/" className="auth-back-link">
        <ArrowLeft size={16} /> Back to New School Designs
      </Link>

      <div className="auth-card">
        <div className="auth-brand">
          <BrandLogo className="auth-logo" />
          <span className="auth-tagline">New School Designs</span>
        </div>

        <div className="auth-context auth-context--admin">
          <span className="auth-context-icon">
            <ShieldCheck size={18} />
          </span>
          <div>
            <strong>Admin sign in</strong>
            <p>Restricted access for the New School Designs team.</p>
          </div>
        </div>

        <AuthView
          path="sign-in"
          redirectTo={`${window.location.origin}/admin`}
          credentials={{ forgotPassword: true }}
        />

        <p className="auth-admin-note">
          Admin accounts are created privately in Neon. There is no public
          sign-up for this area.
        </p>
      </div>
    </div>
  );
}
