import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "EstatePulse — Modern Property Management SaaS",
  description:
    "Enterprise multi-tenant real estate & property management platform. Automated lease renewals, mobile money payments, maintenance dispatch, and financial intelligence for Pan-African and international markets.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-100 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
