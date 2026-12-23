import type { Metadata } from "next";
import { Suspense } from "react";
import type { ReactNode } from "react";
import { auth } from "@/lib/auth/server";
import DashboardSkeleton from "../dashboard-skeleton";
import GoogleSignInButton from "../auth/sign-in/google-sign-in-button";
import CustomerLinkAcceptance from "./customer-link-acceptance";

export const metadata: Metadata = {
  title: "Customer account link",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default function CustomerLinkPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <CustomerLinkContent searchParams={searchParams} />
    </Suspense>
  );
}

async function CustomerLinkContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
    return <InvitationCard><p>This customer invitation is invalid or expired.</p></InvitationCard>;
  }

  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return (
      <InvitationCard>
        <p className="eyebrow">Customer account</p>
        <h1>Accept a customer link</h1>
        <p className="auth-description">
          Sign in with the Google account you want to connect. The business and customer
          record details will only appear after you accept.
        </p>
        <GoogleSignInButton
          callbackURL={`/customer-link?token=${encodeURIComponent(token)}`}
        />
      </InvitationCard>
    );
  }

  return (
    <InvitationCard>
      <CustomerLinkAcceptance
        token={token}
        email={session.user.email || "your Google account"}
      />
    </InvitationCard>
  );
}

function InvitationCard({ children }: { children: ReactNode }) {
  return (
    <main className="auth-shell">
      <section className="auth-card customer-link-invitation">
        <div className="auth-brand">
          <span className="brand-mark" aria-hidden="true">
            g
          </span>
          <span>goodtailor</span>
        </div>
        {children}
      </section>
    </main>
  );
}
