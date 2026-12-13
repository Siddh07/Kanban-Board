import type { DragEvent } from "react";
import type { Task, TaskPriority, TaskStatus } from "../context/TaskContext";

interface KanbanCardProps {
  task: Task;
  isDragging: boolean;
  onDragStart: (e: DragEvent<HTMLDivElement>, taskId: string) => void;
  onDragEnd: () => void;
  onDragOverCard: (e: DragEvent<HTMLDivElement>, taskId: string) => void;
  onDropOnCard: (e: DragEvent<HTMLDivElement>, targetTask: Task) => void;
  onSelect: (task: Task) => void;
  onMove: (taskId: string, targetStatus: TaskStatus) => void;
  onDelete: (taskId: string) => void;
}

const PRIORITY_LABEL: Record<TaskPriority, string> = {
  high:   "High",
  medium: "Medium",
  low:    "Low",
};

const PREV_STATUS: Record<TaskStatus, TaskStatus | null> = {
  todo:        null,
  in_progress: "todo",
  done:        "in_progress",
};

const NEXT_STATUS: Record<TaskStatus, TaskStatus | null> = {
  todo:        "in_progress",
  in_progress: "done",
  done:        null,
};

export default function KanbanCard({
  task,
  isDragging,
  onDragStart,
  onDragEnd,
  onDragOverCard,
  onDropOnCard,
  onSelect,
  onMove,
  onDelete,
}: KanbanCardProps) {
  const prevStatus = PREV_STATUS[task.status];
  const nextStatus = NEXT_STATUS[task.status];

  return (
    <div
      className={`kanban-card ${isDragging ? "kanban-card--dragging" : ""} ${
        task.status === "done" ? "kanban-card--done" : ""
      }`}
      draggable
      onDragStart={(e) => onDragStart(e, task.id)}
      onDragEnd={onDragEnd}
      onDragOver={(e) => onDragOverCard(e, task.id)}
      onDrop={(e) => onDropOnCard(e, task)}
      onClick={() => onSelect(task)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(task);
        }
      }}
    >
      <div className="kanban-card-top">
        <span className={`priority-pill priority-pill--${task.priority}`}>
          {PRIORITY_LABEL[task.priority]}
        </span>
        <button
          type="button"
          className="btn-icon btn-icon--danger kanban-card-delete"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(task.id);
          }}
          title="Delete card"
          aria-label={`Delete card ${task.title}`}
        >
          &times;
        </button>
      </div>

      <p className={`kanban-card-title ${task.status === "done" ? "kanban-card-title--done" : ""}`}>
        {task.title}
      </p>

      {task.description && (
        <p className="kanban-card-desc">{task.description}</p>
      )}

      <div className="kanban-card-footer">
        <div className="kanban-card-meta">
          {task.updatedBy ? (
            <span className="kanban-author-pill" title={`Last updated by ${task.updatedBy}`}>
              {task.updatedBy.split(" ")[0]}
            </span>
          ) : (
            <span className="kanban-card-time">Card</span>
          )}
        </div>

        <div className="kanban-card-actions" onClick={(e) => e.stopPropagation()}>
          {prevStatus && (
            <button
              type="button"
              className="btn-icon kanban-move-btn"
              onClick={() => onMove(task.id, prevStatus)}
              title="Move left"
              aria-label={`Move ${task.title} left`}
            >
              &larr;
            </button>
          )}
          {nextStatus && (
            <button
              type="button"
              className="btn-icon kanban-move-btn"
              onClick={() => onMove(task.id, nextStatus)}
              title="Move right"
              aria-label={`Move ${task.title} right`}
            >
              &rarr;
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
