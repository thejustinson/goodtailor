export default function DashboardSkeleton() {
  return (
    <div className="app-shell dashboard-skeleton" aria-busy="true">
      <aside className="sidebar" aria-hidden="true">
        <div className="brand">
          <span className="brand-mark">g</span>
          <span>goodtailor</span>
        </div>
        <span className="skeleton-block skeleton-business" />
        <div className="skeleton-nav">
          {Array.from({ length: 7 }, (_, index) => (
            <span className="skeleton-block skeleton-nav-item" key={index} />
          ))}
        </div>
      </aside>

      <main className="main-content" aria-label="Loading dashboard">
        <header className="topbar" aria-hidden="true">
          <span className="mobile-brand">
            <span className="brand-mark">g</span>
            <span>goodtailor</span>
          </span>
          <span className="skeleton-block skeleton-search" />
          <span className="skeleton-block skeleton-avatar" />
        </header>

        <div className="workspace" aria-hidden="true">
          <div className="dashboard-skeleton-heading">
            <span className="skeleton-block skeleton-heading-title" />
            <span className="skeleton-block skeleton-heading-action" />
          </div>

          <section className="summary-grid">
            {Array.from({ length: 3 }, (_, index) => (
              <article className="summary-card" key={index}>
                <span className="skeleton-block skeleton-summary-label" />
                <span className="skeleton-block skeleton-summary-value" />
                <span className="skeleton-block skeleton-summary-caption" />
              </article>
            ))}
          </section>

          <section className="dashboard-grid">
            {Array.from({ length: 2 }, (_, index) => (
              <article className="panel skeleton-panel" key={index}>
                <span className="skeleton-block skeleton-panel-title" />
                <span className="skeleton-block skeleton-panel-body" />
              </article>
            ))}
          </section>
        </div>
      </main>

      <nav className="bottom-nav" aria-hidden="true">
        {Array.from({ length: 5 }, (_, index) => (
          <span className="skeleton-block skeleton-bottom-item" key={index} />
        ))}
      </nav>
      <p className="sr-only" role="status">
        Loading dashboard
      </p>
    </div>
  );
}
