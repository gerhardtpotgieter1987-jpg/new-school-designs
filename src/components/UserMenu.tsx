"use client";

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authClient, useAuthSession } from "@/lib/auth-client";
import { LogOut, User } from "lucide-react";

export function UserMenu() {
  const { data: session, isPending } = useAuthSession();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  if (isPending) return null;
  if (!session?.user) return null;

  return (
    <div className="relative" onClick={() => setOpen(!open)}>
      <button
        className="portal-button"
        aria-label="Customer portal"
        title="Customer portal"
        onClick={(event) => {
          event.stopPropagation();
          navigate("/portal");
        }}
      >
        <User size={18} />
        <span className="portal-label">Portal</span>
      </button>

      {open && (
        <div className="portal-dropdown">
          <div className="portal-user">
            <div className="portal-user-avatar">
              <User size={24} />
            </div>
            <div className="portal-user-info">
              <div className="portal-user-name">{session.user.name}</div>
              <div className="portal-user-email">{session.user.email}</div>
            </div>
          </div>
          <button
            className="portal-signout"
            onClick={(e) => {
              e.preventDefault();
              void authClient.signOut({});
              setOpen(false);
            }}
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
