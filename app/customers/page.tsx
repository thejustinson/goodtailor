import { redirect } from "next/navigation";
import { Suspense } from "react";
import { auth } from "@/lib/auth/server";
import { getBusinessContext } from "@/lib/businesses";
import { canAccessCustomers } from "@/lib/customer-permissions";
import DashboardSkeleton from "../dashboard-skeleton";
import WorkspaceShell from "../workspace-shell";
import CustomerWorkspace from "./customer-workspace";

export default function CustomersPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Customers />
    </Suspense>
  );
}

async function Customers() {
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
        <section className="page-heading customer-page-heading">
          <div>
            <p className="eyebrow">Workspace</p>
            <h1>Customers</h1>
          </div>
        </section>
        <CustomerWorkspace
          key={activeBusiness.id}
          businessId={activeBusiness.id}
          canCreate={canAccessCustomers(activeBusiness.role, "create")}
        />
      </div>
    </WorkspaceShell>
  );
}
