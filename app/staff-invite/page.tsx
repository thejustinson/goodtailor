import type { Metadata } from "next";
import { Suspense } from "react";
import type { ReactNode } from "react";
import { auth } from "@/lib/auth/server";
import { isStaffInviteToken } from "@/lib/business-domain";
import GoogleSignInButton from "../auth/sign-in/google-sign-in-button";
import DashboardSkeleton from "../dashboard-skeleton";
import StaffInviteAcceptance from "./staff-invite-acceptance";

export const metadata: Metadata = {
  title: "Team invitation",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default function StaffInvitePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <StaffInviteContent searchParams={searchParams} />
    </Suspense>
  );
}

async function StaffInviteContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  if (!isStaffInviteToken(token)) {
    return (
      <InvitationCard>
        <p className="eyebrow">Team invitation</p>
        <h1>Invalid invitation</h1>
        <p className="auth-description">
          This staff invitation link is invalid or expired. Ask your business owner or
          administrator for a new link.
        </p>
      </InvitationCard>
    );
  }

  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return (
      <InvitationCard>
        <p className="eyebrow">Team invitation</p>
        <h1>Join a business on goodtailor</h1>
        <p className="auth-description">
          Sign in with the Google account you want to use for this business. The business
          details and role will appear after you accept.
        </p>
        <GoogleSignInButton
          callbackURL={`/staff-invite?token=${encodeURIComponent(token)}`}
        />
      </InvitationCard>
    );
  }

  return (
    <InvitationCard>
      <StaffInviteAcceptance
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
