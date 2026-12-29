import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import AuthPage from "./pages/auth/AuthPage";
import PortalSignInPage from "./pages/auth/PortalSignInPage";
import AdminSignInPage from "./pages/auth/AdminSignInPage";
import Portal from "./pages/portal";
import Admin from "./pages/Admin";
import LegalDocument from "./pages/LegalDocument";
import ServicePage from "./pages/ServicePage";
import { AuthProvider } from "@/components/AuthProvider";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/websites" element={<ServicePage />} />
            <Route path="/applications" element={<ServicePage />} />
            <Route path="/ecommerce" element={<ServicePage />} />
            <Route path="/contact" element={<ServicePage />} />
            <Route path="/portal/sign-in" element={<PortalSignInPage />} />
            <Route path="/admin/sign-in" element={<AdminSignInPage />} />
            <Route path="/auth/:path" element={<AuthPage />} />
            <Route path="/portal" element={<Portal />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/legal/:kind" element={<LegalDocument />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
