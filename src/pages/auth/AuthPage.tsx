import { useParams } from "react-router-dom";
import { AuthView } from "@neondatabase/auth/react";
import "./auth.css";

export default function AuthPage() {
  const { path = "sign-in" } = useParams();

  return (
    <div className="auth-page">
      <div className="auth-card">
        <AuthView path={path} redirectTo="/" />
      </div>
    </div>
  );
}
