import { useState, type DragEvent } from "react";
import type { CreateTaskInput, Task, TaskStatus } from "../context/TaskContext";
import KanbanColumn from "./KanbanColumn";

interface KanbanBoardProps {
  tasks: Task[];
  onMoveTask: (taskId: string, targetStatus: TaskStatus, targetIndex?: number) => Promise<void>;
  onSelectTask: (task: Task) => void;
  onQuickAdd: (input: CreateTaskInput) => Promise<void>;
  onOpenAddModal: (status: TaskStatus) => void;
  onDeleteTask: (taskId: string) => Promise<void>;
}

const COLUMNS: { status: TaskStatus; title: string }[] = [
  { status: "todo",        title: "To Do" },
  { status: "in_progress", title: "In Progress" },
  { status: "done",        title: "Done" },
];

export default function KanbanBoard({
  tasks,
  onMoveTask,
  onSelectTask,
  onQuickAdd,
  onOpenAddModal,
  onDeleteTask,
}: KanbanBoardProps) {
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  const handleDragStart = (e: DragEvent<HTMLDivElement>, taskId: string) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.setData("text/plain", taskId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragEnd = () => {
    setDraggedTaskId(null);
  };

  const handleMove = (taskId: string, targetStatus: TaskStatus, targetIndex?: number) => {
    setDraggedTaskId(null);
    void onMoveTask(taskId, targetStatus, targetIndex);
  };

  return (
    <div className="kanban-board">
      {COLUMNS.map((col) => {
        const colTasks = tasks.filter((t) => t.status === col.status);
        return (
          <KanbanColumn
            key={col.status}
            status={col.status}
            title={col.title}
            tasks={colTasks}
            draggedTaskId={draggedTaskId}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onMove={handleMove}
            onSelectTask={onSelectTask}
            onQuickAdd={onQuickAdd}
            onOpenAddModal={onOpenAddModal}
            onDeleteTask={(id) => void onDeleteTask(id)}
          />
        );
      })}
    </div>
  );
}
