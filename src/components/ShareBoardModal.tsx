import { useState, type FormEvent } from "react";
import type { Project } from "../context/TaskContext";

interface ShareBoardModalProps {
  project: Project;
  isOwner: boolean;
  onClose: () => void;
  onToggleWorkspaceAccess: (isSharedAll: boolean) => Promise<boolean>;
  onInviteEmail: (email: string) => Promise<boolean>;
  onRemoveEmail: (email: string) => Promise<boolean>;
}

export default function ShareBoardModal({
  project,
  isOwner,
  onClose,
  onToggleWorkspaceAccess,
  onInviteEmail,
  onRemoveEmail,
}: ShareBoardModalProps) {
  const [email, setEmail]   = useState("");
  const [busy, setBusy]     = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const isTeamShared  = project.sharedWith.includes("*");
  const invitedEmails = project.sharedWith.filter((item) => item !== "*");

  const handleToggleTeam = async () => {
    if (!isOwner || busy) return;
    setBusy(true);
    setStatus(null);
    try {
      const ok = await onToggleWorkspaceAccess(!isTeamShared);
      if (!ok) setStatus("Could not update board visibility.");
    } finally {
      setBusy(false);
    }
  };

  const handleInvite = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !isOwner || busy) return;
    setBusy(true);
    setStatus(null);
    try {
      const ok = await onInviteEmail(trimmed);
      if (ok) {
        setEmail("");
        setStatus(`Shared with ${trimmed}`);
      } else {
        setStatus("Could not share with that email.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (targetEmail: string) => {
    if (!isOwner || busy) return;
    setBusy(true);
    setStatus(null);
    try {
      const ok = await onRemoveEmail(targetEmail);
      if (!ok) setStatus("Could not remove collaborator.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={onClose}
    >
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="share-modal-title" className="modal-title">
            Share &ldquo;{project.name}&rdquo;
          </h2>
          <button
            type="button"
            className="btn-icon"
            onClick={onClose}
            aria-label="Close share modal"
          >
            &times;
          </button>
        </div>

        <div className="modal-body">
          <div className="share-visibility-box">
            <div className="share-visibility-text">
              <span className="share-visibility-title">
                {isTeamShared ? "Team Shared" : "Private Board"}
              </span>
              <span className="share-visibility-sub">
                {isTeamShared
                  ? "Anyone signed in can view and edit cards on this board."
                  : "Only you and invited collaborators can view and edit."}
              </span>
            </div>

            {isOwner && (
              <button
                type="button"
                disabled={busy}
                onClick={handleToggleTeam}
                className={`btn btn-sm ${isTeamShared ? "btn-ghost" : "btn-primary"}`}
              >
                {isTeamShared ? "Make private" : "Share with team"}
              </button>
            )}
          </div>

          {isOwner && (
            <form onSubmit={handleInvite} className="share-invite-row">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Invite teammate by email..."
                className="field-input field-input--sm"
                required
              />
              <button
                type="submit"
                disabled={busy || !email.trim()}
                className="btn btn-primary btn-sm"
              >
                Invite
              </button>
            </form>
          )}

          {status && <p className="share-feedback">{status}</p>}

          <div className="share-members">
            <span className="field-label">
              Collaborators {invitedEmails.length > 0 ? `(${invitedEmails.length})` : ""}
            </span>
            {invitedEmails.length === 0 ? (
              <p className="share-empty">
                {isTeamShared
                  ? "All workspace members already have access."
                  : "No individual emails invited yet."}
              </p>
            ) : (
              <ul className="share-member-list">
                {invitedEmails.map((memberEmail) => (
                  <li key={memberEmail} className="share-member-row">
                    <span className="share-member-email">{memberEmail}</span>
                    {isOwner && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRemove(memberEmail)}
                        className="btn-icon btn-icon--danger"
                        title={`Remove ${memberEmail}`}
                        aria-label={`Remove ${memberEmail}`}
                      >
                        &times;
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
