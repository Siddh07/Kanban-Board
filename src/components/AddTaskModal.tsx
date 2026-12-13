import { useState, type FormEvent } from "react";
import type { CreateTaskInput, TaskPriority, TaskStatus } from "../context/TaskContext";

interface AddTaskModalProps {
  isOpen: boolean;
  defaultStatus?: TaskStatus;
  onClose: () => void;
  onAdd: (input: CreateTaskInput) => Promise<void> | void;
}

export default function AddTaskModal({
  isOpen,
  defaultStatus = "todo",
  onClose,
  onAdd,
}: AddTaskModalProps) {
  const [title, setTitle]             = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus]           = useState<TaskStatus>(defaultStatus);
  const [priority, setPriority]       = useState<TaskPriority>("medium");
  const [busy, setBusy]               = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || busy) return;
    setBusy(true);
    try {
      await onAdd({
        title:       title.trim(),
        description: description.trim(),
        status,
        priority,
      });
      setTitle("");
      setDescription("");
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
      aria-labelledby="add-modal-title"
      onClick={onClose}
    >
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="add-modal-title" className="modal-title">New Card</h2>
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
            <label className="field-label" htmlFor="modal-task-title">Title</label>
            <input
              id="modal-task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Card title"
              className="field-input"
              autoFocus
              required
            />
          </div>

          <div className="modal-row">
            <div>
              <label className="field-label" htmlFor="modal-task-status">Column</label>
              <select
                id="modal-task-status"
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
              <label className="field-label" htmlFor="modal-task-priority">Priority</label>
              <select
                id="modal-task-priority"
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
            <label className="field-label" htmlFor="modal-task-desc">Notes</label>
            <textarea
              id="modal-task-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add details, links, or context..."
              className="field-input field-textarea"
              rows={3}
            />
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              id="modal-add-task-btn"
              type="submit"
              disabled={busy || !title.trim()}
              className="btn btn-primary btn-sm"
            >
              {busy ? "Adding..." : "Create card"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
