"use client";

import { useState } from "react";
import {
  LayoutDashboard,
  Building2,
  FileSignature,
  Wallet,
  Wrench,
  BarChart3,
  FileText,
  Home,
  HardHat,
  ShieldCheck,
  Fingerprint,
  ScrollText,
} from "lucide-react";
import { AppProvider, useApp } from "@/context/AppContext";
import { ToastProvider } from "@/context/ToastContext";
import { LoginScreen } from "@/components/LoginScreen";
import { SignupScreen } from "@/components/SignupScreen";
import { Landing } from "@/components/Landing";
import { Shell, type NavItem } from "@/components/Shell";
import { Spinner } from "@/components/ui";
import { Dashboard } from "@/components/landlord/Dashboard";
import { Portfolio } from "@/components/landlord/Portfolio";
import { Leases } from "@/components/landlord/Leases";
import { Payments } from "@/components/landlord/Payments";
import { Maintenance } from "@/components/landlord/Maintenance";
import { Finances } from "@/components/landlord/Finances";
import { Documents } from "@/components/landlord/Documents";
import { Verification } from "@/components/landlord/Verification";
import { RentRoll } from "@/components/landlord/RentRoll";
import { TenantPortal } from "@/components/tenant/TenantPortal";
import { VendorPortal } from "@/components/vendor/VendorPortal";
import { AdminPortal } from "@/components/admin/AdminPortal";

const LANDLORD_NAV: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: "portfolio", label: "Portfolio", icon: <Building2 className="h-4 w-4" /> },
  { id: "leases", label: "Leases", icon: <FileSignature className="h-4 w-4" /> },
  { id: "payments", label: "Payments", icon: <Wallet className="h-4 w-4" /> },
  { id: "maintenance", label: "Maintenance", icon: <Wrench className="h-4 w-4" /> },
  { id: "finances", label: "Finances", icon: <BarChart3 className="h-4 w-4" /> },
  { id: "rentroll", label: "Rent Roll", icon: <ScrollText className="h-4 w-4" /> },
  { id: "documents", label: "Documents", icon: <FileText className="h-4 w-4" /> },
  { id: "verification", label: "Verification", icon: <Fingerprint className="h-4 w-4" /> },
];

function PortalRouter() {
  const { currentUser, loading } = useApp();
  const [active, setActive] = useState("dashboard");
  const [authView, setAuthView] = useState<"landing" | "login" | "signup">("landing");

  if (loading) return <Spinner />;
  if (!currentUser) {
    if (authView === "landing") {
      return <Landing onLogin={() => setAuthView("login")} />;
    }
    if (authView === "signup") {
      return <SignupScreen onBack={() => setAuthView("login")} />;
    }
    return <LoginScreen onBack={() => setAuthView("landing")} onSignup={() => setAuthView("signup")} />;
  }

  if (currentUser.role === "tenant") {
    return (
      <Shell nav={[{ id: "home", label: "My Home", icon: <Home className="h-4 w-4" /> }]} active="home" onNavigate={() => {}}>
        <TenantPortal />
      </Shell>
    );
  }
  if (currentUser.role === "vendor") {
    return (
      <Shell nav={[{ id: "jobs", label: "Work Orders", icon: <HardHat className="h-4 w-4" /> }]} active="jobs" onNavigate={() => {}}>
        <VendorPortal />
      </Shell>
    );
  }
  if (currentUser.role === "superadmin") {
    return (
      <Shell nav={[{ id: "platform", label: "Platform", icon: <ShieldCheck className="h-4 w-4" /> }]} active="platform" onNavigate={() => {}}>
        <AdminPortal />
      </Shell>
    );
  }

  // landlord
  return (
    <Shell nav={LANDLORD_NAV} active={active} onNavigate={setActive} badge="leases">
      {active === "dashboard" && <Dashboard onNavigate={setActive} />}
      {active === "portfolio" && <Portfolio />}
      {active === "leases" && <Leases />}
      {active === "payments" && <Payments />}
      {active === "maintenance" && <Maintenance />}
      {active === "finances" && <Finances />}
      {active === "rentroll" && <RentRoll />}
      {active === "documents" && <Documents />}
      {active === "verification" && <Verification />}
    </Shell>
  );
}

export function App() {
  return (
    <AppProvider>
      <ToastProvider>
        <PortalRouter />
      </ToastProvider>
    </AppProvider>
  );
}
