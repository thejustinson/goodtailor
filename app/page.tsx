import {
  ArrowRight,
  CalendarDays,
  Plus,
  ShoppingBag,
  Users,
  WalletCards,
} from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { auth } from "@/lib/auth/server";
import { getBusinessContext } from "@/lib/businesses";
import DashboardSkeleton from "./dashboard-skeleton";
import WorkspaceShell from "./workspace-shell";

export default function Home() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    redirect("/auth/sign-in");
  }

  const { businesses, activeBusiness } = await getBusinessContext(session.user.id);
  if (!activeBusiness) {
    redirect("/onboarding/business");
  }

  const firstName = session.user.name?.trim().split(/\s+/)[0] || "there";

  return (
    <WorkspaceShell
      activeSection="dashboard"
      businesses={businesses}
      activeBusiness={activeBusiness}
    >
      <div className="workspace">
        <section className="page-heading">
          <div>
            <p className="eyebrow desktop-greeting">Workspace overview</p>
            <p className="eyebrow mobile-greeting">Good morning, {firstName}</p>
            <h1>
              <span className="desktop-title">Good morning, {firstName}</span>
              <span className="mobile-title">Dashboard</span>
            </h1>
          </div>
          <button className="primary-button" type="button">
            <Plus size={18} />
            New order
          </button>
        </section>

        <section className="summary-grid" aria-label="Business summary">
          <article className="summary-card collection-card">
            <div className="summary-card-heading">
              <span>Today&apos;s collection</span>
            </div>
            <strong className="summary-value">₦0</strong>
            <small>0 orders ready</small>
          </article>
          <article className="summary-card">
            <div className="summary-card-heading">
              <span>Outstanding</span>
            </div>
            <strong className="summary-value">₦0</strong>
            <small>Across open invoices</small>
          </article>
          <article className="summary-card">
            <div className="summary-card-heading">
              <span>In production</span>
            </div>
            <strong className="summary-value">0</strong>
            <small>Active work orders</small>
          </article>
        </section>

        <section className="quick-actions" aria-label="Quick actions">
          <button className="quick-action" type="button">
            <span className="quick-action-icon primary">
              <ShoppingBag size={21} />
            </span>
            <span>New order</span>
          </button>
          <button className="quick-action" type="button">
            <span className="quick-action-icon">
              <Users size={21} />
            </span>
            <span>Customer</span>
          </button>
          <button className="quick-action" type="button">
            <span className="quick-action-icon">
              <WalletCards size={21} />
            </span>
            <span>Payment</span>
          </button>
        </section>

        <section className="dashboard-grid">
          <article className="panel production-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Production</p>
                <h2>Upcoming work</h2>
              </div>
              <button className="text-button" type="button">
                View orders
                <ArrowRight size={16} />
              </button>
            </div>
            <div className="empty-state">
              <div className="empty-icon">
                <CalendarDays size={22} />
              </div>
              <h3>No production scheduled</h3>
              <p>Confirmed orders will appear here as production work begins.</p>
            </div>
          </article>

          <article className="panel activity-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Latest</p>
                <h2>Activity</h2>
              </div>
            </div>
            <div className="empty-state compact">
              <h3>Your workspace is ready</h3>
              <p>Customer, order and payment activity will appear here.</p>
            </div>
          </article>
        </section>
      </div>
    </WorkspaceShell>
  );
}
