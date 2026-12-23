"use client";

import { useCallback, useEffect, useState } from "react";
import {
  isMeasurementGarmentType,
  isMeasurementUnit,
  measurementGarmentTypeLabels,
  type MeasurementValue,
} from "@/lib/measurement-domain";

type SharedProfile = {
  id: string;
  name: string;
  garmentType: keyof typeof measurementGarmentTypeLabels;
  revision: number;
  unit: "cm" | "in";
  measurements: MeasurementValue[];
  updatedAt: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isMeasurementValue(value: unknown): value is MeasurementValue {
  return (
    isRecord(value) &&
    typeof value.name === "string" &&
    typeof value.value === "string"
  );
}

function isSharedProfile(value: unknown): value is SharedProfile {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    isMeasurementGarmentType(value.garmentType) &&
    Number.isInteger(value.revision) &&
    isMeasurementUnit(value.unit) &&
    Array.isArray(value.measurements) &&
    value.measurements.every(isMeasurementValue) &&
    typeof value.updatedAt === "string"
  );
}

export default function CustomerMeasurementsPanel({
  customerId,
}: {
  customerId: string;
}) {
  const [profiles, setProfiles] = useState<SharedProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadProfiles = useCallback(async () => {
    const response = await fetch(
      `/api/customers/${encodeURIComponent(customerId)}/measurements`,
      { cache: "no-store" },
    );
    const result = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(
        isRecord(result) && typeof result.error === "string"
          ? result.error
          : "We could not load customer-shared measurements.",
      );
    }
    if (
      !isRecord(result) ||
      !Array.isArray(result.profiles) ||
      !result.profiles.every(isSharedProfile)
    ) {
      throw new Error("The server returned invalid shared measurements.");
    }
    setProfiles(result.profiles);
  }, [customerId]);

  useEffect(() => {
    let active = true;
    const updateOnlineState = () => setIsOnline(navigator.onLine);
    updateOnlineState();
    window.addEventListener("online", updateOnlineState);
    window.addEventListener("offline", updateOnlineState);

    async function initialize() {
      try {
        await loadProfiles();
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "We could not load customer-shared measurements.",
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }
    void initialize();

    return () => {
      active = false;
      window.removeEventListener("online", updateOnlineState);
      window.removeEventListener("offline", updateOnlineState);
    };
  }, [loadProfiles]);

  async function retry() {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await loadProfiles();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "We could not load customer-shared measurements.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section
      className="customer-account-link-card business-measurements-card"
      aria-labelledby={`shared-measurements-${customerId}`}
      aria-busy={isLoading}
    >
      <header>
        <div>
          <p className="eyebrow">Customer-shared data</p>
          <h2 id={`shared-measurements-${customerId}`}>Measurement profiles</h2>
        </div>
      </header>
      <p className="business-measurements-note">
        These customer-owned profiles are visible only while the customer’s grant, account
        link, and your business permission are all active. They are not cached offline.
      </p>
      {!isOnline && (
        <p className="customer-offline-alert" role="status">
          You are offline. Connect to load the customer’s current shared profiles.
        </p>
      )}
      {errorMessage && (
        <p className="customer-error" role="alert">
          {errorMessage}
        </p>
      )}
      {isLoading ? (
        <span className="skeleton-block measurement-panel-skeleton" />
      ) : errorMessage ? (
        <button
          className="secondary-button"
          type="button"
          onClick={() => void retry()}
          disabled={!isOnline}
        >
          Retry loading measurements
        </button>
      ) : profiles.length ? (
        <div className="shared-measurement-list">
          {profiles.map((profile) => (
            <article className="shared-measurement-profile" key={profile.id}>
              <header>
                <div>
                  <p className="eyebrow">
                    {measurementGarmentTypeLabels[profile.garmentType]}
                  </p>
                  <h3>{profile.name}</h3>
                </div>
                <span>Version {profile.revision}</span>
              </header>
              <dl className="measurement-values">
                {profile.measurements.map((measurement) => (
                  <div key={`${measurement.name.toLowerCase()}-${measurement.value}`}>
                    <dt>{measurement.name}</dt>
                    <dd>{measurement.value} {profile.unit}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>
      ) : (
        <p className="customer-account-empty">
          No measurement profiles have been shared with this business.
        </p>
      )}
    </section>
  );
}
