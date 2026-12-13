import { useState, type FormEvent } from "react";
import type { Task, TaskPriority, TaskStatus, UpdateTaskPatch } from "../context/TaskContext";

interface EditTaskModalProps {
  task: Task;
  onClose: () => void;
  onSave: (taskId: string, patch: UpdateTaskPatch) => Promise<void>;
  onDelete: (taskId: string) => Promise<void>;
}

export default function EditTaskModal({
  task,
  onClose,
  onSave,
  onDelete,
}: EditTaskModalProps) {
  const [title, setTitle]             = useState(task.title);
  const [description, setDescription] = useState(task.description);
  const [status, setStatus]           = useState<TaskStatus>(task.status);
  const [priority, setPriority]       = useState<TaskPriority>(task.priority);
  const [busy, setBusy]               = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || busy) return;
    setBusy(true);
    try {
      await onSave(task.id, {
        title:       title.trim(),
        description: description.trim(),
        status,
        priority,
      });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onDelete(task.id);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-modal-title"
      onClick={onClose}
    >
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="edit-modal-title" className="modal-title">Edit Card</h2>
          <button
            type="button"
            className="btn-icon"
            onClick={onClose}
            aria-label="Close modal"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          <div>
            <label className="field-label" htmlFor="edit-task-title">Title</label>
            <input
              id="edit-task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="field-input"
              autoFocus
              required
            />
          </div>

          <div className="modal-row">
            <div>
              <label className="field-label" htmlFor="edit-task-status">Status</label>
              <select
                id="edit-task-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="field-input"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>

            <div>
              <label className="field-label" htmlFor="edit-task-priority">Priority</label>
              <select
                id="edit-task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="field-input"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="edit-task-desc">Notes</label>
            <textarea
              id="edit-task-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add details, links, or context..."
              className="field-input field-textarea"
              rows={4}
            />
          </div>

          {(task.updatedBy || task.createdAt) && (
            <div className="modal-meta">
              {task.updatedBy && <span>Last edited by {task.updatedBy}</span>}
              {task.createdAt && (
                <span>Created {new Date(task.createdAt).toLocaleDateString()}</span>
              )}
            </div>
          )}

          <div className="modal-actions modal-actions--split">
            <button
              type="button"
              className="btn btn-danger-ghost btn-sm"
              disabled={busy}
              onClick={handleDelete}
            >
              Delete card
            </button>

            <div className="modal-actions-right">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy || !title.trim()}
                className="btn btn-primary btn-sm"
              >
                {busy ? "Saving..." : "Save changes"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
