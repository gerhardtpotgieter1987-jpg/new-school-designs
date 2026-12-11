"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthSession } from "@/lib/auth-client";
import { ArrowRight, User, Check, ShieldCheck } from "lucide-react";

export default function Portal() {
  const { data: session, isPending } = useAuthSession();
  const navigate = useNavigate();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (isPending || !mounted) {
    return (
      <div className="portal-loading">
        <div className="portal-spinner" />
      </div>
    );
  }

  if (!session?.user) {
    navigate("/auth/sign-in");
    return null;
  }

  return (
    <div className="portal-page">
      <div className="portal-header">
        <div className="portal-back">
          <a href="/" className="portal-back-link">
            <ArrowRight size={16} /> Back to home
          </a>
        </div>
        <h1 className="portal-title">Customer Portal</h1>
      </div>

      <div className="portal-grid">
        <div className="portal-card portal-account">
          <div className="portal-card-icon">
            <User size={24} />
          </div>
          <h2 className="portal-card-title">Account details</h2>
          <p className="portal-card-desc">Manage your profile and login information.</p>
          <ul className="portal-details">
            <li>
              <span className="portal-detail-label">Name</span>
              <span className="portal-detail-value">{session.user.name}</span>
            </li>
            <li>
              <span className="portal-detail-label">Email</span>
              <span className="portal-detail-value">{session.user.email}</span>
            </li>
            <li>
              <span className="portal-detail-label">Status</span>
              <span className="portal-detail-value portal-status-active">
                {session.user.emailVerified ? "Verified" : "Unverified"}
              </span>
            </li>
          </ul>
        </div>

        <div className="portal-card portal-security">
          <div className="portal-card-icon">
            <ShieldCheck size={24} />
          </div>
          <h2 className="portal-card-title">Security</h2>
          <p className="portal-card-desc">Your password is stored securely and never shared by email.</p>
          <ul className="portal-details">
            <li>
              <span className="portal-detail-label">Password</span>
              <span className="portal-detail-value">••••••••</span>
            </li>
            <li>
              <span className="portal-detail-label">Authentication</span>
              <span className="portal-detail-value">Email &amp; password</span>
            </li>
          </ul>
        </div>

        <div className="portal-card portal-packages">
          <div className="portal-card-icon">
            <Check size={24} />
          </div>
          <h2 className="portal-card-title">Your packages</h2>
          <p className="portal-card-desc">View your active website packages and subscriptions.</p>
          <ul className="portal-details">
            <li>
              <span className="portal-detail-label">Starter website</span>
              <span className="portal-detail-value">Active</span>
            </li>
            <li>
              <span className="portal-detail-label">Monthly maintenance</span>
              <span className="portal-detail-value">R299/month</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
