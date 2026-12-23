import {
  Boxes,
  CircleHelp,
  LayoutDashboard,
  PackagePlus,
  ReceiptText,
  Search,
  Settings,
  ShoppingBag,
  UserRound,
  Users,
  WalletCards,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { BusinessSummary } from "@/lib/business-types";
import BusinessSwitcher from "./business-switcher";
import SignOutButton from "./sign-out-button";
import ThemeToggle from "./theme-toggle";

export default function WorkspaceShell({
  children,
  activeSection,
  businesses,
  activeBusiness,
}: {
  children: ReactNode;
  activeSection: "dashboard" | "customers" | "settings";
  businesses: BusinessSummary[];
  activeBusiness: BusinessSummary;
}) {
  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Primary navigation">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">g</span>
          <span>goodtailor</span>
        </div>

        <BusinessSwitcher businesses={businesses} activeBusiness={activeBusiness} />

        <nav className="sidebar-nav">
          <span className="nav-label">Workspace</span>
          <Link
            className={`nav-item${activeSection === "dashboard" ? " active" : ""}`}
            href="/"
            aria-current={activeSection === "dashboard" ? "page" : undefined}
          >
            <LayoutDashboard size={19} />
            <span>Dashboard</span>
          </Link>
          <Link
            className={`nav-item${activeSection === "customers" ? " active" : ""}`}
            href="/customers"
            aria-current={activeSection === "customers" ? "page" : undefined}
          >
            <Users size={19} />
            <span>Customers</span>
          </Link>
          <a className="nav-item" href="#orders">
            <ShoppingBag size={19} />
            <span>Orders</span>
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
          <Link
            className={`nav-item${activeSection === "settings" ? " active" : ""}`}
            href="/settings"
            aria-current={activeSection === "settings" ? "page" : undefined}
          >
            <Settings size={19} />
            <span>Settings</span>
          </Link>
        </nav>

        <div className="sidebar-footer">
          <button className="icon-button" type="button" aria-label="Help">
            <CircleHelp size={20} />
          </button>
          <SignOutButton />
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <Link className="mobile-brand" href="/" aria-label="goodtailor home">
            <span className="brand-mark" aria-hidden="true">g</span>
            <span>goodtailor</span>
          </Link>
          <span className="search-box">
            <Search size={18} aria-hidden="true" />
            <span>Search customers and orders</span>
            <kbd>⌘ K</kbd>
          </span>
          <div className="topbar-actions">
            <Link
              className="icon-button customer-account-nav-link"
              href="/account"
              aria-label="My customer account"
              title="My customer account"
            >
              <UserRound size={20} aria-hidden="true" />
            </Link>
            <SignOutButton compact />
            <ThemeToggle />
          </div>
        </header>
        {children}
      </main>

      <nav className="bottom-nav" aria-label="Mobile navigation">
        <Link
          className={`bottom-nav-item${activeSection === "dashboard" ? " active" : ""}`}
          href="/"
          aria-current={activeSection === "dashboard" ? "page" : undefined}
          aria-label="Home"
        >
          <LayoutDashboard size={20} />
          <span>Home</span>
        </Link>
        <Link
          className={`bottom-nav-item${activeSection === "customers" ? " active" : ""}`}
          href="/customers"
          aria-current={activeSection === "customers" ? "page" : undefined}
          aria-label="Customers"
        >
          <Users size={20} />
          <span>Customers</span>
        </Link>
        <a className="bottom-nav-item" href="#orders" aria-label="Orders">
          <ShoppingBag size={20} />
          <span>Orders</span>
        </a>
        <a className="bottom-nav-item" href="#inventory" aria-label="Inventory">
          <Boxes size={20} />
          <span>Inventory</span>
        </a>
        <Link
          className={`bottom-nav-item${activeSection === "settings" ? " active" : ""}`}
          href="/settings"
          aria-current={activeSection === "settings" ? "page" : undefined}
          aria-label="Settings"
        >
          <Settings size={20} aria-hidden="true" />
          <span>Settings</span>
        </Link>
      </nav>
    </div>
  );
}
