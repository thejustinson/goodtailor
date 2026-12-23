"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { businessTypeLabel, type BusinessSummary } from "@/lib/business-types";

export default function BusinessSwitcher({
  businesses,
  activeBusiness,
}: {
  businesses: BusinessSummary[];
  activeBusiness: BusinessSummary;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function switchBusiness(businessId: string) {
    if (businessId === activeBusiness.id) {
      setOpen(false);
      return;
    }

    setPending(true);
    setErrorMessage(null);
    try {
      const response = await fetch("/api/businesses/active", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessId }),
      });
      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        setErrorMessage(result.error || "Could not switch businesses.");
        return;
      }

      setOpen(false);
      router.refresh();
    } catch {
      setErrorMessage("Could not switch businesses. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="business-switcher-container">
      <button
        className="business-switcher"
        type="button"
        aria-label={`Current business: ${activeBusiness.name}`}
        aria-expanded={businesses.length > 1 ? open : undefined}
        disabled={pending || businesses.length < 2}
        onClick={() => setOpen((isOpen) => !isOpen)}
      >
        <span className="business-avatar" aria-hidden="true">
          {activeBusiness.name.slice(0, 2).toUpperCase()}
        </span>
        <span className="business-switcher-copy">
          <strong>{activeBusiness.name}</strong>
          <small>{businessTypeLabel(activeBusiness.businessType)}</small>
        </span>
        {businesses.length > 1 && <ChevronDown size={16} aria-hidden="true" />}
      </button>
      {open && businesses.length > 1 && (
        <div className="business-switcher-menu" role="group" aria-label="Choose a business">
          {businesses.map((business) => (
            <button
              className="business-switcher-option"
              type="button"
              aria-current={business.id === activeBusiness.id ? "true" : undefined}
              key={business.id}
              onClick={() => switchBusiness(business.id)}
            >
              <strong>{business.name}</strong>
              <small>{businessTypeLabel(business.businessType)}</small>
            </button>
          ))}
        </div>
      )}
      {errorMessage && (
        <span className="business-switcher-error" role="alert">
          {errorMessage}
        </span>
      )}
    </div>
  );
}
