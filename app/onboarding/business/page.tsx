import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { getBusinessContext } from "@/lib/businesses";
import BusinessSetupForm from "./business-setup-form";

export default function BusinessSetupPage() {
  return (
    <Suspense
      fallback={
        <main className="auth-shell" aria-busy="true">
          <div className="auth-card">
            <span className="skeleton-block onboarding-skeleton-title" />
            <span className="skeleton-block onboarding-skeleton-field" />
            <span className="skeleton-block onboarding-skeleton-field" />
          </div>
        </main>
      }
    >
      <BusinessSetup />
    </Suspense>
  );
}

async function BusinessSetup() {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    redirect("/auth/sign-in");
  }

  const { businesses } = await getBusinessContext(session.user.id);
  if (businesses.length > 0) {
    redirect("/");
  }

  return (
    <main className="auth-shell">
      <section className="auth-card" aria-labelledby="business-setup-title">
        <div className="auth-brand">
          <span className="brand-mark" aria-hidden="true">
            g
          </span>
          <span>goodtailor</span>
        </div>
        <p className="eyebrow">One quick setup</p>
        <h1 id="business-setup-title">Set up your business</h1>
        <p className="auth-description">
          This creates your private workspace. You can invite your team later.
        </p>
        <BusinessSetupForm />
      </section>
    </main>
  );
}
