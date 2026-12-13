import { useState, type DragEvent, type FormEvent } from "react";
import type { CreateTaskInput, Task, TaskStatus } from "../context/TaskContext";
import KanbanCard from "./KanbanCard";

interface KanbanColumnProps {
  status: TaskStatus;
  title: string;
  tasks: Task[];
  draggedTaskId: string | null;
  onDragStart: (e: DragEvent<HTMLDivElement>, taskId: string) => void;
  onDragEnd: () => void;
  onMove: (taskId: string, targetStatus: TaskStatus, targetIndex?: number) => void;
  onSelectTask: (task: Task) => void;
  onQuickAdd: (input: CreateTaskInput) => Promise<void>;
  onOpenAddModal: (status: TaskStatus) => void;
  onDeleteTask: (taskId: string) => void;
}

export default function KanbanColumn({
  status,
  title,
  tasks,
  draggedTaskId,
  onDragStart,
  onDragEnd,
  onMove,
  onSelectTask,
  onQuickAdd,
  onOpenAddModal,
  onDeleteTask,
}: KanbanColumnProps) {
  const [isOver, setIsOver]         = useState(false);
  const [addingInline, setAdding]   = useState(false);
  const [inlineTitle, setTitle]     = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (!isOver) setIsOver(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsOver(false);
    }
  };

  const handleDropOnColumn = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsOver(false);
    const taskId = draggedTaskId || e.dataTransfer.getData("text/plain");
    if (!taskId) return;
    onMove(taskId, status, tasks.length);
  };

  const handleDragOverCard = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (!isOver) setIsOver(true);
  };

  const handleDropOnCard = (e: DragEvent<HTMLDivElement>, targetTask: Task) => {
    e.preventDefault();
    e.stopPropagation();
    setIsOver(false);
    const taskId = draggedTaskId || e.dataTransfer.getData("text/plain");
    if (!taskId || taskId === targetTask.id) return;
    const targetIdx = tasks.findIndex((t) => t.id === targetTask.id);
    onMove(taskId, status, targetIdx >= 0 ? targetIdx : tasks.length);
  };

  const handleInlineSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = inlineTitle.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    try {
      setTitle("");
      await onQuickAdd({ title: trimmed, status, priority: "medium" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      className={`kanban-col ${isOver ? "kanban-col--over" : ""}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDropOnColumn}
    >
      <div className="kanban-col-header">
        <div className="kanban-col-title-wrap">
          <span className={`status-dot status-dot--${status}`} />
          <h3 className="kanban-col-title">{title}</h3>
          <span className="panel-count">{tasks.length}</span>
        </div>

        <button
          type="button"
          className="btn-icon"
          onClick={() => onOpenAddModal(status)}
          title={`Add card to ${title}`}
          aria-label={`Add card to ${title}`}
        >
          +
        </button>
      </div>

      <div className="kanban-col-cards">
        {tasks.length === 0 ? (
          <div className="kanban-col-empty">Drop cards here</div>
        ) : (
          tasks.map((task) => (
            <KanbanCard
              key={task.id}
              task={task}
              isDragging={draggedTaskId === task.id}
              onDragStart={onDragStart}
              onDragEnd={onDragEnd}
              onDragOverCard={handleDragOverCard}
              onDropOnCard={handleDropOnCard}
              onSelect={onSelectTask}
              onMove={(id, target) => onMove(id, target)}
              onDelete={onDeleteTask}
            />
          ))
        )}
      </div>

      <div className="kanban-col-footer">
        {addingInline ? (
          <form onSubmit={handleInlineSubmit} className="kanban-quick-form">
            <input
              type="text"
              value={inlineTitle}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setAdding(false);
                  setTitle("");
                }
              }}
              placeholder="Card title..."
              className="field-input field-input--sm"
              autoFocus
            />
            <div className="kanban-quick-actions">
              <button
                type="submit"
                disabled={!inlineTitle.trim() || submitting}
                className="btn btn-primary btn-sm"
              >
                {submitting ? "..." : "Add"}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setAdding(false);
                  setTitle("");
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            className="kanban-new-btn"
            onClick={() => setAdding(true)}
          >
            + New
          </button>
        )}
      </div>
    </section>
  );
}
