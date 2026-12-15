"use client";

import { Link as RouterLink, useNavigate } from "react-router-dom";
import { NeonAuthUIProvider } from "@neondatabase/auth/react";
import { authClient } from "@/lib/auth-client";

const SITE_ORIGIN = "https://new-school-designs.vercel.app";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();

  function followAuthUrl(href: string, replace = false) {
    const destination = new URL(href, window.location.origin);
    const isLocalPreview = ["localhost", "127.0.0.1"].includes(window.location.hostname);
    if (destination.origin === window.location.origin || (isLocalPreview && destination.origin === SITE_ORIGIN)) {
      navigate(`${destination.pathname}${destination.search}${destination.hash}`, { replace });
      return;
    }
    window.location.assign(destination.href);
  }

  return (
    <NeonAuthUIProvider
      authClient={authClient}
      defaultTheme="light"
      signUp={false}
      navigate={(href) => followAuthUrl(href)}
      replace={(href) => followAuthUrl(href, true)}
      Link={({ href, ...props }) => <RouterLink to={href} {...props} />}
    >
      {children}
    </NeonAuthUIProvider>
  );
}
