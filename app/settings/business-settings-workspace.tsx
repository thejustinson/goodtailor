"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  businessTypes,
  isBusinessType,
  isStaffInviteToken,
  type BusinessEventView,
  type BusinessInvitationView,
  type BusinessMemberView,
  type BusinessSettingsView,
} from "@/lib/business-domain";
import { businessTypeLabel, type BusinessType } from "@/lib/business-types";
import {
  businessRoleLabels,
  canChangeMemberRole,
  canRemoveMember,
  getAssignableRoles,
  isBusinessRole,
  type InvitableBusinessRole,
} from "@/lib/permissions";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function describeEvent(event: BusinessEventView): string {
  const roleValue =
    typeof event.metadata.role === "string" && isBusinessRole(event.metadata.role)
      ? businessRoleLabels[event.metadata.role]
      : null;
  const fromRole =
    typeof event.metadata.fromRole === "string" &&
    isBusinessRole(event.metadata.fromRole)
      ? businessRoleLabels[event.metadata.fromRole]
      : null;
  const toRole =
    typeof event.metadata.toRole === "string" &&
    isBusinessRole(event.metadata.toRole)
      ? businessRoleLabels[event.metadata.toRole]
      : null;
  const label =
    typeof event.metadata.label === "string" && event.metadata.label.trim()
      ? ` (${event.metadata.label.trim()})`
      : "";

  switch (event.eventType) {
    case "business_updated":
      return `${event.actorName} updated the business profile.`;
    case "invitation_created":
      return `${event.actorName} created a ${roleValue ?? "staff"} invitation${label}.`;
    case "invitation_revoked":
      return `${event.actorName} revoked a ${roleValue ?? "staff"} invitation${label}.`;
    case "invitation_accepted":
      return `${event.actorName} joined as ${roleValue ?? "staff"}.`;
    case "member_restored":
      return `${event.actorName} rejoined as ${roleValue ?? "staff"}.`;
    case "member_role_changed":
      return `${event.actorName} changed ${event.targetName ?? "a member"}'s role from ${fromRole ?? "previous role"} to ${toRole ?? "new role"}.`;
    case "member_removed":
      return `${event.actorName} removed ${event.targetName ?? "a member"} (${roleValue ?? "staff"}).`;
  }
}

export default function BusinessSettingsWorkspace({
  canUpdateBusiness,
  canReadTeam,
  canInviteTeam,
  canManageTeam,
}: {
  canUpdateBusiness: boolean;
  canReadTeam: boolean;
  canInviteTeam: boolean;
  canManageTeam: boolean;
}) {
  const router = useRouter();
  const [isOnline, setIsOnline] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const [business, setBusiness] = useState<BusinessSettingsView | null>(null);
  const [name, setName] = useState("");
  const [businessType, setBusinessType] = useState<BusinessType>("independent_tailor");
  const [description, setDescription] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [address, setAddress] = useState("");
  const [isSavingBusiness, setIsSavingBusiness] = useState(false);

  const [members, setMembers] = useState<BusinessMemberView[]>([]);
  const [invitations, setInvitations] = useState<BusinessInvitationView[]>([]);
  const [events, setEvents] = useState<BusinessEventView[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [currentRole, setCurrentRole] = useState<string>("");

  const [inviteRole, setInviteRole] = useState<InvitableBusinessRole>("tailor_staff");
  const [inviteLabel, setInviteLabel] = useState("");
  const [isCreatingInvite, setIsCreatingInvite] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [busyInvitationId, setBusyInvitationId] = useState<string | null>(null);
  const [busyMemberId, setBusyMemberId] = useState<string | null>(null);

  const assignableRoles = getAssignableRoles(currentRole);

  const loadAll = useCallback(async () => {
    setErrorMessage(null);
    const settingsResponse = await fetch("/api/businesses/settings", {
      cache: "no-store",
    });
    const settingsPayload = (await settingsResponse.json().catch(() => null)) as
      | { business?: BusinessSettingsView; error?: string }
      | null;
    if (!settingsResponse.ok || !settingsPayload?.business) {
      throw new Error(
        settingsPayload?.error || "We could not load business settings.",
      );
    }
    const loaded = settingsPayload.business;
    setBusiness(loaded);
    setName(loaded.name);
    setBusinessType(loaded.businessType);
    setDescription(loaded.description ?? "");
    setContactPhone(loaded.contactPhone ?? "");
    setContactEmail(loaded.contactEmail ?? "");
    setAddress(loaded.address ?? "");
    setCurrentRole(loaded.role);

    if (canReadTeam) {
      const teamResponse = await fetch("/api/businesses/team", {
        cache: "no-store",
      });
      const teamPayload = (await teamResponse.json().catch(() => null)) as
        | {
            members?: BusinessMemberView[];
            invitations?: BusinessInvitationView[];
            events?: BusinessEventView[];
            currentUserId?: string;
            currentRole?: string;
            error?: string;
          }
        | null;
      if (!teamResponse.ok || !Array.isArray(teamPayload?.members)) {
        throw new Error(teamPayload?.error || "We could not load team details.");
      }
      setMembers(teamPayload.members);
      setInvitations(
        Array.isArray(teamPayload.invitations) ? teamPayload.invitations : [],
      );
      setEvents(Array.isArray(teamPayload.events) ? teamPayload.events : []);
      if (typeof teamPayload.currentUserId === "string") {
        setCurrentUserId(teamPayload.currentUserId);
      }
      if (typeof teamPayload.currentRole === "string") {
        setCurrentRole(teamPayload.currentRole);
      }
    }
  }, [canReadTeam]);

  useEffect(() => {
    let active = true;
    const updateOnlineState = () => setIsOnline(navigator.onLine);
    updateOnlineState();
    window.addEventListener("online", updateOnlineState);
    window.addEventListener("offline", updateOnlineState);

    async function init() {
      try {
        await loadAll();
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "We could not load business settings.",
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }
    void init();

    return () => {
      active = false;
      window.removeEventListener("online", updateOnlineState);
      window.removeEventListener("offline", updateOnlineState);
    };
  }, [loadAll]);

  async function saveBusiness(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSavingBusiness(true);
    setErrorMessage(null);
    setNoticeMessage(null);
    try {
      const response = await fetch("/api/businesses/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          businessType,
          description: description.trim() || null,
          contactPhone: contactPhone.trim() || null,
          contactEmail: contactEmail.trim() || null,
          address: address.trim() || null,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { business?: BusinessSettingsView; error?: string }
        | null;
      if (!response.ok || !payload?.business) {
        throw new Error(payload?.error || "We could not save business settings.");
      }
      setBusiness(payload.business);
      setNoticeMessage("Business settings saved.");
      router.refresh();
      if (canReadTeam) {
        await loadAll();
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "We could not save business settings.",
      );
    } finally {
      setIsSavingBusiness(false);
    }
  }

  async function createInvitation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsCreatingInvite(true);
    setErrorMessage(null);
    setNoticeMessage(null);
    setCopiedInvite(false);
    try {
      const response = await fetch("/api/businesses/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: inviteRole,
          label: inviteLabel.trim() || null,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { token?: unknown; error?: string }
        | null;
      if (!response.ok || !isStaffInviteToken(payload?.token)) {
        throw new Error(
          payload?.error || "We could not create the staff invitation.",
        );
      }
      const url = new URL("/staff-invite", window.location.origin);
      url.searchParams.set("token", payload.token);
      setShareUrl(url.toString());
      setInviteLabel("");
      setNoticeMessage("Staff invitation created. Share the link before it expires.");
      await loadAll();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "We could not create the staff invitation.",
      );
    } finally {
      setIsCreatingInvite(false);
    }
  }

  async function copyInvitationLink() {
    if (!shareUrl) {
      return;
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedInvite(true);
    } catch {
      setErrorMessage("Copy was unavailable. Select and copy the link instead.");
    }
  }

  async function revokeInvitation(invitationId: string) {
    setBusyInvitationId(invitationId);
    setErrorMessage(null);
    setNoticeMessage(null);
    try {
      const response = await fetch(
        `/api/businesses/invitations/${encodeURIComponent(invitationId)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(
          isRecord(payload) && typeof payload.error === "string"
            ? payload.error
            : "We could not revoke this invitation.",
        );
      }
      setNoticeMessage("Invitation revoked.");
      await loadAll();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "We could not revoke this invitation.",
      );
    } finally {
      setBusyInvitationId(null);
    }
  }

  async function changeRole(memberUserId: string, nextRole: string) {
    setBusyMemberId(memberUserId);
    setErrorMessage(null);
    setNoticeMessage(null);
    try {
      const response = await fetch(
        `/api/businesses/members/${encodeURIComponent(memberUserId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: nextRole }),
        },
      );
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          isRecord(payload) && typeof payload.error === "string"
            ? payload.error
            : "We could not update this member's role.",
        );
      }
      setNoticeMessage("Team role updated.");
      await loadAll();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "We could not update this member's role.",
      );
    } finally {
      setBusyMemberId(null);
    }
  }

  async function removeTeamMember(member: BusinessMemberView) {
    if (
      !window.confirm(
        `Remove ${member.displayName} from ${business?.name ?? "this business"}? They will lose access immediately, while audit history is preserved.`,
      )
    ) {
      return;
    }
    setBusyMemberId(member.userId);
    setErrorMessage(null);
    setNoticeMessage(null);
    try {
      const response = await fetch(
        `/api/businesses/members/${encodeURIComponent(member.userId)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(
          isRecord(payload) && typeof payload.error === "string"
            ? payload.error
            : "We could not remove this team member.",
        );
      }
      setNoticeMessage(`${member.displayName} was removed from the team.`);
      await loadAll();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "We could not remove this team member.",
      );
    } finally {
      setBusyMemberId(null);
    }
  }

  if (isLoading) {
    return (
      <section className="settings-card" aria-label="Loading business settings">
        <span className="skeleton-block settings-skeleton" />
      </section>
    );
  }

  const activeMembers = members.filter((member) => member.status === "active");
  const removedMembers = members.filter((member) => member.status === "removed");

  return (
    <div className="settings-stack">
      {!isOnline && (
        <p className="customer-offline-alert" role="status">
          You are offline. Business settings and team management require an internet
          connection.
        </p>
      )}
      {errorMessage && (
        <p className="customer-error" role="alert">
          {errorMessage}
        </p>
      )}
      {noticeMessage && (
        <p className="customer-account-notice" role="status">
          {noticeMessage}
        </p>
      )}

      <section className="settings-card" aria-labelledby="business-profile-title">
        <div className="settings-card-header">
          <p className="eyebrow">Profile</p>
          <h2 id="business-profile-title">Business profile</h2>
          <p>
            Your role:{" "}
            <strong>
              {isBusinessRole(currentRole)
                ? businessRoleLabels[currentRole]
                : currentRole || "Member"}
            </strong>
            . These details describe your business across the workspace and future
            storefront setup.
          </p>
        </div>

        <form className="settings-form" onSubmit={(event) => void saveBusiness(event)}>
          <div className="settings-form-grid">
            <label htmlFor="settings-business-name">
              Business name
              <input
                id="settings-business-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                minLength={2}
                maxLength={100}
                disabled={!canUpdateBusiness || !isOnline || isSavingBusiness}
              />
            </label>
            <label htmlFor="settings-business-type">
              Business type
              <select
                id="settings-business-type"
                value={businessType}
                onChange={(event) => {
                  if (isBusinessType(event.target.value)) {
                    setBusinessType(event.target.value);
                  }
                }}
                disabled={!canUpdateBusiness || !isOnline || isSavingBusiness}
              >
                {businessTypes.map((option) => (
                  <option key={option} value={option}>
                    {businessTypeLabel(option)}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor="settings-contact-phone">
              Phone
              <input
                id="settings-contact-phone"
                type="tel"
                value={contactPhone}
                onChange={(event) => setContactPhone(event.target.value)}
                maxLength={80}
                placeholder="Optional contact number"
                disabled={!canUpdateBusiness || !isOnline || isSavingBusiness}
              />
            </label>
            <label htmlFor="settings-contact-email">
              Email
              <input
                id="settings-contact-email"
                type="email"
                value={contactEmail}
                onChange={(event) => setContactEmail(event.target.value)}
                maxLength={254}
                placeholder="Optional business email"
                disabled={!canUpdateBusiness || !isOnline || isSavingBusiness}
              />
            </label>
          </div>
          <label htmlFor="settings-address">
            Workshop or shop address
            <input
              id="settings-address"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              maxLength={300}
              placeholder="Optional street address or city"
              disabled={!canUpdateBusiness || !isOnline || isSavingBusiness}
            />
          </label>
          <label htmlFor="settings-description">
            Description
            <textarea
              id="settings-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Short description of your tailoring services"
              disabled={!canUpdateBusiness || !isOnline || isSavingBusiness}
            />
          </label>
          {canUpdateBusiness ? (
            <div className="settings-form-actions">
              <button
                className="primary-button"
                type="submit"
                disabled={!isOnline || isSavingBusiness}
              >
                {isSavingBusiness ? "Saving..." : "Save business profile"}
              </button>
            </div>
          ) : (
            <p className="settings-muted-note">
              Only business owners and administrators can edit business profile details.
            </p>
          )}
        </form>
      </section>

      {canReadTeam && (
        <section className="settings-card" aria-labelledby="team-members-title">
          <div className="settings-card-header">
            <p className="eyebrow">Team</p>
            <h2 id="team-members-title">Members &amp; roles</h2>
            <p>
              Staff use their own Goodtailor account to join. Each person&apos;s access is
              scoped to this business and enforced on the server.
            </p>
          </div>

          <ul className="settings-list">
            {activeMembers.map((member) => {
              const isSelf = member.userId === currentUserId;
              const canEditRole =
                canManageTeam &&
                assignableRoles.length > 0 &&
                canChangeMemberRole(
                  currentRole,
                  currentUserId,
                  member.userId,
                  member.role,
                  assignableRoles[0],
                );
              const canRemove =
                canManageTeam &&
                canRemoveMember(
                  currentRole,
                  currentUserId,
                  member.userId,
                  member.role,
                );
              const isBusy = busyMemberId === member.userId;

              return (
                <li className="settings-list-row" key={member.userId}>
                  <div className="settings-row-main">
                    <strong>
                      {member.displayName}
                      {isSelf ? " (you)" : ""}
                    </strong>
                    <span>
                      Joined {new Date(member.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="settings-row-actions">
                    {canEditRole ? (
                      <select
                        aria-label={`Role for ${member.displayName}`}
                        value={member.role}
                        onChange={(event) =>
                          void changeRole(member.userId, event.target.value)
                        }
                        disabled={!isOnline || isBusy}
                      >
                        {assignableRoles.map((roleOption) => (
                          <option key={roleOption} value={roleOption}>
                            {businessRoleLabels[roleOption]}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="settings-role-badge">
                        {businessRoleLabels[member.role]}
                      </span>
                    )}
                    {canRemove && (
                      <button
                        className="secondary-button"
                        type="button"
                        onClick={() => void removeTeamMember(member)}
                        disabled={!isOnline || isBusy}
                      >
                        {isBusy ? "Updating..." : "Remove"}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          {removedMembers.length > 0 && (
            <div className="settings-subsection">
              <h3>Previously removed</h3>
              <ul className="settings-list">
                {removedMembers.map((member) => (
                  <li className="settings-list-row settings-row-muted" key={member.userId}>
                    <div className="settings-row-main">
                      <strong>{member.displayName}</strong>
                      <span>
                        Removed{" "}
                        {member.removedAt
                          ? new Date(member.removedAt).toLocaleDateString()
                          : ""}
                      </span>
                    </div>
                    <span className="settings-role-badge">
                      {businessRoleLabels[member.role]}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {canInviteTeam && (
        <section className="settings-card" aria-labelledby="staff-invite-title">
          <div className="settings-card-header">
            <p className="eyebrow">Invitations</p>
            <h2 id="staff-invite-title">Invite staff</h2>
            <p>
              Create a one-time invitation link valid for seven days. Staff sign in with
              their Google account and accept before gaining access.
            </p>
          </div>

          <form
            className="settings-invite-form"
            onSubmit={(event) => void createInvitation(event)}
          >
            <label htmlFor="invite-role-select">
              Role
              <select
                id="invite-role-select"
                value={inviteRole}
                onChange={(event) => {
                  const value = event.target.value;
                  if (assignableRoles.includes(value as InvitableBusinessRole)) {
                    setInviteRole(value as InvitableBusinessRole);
                  }
                }}
                disabled={!isOnline || isCreatingInvite}
              >
                {assignableRoles.map((roleOption) => (
                  <option key={roleOption} value={roleOption}>
                    {businessRoleLabels[roleOption]}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor="invite-label-input">
              Note (optional)
              <input
                id="invite-label-input"
                value={inviteLabel}
                onChange={(event) => setInviteLabel(event.target.value)}
                maxLength={120}
                placeholder="e.g. Ade — head tailor"
                disabled={!isOnline || isCreatingInvite}
              />
            </label>
            <button
              className="primary-button"
              type="submit"
              disabled={!isOnline || isCreatingInvite}
            >
              {isCreatingInvite ? "Creating..." : "Create invite link"}
            </button>
          </form>

          {shareUrl && (
            <div className="customer-link-share">
              <label htmlFor="staff-invite-share-url">One-time staff invitation link</label>
              <input
                id="staff-invite-share-url"
                readOnly
                value={shareUrl}
                onFocus={(event) => event.currentTarget.select()}
              />
              <div className="settings-form-actions">
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => void copyInvitationLink()}
                >
                  {copiedInvite ? "Link copied" : "Copy invitation link"}
                </button>
              </div>
              <p>This link is only shown once. It expires in seven days.</p>
            </div>
          )}

          <div className="settings-subsection">
            <h3>Pending invitations</h3>
            {invitations.length === 0 ? (
              <p className="settings-muted-note">No pending staff invitations.</p>
            ) : (
              <ul className="settings-list">
                {invitations.map((invitation) => (
                  <li className="settings-list-row" key={invitation.id}>
                    <div className="settings-row-main">
                      <strong>
                        {invitation.label || businessRoleLabels[invitation.role]}
                      </strong>
                      <span>
                        {businessRoleLabels[invitation.role]} · Expires{" "}
                        {new Date(invitation.expiresAt).toLocaleDateString()}
                      </span>
                    </div>
                    <button
                      className="secondary-button"
                      type="button"
                      onClick={() => void revokeInvitation(invitation.id)}
                      disabled={!isOnline || busyInvitationId === invitation.id}
                    >
                      {busyInvitationId === invitation.id ? "Revoking..." : "Revoke"}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {canReadTeam && (
        <section className="settings-card" aria-labelledby="business-audit-title">
          <div className="settings-card-header">
            <p className="eyebrow">Audit history</p>
            <h2 id="business-audit-title">Recent changes</h2>
          </div>
          {events.length === 0 ? (
            <p className="settings-muted-note">No team or settings changes recorded yet.</p>
          ) : (
            <ul className="settings-audit-list">
              {events.map((event) => (
                <li key={event.id}>
                  <p>{describeEvent(event)}</p>
                  <time dateTime={event.createdAt}>
                    {new Date(event.createdAt).toLocaleString()}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
