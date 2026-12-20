import {
  ArrowRight,
  Boxes,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  LayoutDashboard,
  Menu,
  PackagePlus,
  Plus,
  ReceiptText,
  Search,
  Settings,
  ShoppingBag,
  Users,
  WalletCards,
  Wifi,
} from "lucide-react";
import Link from "next/link";
import ThemeToggle from "./theme-toggle";

export default function Home() {
  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Primary navigation">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">g</span>
          <span>goodtailors</span>
        </div>

        <button className="business-switcher" type="button" aria-label="Switch business">
          <span className="business-avatar">AS</span>
          <span>
            <strong>Amaka Studio</strong>
            <small>Tailoring shop</small>
          </span>
          <ChevronDown size={16} aria-hidden="true" />
        </button>

        <nav className="sidebar-nav">
          <span className="nav-label">Workspace</span>
          <Link className="nav-item active" href="/" aria-current="page">
            <LayoutDashboard size={19} />
            <span>Dashboard</span>
          </Link>
          <a className="nav-item" href="#customers">
            <Users size={19} />
            <span>Customers</span>
          </a>
          <a className="nav-item" href="#orders">
            <ShoppingBag size={19} />
            <span>Orders</span>
            <span className="nav-count">0</span>
          </a>
          <a className="nav-item" href="#measurements">
            <PackagePlus size={19} />
            <span>Measurements</span>
          </a>
          <a className="nav-item" href="#inventory">
            <Boxes size={19} />
            <span>Inventory</span>
          </a>

          <span className="nav-label nav-label-spaced">Business</span>
          <a className="nav-item" href="#finance">
            <WalletCards size={19} />
            <span>Finance</span>
          </a>
          <a className="nav-item" href="#invoices">
            <ReceiptText size={19} />
            <span>Invoices</span>
          </a>
          <a className="nav-item" href="#settings">
            <Settings size={19} />
            <span>Settings</span>
          </a>
        </nav>

        <div className="sidebar-footer">
          <button className="icon-button" type="button" aria-label="Help">
            <CircleHelp size={20} />
          </button>
          <button className="profile-button" type="button" aria-label="Open account menu">
            <span className="profile-avatar">AO</span>
            <span>
              <strong>Amaka Okafor</strong>
              <small>Owner</small>
            </span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <Link className="mobile-brand" href="/" aria-label="goodtailors home">
            <span className="brand-mark" aria-hidden="true">g</span>
            <span>goodtailors</span>
          </Link>
          <div className="search-box">
            <Search size={18} aria-hidden="true" />
            <input type="search" aria-label="Search customers and orders" placeholder="Search anything..." />
            <kbd>⌘ K</kbd>
          </div>
          <div className="topbar-actions">
            <button className="icon-button mobile-profile" type="button" aria-label="Open account menu">
              AO
            </button>
            <span className="sync-state">
              <Wifi size={15} aria-hidden="true" />
              Online
            </span>
            <ThemeToggle />
          </div>
        </header>

        <div className="workspace">
          <section className="page-heading">
            <div>
              <p className="eyebrow desktop-greeting">Workspace overview</p>
              <p className="eyebrow mobile-greeting">Good morning</p>
              <h1>
                <span className="desktop-title">Good morning, Amaka</span>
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
      </main>

      <nav className="bottom-nav" aria-label="Mobile navigation">
        <Link className="bottom-nav-item active" href="/" aria-current="page" aria-label="Home">
          <LayoutDashboard size={20} />
          <span>Home</span>
        </Link>
        <a className="bottom-nav-item" href="#customers" aria-label="Customers">
          <Users size={20} />
          <span>Customers</span>
        </a>
        <a className="bottom-nav-item" href="#orders" aria-label="Orders">
          <ShoppingBag size={20} />
          <span>Orders</span>
        </a>
        <a className="bottom-nav-item" href="#inventory" aria-label="Inventory">
          <Boxes size={20} />
          <span>Inventory</span>
        </a>
        <button className="bottom-nav-item" type="button" aria-label="More navigation">
          <Menu size={20} />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
