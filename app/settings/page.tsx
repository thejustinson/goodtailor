import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { auth } from "@/lib/auth/server";
import { getBusinessContext } from "@/lib/businesses";
import { hasBusinessPermission } from "@/lib/permissions";
import DashboardSkeleton from "../dashboard-skeleton";
import WorkspaceShell from "../workspace-shell";
import BusinessSettingsWorkspace from "./business-settings-workspace";

export const metadata: Metadata = {
  title: "Business settings",
};

export default function SettingsPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}

async function SettingsContent() {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    redirect("/auth/sign-in");
  }

  const { businesses, activeBusiness } = await getBusinessContext(session.user.id);
  if (!activeBusiness) {
    redirect("/onboarding/business");
  }

  return (
    <WorkspaceShell
      activeSection="settings"
      businesses={businesses}
      activeBusiness={activeBusiness}
    >
      <div className="workspace">
        <section className="page-heading">
          <div>
            <p className="eyebrow">Business</p>
            <h1>Settings &amp; team</h1>
          </div>
        </section>
        <BusinessSettingsWorkspace
          canUpdateBusiness={hasBusinessPermission(
            activeBusiness.role,
            "business:update",
          )}
          canReadTeam={hasBusinessPermission(activeBusiness.role, "team:read")}
          canInviteTeam={hasBusinessPermission(activeBusiness.role, "team:invite")}
          canManageTeam={hasBusinessPermission(activeBusiness.role, "team:manage")}
        />
      </div>
    </WorkspaceShell>
  );
}
