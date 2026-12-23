import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { auth } from "@/lib/auth/server";
import { getBusinessContext } from "@/lib/businesses";
import CustomerAccountPortal from "./customer-account-portal";
import DashboardSkeleton from "../dashboard-skeleton";
import SignOutButton from "../sign-out-button";
import ThemeToggle from "../theme-toggle";

export const metadata: Metadata = {
  title: "Customer account",
};

export default function AccountPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <AccountContent />
    </Suspense>
  );
}

async function AccountContent() {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    redirect("/auth/customer-sign-in");
  }

  const { activeBusiness } = await getBusinessContext(session.user.id);

  return (
    <main className="customer-account-shell">
      <header className="customer-account-topbar">
        <Link className="customer-account-brand" href="/account">
          <span className="brand-mark" aria-hidden="true">
            g
          </span>
          <span>goodtailor</span>
        </Link>
        <div className="customer-account-header-actions">
          {activeBusiness && (
            <Link className="secondary-button" href="/">
              Business workspace
            </Link>
          )}
          <ThemeToggle />
          <SignOutButton compact />
        </div>
      </header>
      <div className="customer-account-content">
        <CustomerAccountPortal
          email={typeof session.user.email === "string" ? session.user.email : ""}
        />
      </div>
    </main>
  );
}
