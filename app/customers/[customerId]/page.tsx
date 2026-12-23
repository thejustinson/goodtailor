import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { auth } from "@/lib/auth/server";
import { canAccessCustomers } from "@/lib/customer-permissions";
import { canAccessMeasurements } from "@/lib/measurement-permissions";
import { getBusinessContext } from "@/lib/businesses";
import DashboardSkeleton from "../../dashboard-skeleton";
import WorkspaceShell from "../../workspace-shell";
import CustomerAccountLinkControl from "./customer-account-link-control";
import CustomerMeasurementsPanel from "./customer-measurements-panel";
import CustomerProfile from "./customer-profile";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default function CustomerPage({
  params,
}: {
  params: Promise<{ customerId: string }>;
}) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <CustomerPageContent params={params} />
    </Suspense>
  );
}

async function CustomerPageContent({
  params,
}: {
  params: Promise<{ customerId: string }>;
}) {
  const { customerId } = await params;
  if (!uuidPattern.test(customerId)) {
    notFound();
  }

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
      activeSection="customers"
      businesses={businesses}
      activeBusiness={activeBusiness}
    >
      <div className="workspace">
        <CustomerProfile
          businessId={activeBusiness.id}
          customerId={customerId}
          canUpdate={canAccessCustomers(activeBusiness.role, "update")}
          canArchive={canAccessCustomers(activeBusiness.role, "archive")}
        />
        {canAccessCustomers(activeBusiness.role, "link") && (
          <CustomerAccountLinkControl customerId={customerId} />
        )}
        {canAccessCustomers(activeBusiness.role, "read") &&
          canAccessMeasurements(activeBusiness.role, "read_shared") && (
            <CustomerMeasurementsPanel customerId={customerId} />
          )}
      </div>
    </WorkspaceShell>
  );
}
