import { Link } from "react-router-dom";
import { AuthView } from "@neondatabase/auth/react";
import { ArrowLeft, ArrowUpRight, FolderOpen, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import "./auth.css";

export default function PortalSignInPage() {
  return (
    <div className="auth-page auth-page--portal">
      <Link to="/" className="auth-back-link">
        <ArrowLeft size={16} /> Back to New School Designs
      </Link>

      <div className="auth-card">
        <div className="auth-brand">
          <BrandLogo className="auth-logo" />
          <span className="auth-tagline">New School Designs</span>
        </div>

        <div className="auth-context auth-context--portal">
          <span className="auth-context-icon">
            <FolderOpen size={18} />
          </span>
          <div>
            <strong>Customer portal</strong>
            <p>Sign in to manage your project brief, files, and requests.</p>
          </div>
        </div>

        <AuthView
          path="sign-in"
          redirectTo={`${window.location.origin}/portal`}
          credentials={{ forgotPassword: true }}
        />

        <div className="auth-portal-note">
          <ShieldCheck size={16} />
          <p>
            Your portal login is created when you buy a New School Designs
            product. There is no separate sign-up — choose a package below to
            get started.
          </p>
        </div>

        <a href="/#packages" className="auth-portal-packages">
          View packages <ArrowUpRight size={16} />
        </a>
      </div>
    </div>
  );
}
