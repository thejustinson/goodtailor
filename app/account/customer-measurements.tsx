"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  isMeasurementGarmentType,
  isMeasurementUnit,
  convertMeasurementValues,
  measurementFieldSuggestions,
  measurementGarmentTypeLabels,
  parseMeasurementProfileInput,
  type MeasurementProfileDetails,
  type MeasurementProfileInput,
  type MeasurementProfileView,
  type MeasurementRevisionView,
  type MeasurementSharedBusiness,
  type MeasurementUnit,
  type MeasurementValue,
} from "@/lib/measurement-domain";

type LinkedBusiness = MeasurementSharedBusiness;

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

function isSharedBusiness(value: unknown): value is MeasurementSharedBusiness {
  return (
    isRecord(value) &&
    typeof value.businessId === "string" &&
    typeof value.businessName === "string"
  );
}

function isMeasurementProfileView(value: unknown): value is MeasurementProfileView {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    isMeasurementGarmentType(value.garmentType) &&
    isMeasurementUnit(value.unit) &&
    Number.isInteger(value.currentRevision) &&
    Number(value.currentRevision) > 0 &&
    typeof value.updatedAt === "string" &&
    Array.isArray(value.measurements) &&
    value.measurements.every(isMeasurementValue) &&
    Array.isArray(value.sharedBusinesses) &&
    value.sharedBusinesses.every(isSharedBusiness)
  );
}

function isMeasurementRevision(value: unknown): value is MeasurementRevisionView {
  return (
    isRecord(value) &&
    Number.isInteger(value.revision) &&
    Number(value.revision) > 0 &&
    isMeasurementUnit(value.unit) &&
    Array.isArray(value.measurements) &&
    value.measurements.every(isMeasurementValue) &&
    typeof value.createdAt === "string"
  );
}

function isMeasurementProfileDetails(
  value: unknown,
): value is MeasurementProfileDetails {
  if (!isRecord(value)) {
    return false;
  }
  const record = value;
  if (!isMeasurementProfileView(value)) {
    return false;
  }
  const history = record.history;
  return (
    Array.isArray(history) &&
    history.every(isMeasurementRevision) &&
    typeof record.hasMoreHistory === "boolean"
  );
}

function profileInput(profile: MeasurementProfileView): MeasurementProfileInput {
  return {
    name: profile.name,
    garmentType: profile.garmentType,
    unit: profile.unit,
    measurements: profile.measurements.map((measurement) => ({ ...measurement })),
  };
}

function emptyProfileInput(
  garmentType: MeasurementProfileInput["garmentType"] = "shirt",
): MeasurementProfileInput {
  return {
    name: "",
    garmentType,
    unit: "cm",
    measurements: measurementFieldSuggestions[garmentType].map((name) => ({
      name,
      value: "",
    })),
  };
}

function profileFromDetails(
  details: MeasurementProfileDetails,
): MeasurementProfileView {
  return {
    id: details.id,
    name: details.name,
    garmentType: details.garmentType,
    unit: details.unit,
    measurements: details.measurements,
    currentRevision: details.currentRevision,
    updatedAt: details.updatedAt,
    sharedBusinesses: details.sharedBusinesses,
  };
}

async function responseJson(response: Response): Promise<unknown> {
  return response.json().catch(() => null);
}

function errorFromResult(result: unknown, fallback: string): string {
  return isRecord(result) && typeof result.error === "string" && result.error
    ? result.error
    : fallback;
}

export default function CustomerMeasurements({
  businesses,
}: {
  businesses: LinkedBusiness[];
}) {
  const [profiles, setProfiles] = useState<MeasurementProfileView[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [draft, setDraft] = useState<MeasurementProfileInput>(emptyProfileInput());
  const createOperation = useRef<{ id: string; payload: string } | null>(null);

  const loadProfiles = useCallback(async () => {
    const response = await fetch("/api/account/measurements", { cache: "no-store" });
    const result = await responseJson(response);
    if (!response.ok) {
      throw new Error(errorFromResult(result, "We could not load your measurements."));
    }
    if (
      !isRecord(result) ||
      !Array.isArray(result.profiles) ||
      !result.profiles.every(isMeasurementProfileView)
    ) {
      throw new Error("The server returned invalid measurement profiles.");
    }
    setProfiles(result.profiles);
    setHasLoadError(false);
  }, []);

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
          setHasLoadError(true);
          setErrorMessage(
            error instanceof Error ? error.message : "We could not load your measurements.",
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

  const updateProfile = useCallback((updated: MeasurementProfileView) => {
    setProfiles((current) =>
      current.map((profile) => (profile.id === updated.id ? updated : profile)),
    );
  }, []);

  async function retryLoadingProfiles() {
    setIsLoading(true);
    setHasLoadError(false);
    setErrorMessage(null);
    try {
      await loadProfiles();
    } catch (error) {
      setHasLoadError(true);
      setErrorMessage(
        error instanceof Error ? error.message : "We could not load your measurements.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function createProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const measurements = draft.measurements.filter(
      (measurement) => measurement.name.trim() || measurement.value.trim(),
    );
    const profile = parseMeasurementProfileInput({ ...draft, measurements });
    if (!profile) {
      setErrorMessage("Enter a profile name and at least one valid measurement.");
      return;
    }
    if (!isOnline) {
      setErrorMessage("Connect to the internet before saving a measurement profile.");
      return;
    }

    const payload = JSON.stringify(profile);
    if (createOperation.current?.payload !== payload) {
      createOperation.current = { id: crypto.randomUUID(), payload };
    }

    setIsCreating(true);
    try {
      const response = await fetch("/api/account/measurements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientOperationId: createOperation.current.id,
          ...profile,
        }),
      });
      const result = await responseJson(response);
      const savedProfile =
        isRecord(result) && isMeasurementProfileDetails(result.profile)
          ? result.profile
          : null;
      if (!response.ok) {
        throw new Error(errorFromResult(result, "We could not save this profile."));
      }
      if (!savedProfile) {
        throw new Error("The server returned an invalid measurement profile.");
      }

      setProfiles((current) => [
        profileFromDetails(savedProfile),
        ...current.filter((item) => item.id !== savedProfile.id),
      ]);
      createOperation.current = null;
      setDraft(emptyProfileInput());
      setIsCreating(false);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "We could not save this profile.",
      );
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <section className="customer-account-card customer-measurements" aria-labelledby="measurements-title">
      <header className="customer-account-section-heading">
        <div>
          <p className="eyebrow">Personal measurements</p>
          <h2 id="measurements-title">My measurement profiles</h2>
        </div>
        {!isCreating && (
          <button
            className="primary-button"
            type="button"
            onClick={() => {
              setErrorMessage(null);
              setDraft(emptyProfileInput());
              setIsCreating(true);
            }}
            disabled={!isOnline}
          >
            Add profile
          </button>
        )}
      </header>

      <p className="customer-measurements-note">
        Profiles belong to you. You choose which linked business can view each one. Changes
        and sharing currently require an internet connection and are not saved offline.
      </p>
      {!isOnline && (
        <p className="customer-offline-alert" role="status">
          You are offline. Measurement data is not cached on this device.
        </p>
      )}
      {errorMessage && (
        <p className="customer-error" role="alert">
          {errorMessage}
        </p>
      )}

      {isCreating && (
        <form className="measurement-editor" onSubmit={createProfile}>
          <ProfileFieldsEditor
            idPrefix="new-measurement"
            profile={draft}
            onChange={setDraft}
            isTypeEditable
          />
          <div className="measurement-actions">
            <button className="primary-button" type="submit" disabled={isCreating || !isOnline}>
              {isCreating ? "Saving profile..." : "Save measurement profile"}
            </button>
            <button
              className="secondary-button"
              type="button"
              onClick={() => {
                createOperation.current = null;
                setIsCreating(false);
                setErrorMessage(null);
              }}
              disabled={isCreating}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="measurement-profile-skeleton" aria-busy="true">
          <span className="skeleton-block" />
          <span className="skeleton-block" />
        </div>
      ) : hasLoadError ? (
        <button
          className="secondary-button"
          type="button"
          onClick={() => void retryLoadingProfiles()}
          disabled={!isOnline}
        >
          Retry loading profiles
        </button>
      ) : profiles.length ? (
        <div className="measurement-profile-list">
          {profiles.map((profile) => (
            <MeasurementProfileCard
              key={profile.id}
              profile={profile}
              businesses={businesses}
              isOnline={isOnline}
              onUpdate={updateProfile}
            />
          ))}
        </div>
      ) : !isCreating ? (
        <p className="customer-account-empty">
          You have not added a measurement profile yet. Create one for a garment type to keep
          your measurements organised and reusable.
        </p>
      ) : null}
    </section>
  );
}

function ProfileFieldsEditor({
  idPrefix,
  profile,
  onChange,
  isTypeEditable = false,
}: {
  idPrefix: string;
  profile: MeasurementProfileInput;
  onChange: (profile: MeasurementProfileInput) => void;
  isTypeEditable?: boolean;
}) {
  function updateMeasurement(index: number, changes: Partial<MeasurementValue>) {
    onChange({
      ...profile,
      measurements: profile.measurements.map((measurement, itemIndex) =>
        itemIndex === index ? { ...measurement, ...changes } : measurement,
      ),
    });
  }

  function setGarmentType(value: string) {
    if (!isMeasurementGarmentType(value)) {
      return;
    }
    const hasValues = profile.measurements.some((measurement) => measurement.value.trim());
    if (
      hasValues &&
      !window.confirm("Changing garment type replaces the suggested measurement fields. Continue?")
    ) {
      return;
    }
    onChange({
      ...profile,
      garmentType: value,
      measurements: measurementFieldSuggestions[value].map((name) => ({
        name,
        value: "",
      })),
    });
  }

  return (
    <>
      <div className="measurement-editor-heading">
        <div>
          <p className="eyebrow">{isTypeEditable ? "New profile" : "Edit profile"}</p>
          <h3>{isTypeEditable ? "Add a garment measurement set" : profile.name}</h3>
        </div>
      </div>
      <div className="measurement-profile-meta">
        <label htmlFor={`${idPrefix}-name`}>
          Profile name
          <input
            id={`${idPrefix}-name`}
            value={profile.name}
            onChange={(event) => onChange({ ...profile, name: event.target.value })}
            maxLength={120}
            required
            autoComplete="off"
          />
        </label>
        {isTypeEditable && (
          <label htmlFor={`${idPrefix}-garment-type`}>
            Garment type
            <select
              id={`${idPrefix}-garment-type`}
              value={profile.garmentType}
              onChange={(event) => setGarmentType(event.target.value)}
            >
              {Object.entries(measurementGarmentTypeLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
        )}
        <label htmlFor={`${idPrefix}-unit`}>
          Unit
          <select
            id={`${idPrefix}-unit`}
            value={profile.unit}
            onChange={(event) => {
              if (!isMeasurementUnit(event.target.value)) {
              return;
              }
              if (
              profile.unit !== event.target.value &&
              profile.measurements.some((measurement) => measurement.value.trim()) &&
              !window.confirm(
                "Switching units converts entered values and rounds them to four decimal places. Continue?",
              )
              ) {
              return;
              }
              onChange({
              ...profile,
              unit: event.target.value,
              measurements: convertMeasurementValues(
                profile.measurements,
                profile.unit,
                event.target.value,
              ),
              });
            }}
          >
            <option value="cm">Centimetres (cm)</option>
            <option value="in">Inches (in)</option>
          </select>
        </label>
      </div>
      <p className="measurement-helper">
        Switching units converts filled values and rounds them to four decimal places.
      </p>

      <fieldset className="measurement-fields">
        <legend>Measurements</legend>
        <div className="measurement-field-list">
          {profile.measurements.map((measurement, index) => {
            const nameId = `${idPrefix}-field-${index}-name`;
            const valueId = `${idPrefix}-field-${index}-value`;
            return (
              <div className="measurement-field-row" key={`${idPrefix}-${index}`}>
                <label htmlFor={nameId}>
                  Measurement
                  <input
                    id={nameId}
                    value={measurement.name}
                    onChange={(event) =>
                      updateMeasurement(index, { name: event.target.value })
                    }
                    maxLength={80}
                    autoComplete="off"
                  />
                </label>
                <label htmlFor={valueId}>
                  Value ({profile.unit})
                  <input
                    id={valueId}
                    type="number"
                    inputMode="decimal"
                    min="0.01"
                    max="9999.99"
                    step="0.0001"
                    value={measurement.value}
                    onChange={(event) =>
                      updateMeasurement(index, { value: event.target.value })
                    }
                  />
                </label>
                <button
                  className="secondary-button measurement-remove-field"
                  type="button"
                  aria-label={`Remove ${measurement.name || `measurement ${index + 1}`}`}
                  onClick={() =>
                    onChange({
                      ...profile,
                      measurements: profile.measurements.filter(
                        (_, itemIndex) => itemIndex !== index,
                      ),
                    })
                  }
                >
                  Remove
                </button>
              </div>
            );
          })}
        </div>
        <button
          className="secondary-button"
          type="button"
          onClick={() =>
            onChange({
              ...profile,
              measurements: [...profile.measurements, { name: "", value: "" }],
            })
          }
          disabled={profile.measurements.length >= 40}
        >
          Add measurement
        </button>
        <p className="measurement-helper">
          Use a decimal point where needed. Blank rows are ignored when the profile is saved.
        </p>
      </fieldset>
    </>
  );
}

function MeasurementProfileCard({
  profile,
  businesses,
  isOnline,
  onUpdate,
}: {
  profile: MeasurementProfileView;
  businesses: LinkedBusiness[];
  isOnline: boolean;
  onUpdate: (profile: MeasurementProfileView) => void;
}) {
  const [details, setDetails] = useState<MeasurementProfileDetails | null>(null);
  const [draft, setDraft] = useState<MeasurementProfileInput | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [sharePendingBusiness, setSharePendingBusiness] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [hasConflict, setHasConflict] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function loadDetails(beforeRevision?: number): Promise<MeasurementProfileDetails | null> {
    setIsLoadingDetails(true);
    setErrorMessage(null);
    try {
      const url = new URL(
        `/api/account/measurements/${encodeURIComponent(profile.id)}`,
        window.location.origin,
      );
      if (beforeRevision) {
        url.searchParams.set("beforeRevision", String(beforeRevision));
      }
      const response = await fetch(url, { cache: "no-store" });
      const result = await responseJson(response);
      if (!response.ok) {
        throw new Error(errorFromResult(result, "We could not load this profile."));
      }
      if (!isRecord(result) || !isMeasurementProfileDetails(result.profile)) {
        throw new Error("The server returned an invalid profile history.");
      }
      const resultProfile = result.profile;

      if (beforeRevision) {
        setDetails((current) =>
          current
            ? {
                ...resultProfile,
                history: [...current.history, ...resultProfile.history],
              }
            : resultProfile,
        );
      } else {
        setDetails(resultProfile);
      }
      onUpdate(profileFromDetails(resultProfile));
      return resultProfile;
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "We could not load this profile.",
      );
      return null;
    } finally {
      setIsLoadingDetails(false);
    }
  }

  async function toggleHistory() {
    if (!showHistory && !details) {
      const loaded = await loadDetails();
      if (!loaded) {
        return;
      }
    }
    setShowHistory((current) => !current);
  }

  async function startEditing() {
    setErrorMessage(null);
    const currentDetails = details ?? (await loadDetails());
    if (!currentDetails) {
      return;
    }
    setDraft(profileInput(currentDetails));
    setHasConflict(false);
    setIsEditing(true);
  }

  async function reloadAfterConflict() {
    const currentDetails = await loadDetails();
    if (currentDetails) {
      setDraft(profileInput(currentDetails));
      setHasConflict(false);
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || !details) {
      return;
    }
    const measurements = draft.measurements.filter(
      (measurement) => measurement.name.trim() || measurement.value.trim(),
    );
    const validated = parseMeasurementProfileInput({
      ...draft,
      garmentType: profile.garmentType,
      measurements,
    });
    if (!validated) {
      setErrorMessage("Enter a profile name and at least one valid measurement.");
      return;
    }
    if (!isOnline) {
      setErrorMessage("Connect to the internet before saving measurements.");
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    setHasConflict(false);
    try {
      const response = await fetch(
        `/api/account/measurements/${encodeURIComponent(profile.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: validated.name,
            unit: validated.unit,
            measurements: validated.measurements,
            expectedRevision: details.currentRevision,
          }),
        },
      );
      const result = await responseJson(response);
      if (!response.ok) {
        if (response.status === 409) {
          setHasConflict(true);
        }
        throw new Error(errorFromResult(result, "We could not save this revision."));
      }
      if (!isRecord(result) || !isMeasurementProfileDetails(result.profile)) {
        throw new Error("The server returned an invalid measurement revision.");
      }
      setDetails(result.profile);
      setDraft(profileInput(result.profile));
      onUpdate(profileFromDetails(result.profile));
      setIsEditing(false);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "We could not save this revision.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function changeSharing(business: LinkedBusiness, share: boolean) {
    if (!isOnline) {
      setErrorMessage("Connect to the internet before changing measurement access.");
      return;
    }
    if (
      !share &&
      !window.confirm(
        `Stop sharing ${profile.name} with ${business.businessName}? This blocks future access but does not change order records already created.`,
      )
    ) {
      return;
    }

    setSharePendingBusiness(business.businessId);
    setErrorMessage(null);
    try {
      const response = await fetch(
        `/api/account/measurements/${encodeURIComponent(profile.id)}/grants/${encodeURIComponent(business.businessId)}`,
        { method: share ? "PUT" : "DELETE", cache: "no-store" },
      );
      const result = response.status === 204 ? null : await responseJson(response);
      if (!response.ok) {
        throw new Error(errorFromResult(result, "We could not update measurement access."));
      }

      const sharedBusinesses = share
        ? [...profile.sharedBusinesses.filter((item) => item.businessId !== business.businessId), business]
        : profile.sharedBusinesses.filter((item) => item.businessId !== business.businessId);
      const updatedProfile = { ...profile, sharedBusinesses };
      onUpdate(updatedProfile);
      setDetails((current) =>
        current ? { ...current, sharedBusinesses } : current,
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "We could not update measurement access.",
      );
    } finally {
      setSharePendingBusiness(null);
    }
  }

  const earlierRevisions =
    details?.history.filter((revision) => revision.revision < profile.currentRevision) ?? [];
  const oldestLoadedRevision = details?.history.at(-1)?.revision;

  return (
    <article className="measurement-profile-card" aria-labelledby={`measurement-${profile.id}`}>
      <header className="measurement-profile-header">
        <div>
          <p className="eyebrow">{measurementGarmentTypeLabels[profile.garmentType]}</p>
          <h3 id={`measurement-${profile.id}`}>{profile.name}</h3>
          <p>
            Current version {profile.currentRevision} · {profile.unit} · Updated{" "}
            {new Date(profile.updatedAt).toLocaleDateString()}
          </p>
        </div>
        <button
          className="secondary-button"
          type="button"
          onClick={() => void startEditing()}
          disabled={!isOnline || isLoadingDetails || isSaving}
        >
          {isLoadingDetails && !details ? "Loading..." : "Edit profile"}
        </button>
      </header>

      {errorMessage && (
        <p className="customer-error" role="alert">
          {errorMessage}
        </p>
      )}

      {isEditing && draft ? (
        <form className="measurement-editor" onSubmit={saveProfile}>
          <ProfileFieldsEditor
            idPrefix={`edit-${profile.id}`}
            profile={draft}
            onChange={setDraft}
          />
          <div className="measurement-actions">
            <button className="primary-button" type="submit" disabled={isSaving || !isOnline}>
              {isSaving ? "Saving revision..." : "Save new revision"}
            </button>
            <button
              className="secondary-button"
              type="button"
              onClick={() => {
                setIsEditing(false);
                setDraft(null);
                setHasConflict(false);
                setErrorMessage(null);
              }}
              disabled={isSaving}
            >
              Cancel
            </button>
            {hasConflict && (
              <button
                className="secondary-button"
                type="button"
                onClick={() => void reloadAfterConflict()}
                disabled={isLoadingDetails}
              >
                {isLoadingDetails ? "Reloading..." : "Reload latest version"}
              </button>
            )}
          </div>
        </form>
      ) : (
        <MeasurementValues measurements={profile.measurements} unit={profile.unit} />
      )}

      <section className="measurement-sharing" aria-label={`Sharing for ${profile.name}`}>
        <div>
          <h4>Business access</h4>
          <p>
            Only authorised staff at a business you have linked can view this profile while
            sharing is active. Each profile is shared separately.
          </p>
        </div>
        {businesses.length ? (
          <ul className="measurement-share-list">
            {businesses.map((business) => {
              const isShared = profile.sharedBusinesses.some(
                (item) => item.businessId === business.businessId,
              );
              const isPending = sharePendingBusiness === business.businessId;
              return (
                <li key={business.businessId}>
                  <span>{business.businessName}</span>
                  {isShared ? (
                    <>
                      <span className="measurement-share-status" role="status">
                        Shared
                      </span>
                      <button
                        className="secondary-button"
                        type="button"
                        onClick={() => void changeSharing(business, false)}
                        disabled={!isOnline || sharePendingBusiness !== null}
                      >
                        {isPending ? "Updating..." : "Stop sharing"}
                      </button>
                    </>
                  ) : (
                    <button
                      className="primary-button"
                      type="button"
                      onClick={() => void changeSharing(business, true)}
                      disabled={!isOnline || sharePendingBusiness !== null}
                    >
                      {isPending ? "Sharing..." : "Share this profile"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="customer-account-empty">
            Link a business customer record to your account before sharing a profile.
          </p>
        )}
      </section>

      <section className="measurement-history">
        <button
          className="measurement-history-toggle"
          type="button"
          onClick={() => void toggleHistory()}
          aria-expanded={showHistory}
          disabled={isLoadingDetails}
        >
          {isLoadingDetails && !details
            ? "Loading history..."
            : showHistory
              ? "Hide measurement history"
              : "View measurement history"}
        </button>
        {showHistory && details && (
          <div className="measurement-history-list">
            {earlierRevisions.length ? (
              earlierRevisions.map((revision) => (
                <article className="measurement-revision" key={revision.revision}>
                  <h4>
                    Version {revision.revision} · {revision.unit}
                  </h4>
                  <p>Saved {new Date(revision.createdAt).toLocaleString()}</p>
                  <MeasurementValues
                    measurements={revision.measurements}
                    unit={revision.unit}
                  />
                </article>
              ))
            ) : (
              <p className="customer-account-empty">
                This is the first saved version of this profile.
              </p>
            )}
            {details.hasMoreHistory && oldestLoadedRevision && (
              <button
                className="secondary-button"
                type="button"
                onClick={() => void loadDetails(oldestLoadedRevision)}
                disabled={isLoadingDetails}
              >
                {isLoadingDetails ? "Loading earlier versions..." : "Load earlier versions"}
              </button>
            )}
          </div>
        )}
      </section>
    </article>
  );
}

function MeasurementValues({
  measurements,
  unit,
}: {
  measurements: MeasurementValue[];
  unit: MeasurementUnit;
}) {
  return (
    <dl className="measurement-values">
      {measurements.map((measurement) => (
        <div key={`${measurement.name.toLowerCase()}-${measurement.value}`}>
          <dt>{measurement.name}</dt>
          <dd>{measurement.value} {unit}</dd>
        </div>
      ))}
    </dl>
  );
}
