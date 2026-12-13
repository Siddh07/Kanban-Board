import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  useTask,
  type CreateTaskInput,
  type Project,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from "../context/TaskContext";
import KanbanBoard from "../components/KanbanBoard";
import AddTaskModal from "../components/AddTaskModal";
import EditTaskModal from "../components/EditTaskModal";
import ShareBoardModal from "../components/ShareBoardModal";

type PriorityFilter = "all" | TaskPriority;

function isBoardShared(project: Project): boolean {
  return project.sharedWith.length > 0;
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const {
    user,
    projects,
    tasks,
    isTasksLoading,
    loading,
    isSaving,
    selectedProjectId,
    setSelectedProjectId,
    fetchProjects,
    fetchTasks,
    saveBoard,
    logout,
    createProject,
    renameProject,
    deleteProject,
    shareProject,
    unshareProject,
    setProjectVisibility,
    createTask,
    updateTask,
    moveTask,
    deleteTask,
  } = useTask();

  const [sidebarOpen, setSidebarOpen]       = useState(false);
  const [newBoardName, setNewBoardName]     = useState("");
  const [newBoardShared, setNewBoardShared] = useState(true);

  const [editingBoardId, setEditingBoardId] = useState<string | null>(null);
  const [boardTitleDraft, setBoardTitleDraft] = useState("");

  const [searchQuery, setSearchQuery]       = useState("");
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("all");

  const [addModalState, setAddModalState]   = useState<{
    open: boolean;
    defaultStatus: TaskStatus;
  }>({ open: false, defaultStatus: "todo" });
  const [editingTask, setEditingTask]       = useState<Task | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [justSaved, setJustSaved]           = useState(false);
  const savedTimerRef                       = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  // ── Auth guard ──────────────────────────────────────────────
  useEffect(() => {
    if (loading) return;
    const hasSession = !!localStorage.getItem("userId");
    if (!user && !hasSession) navigate("/login");
  }, [user, loading, navigate]);

  // ── Auto-select first project when list loads ───────────────
  useEffect(() => {
    if (projects.length > 0 && !selectedProjectId) {
      const first = projects[0];
      setSelectedProjectId(first.id);
      fetchTasks(first.id);
    }
  }, [projects, selectedProjectId, setSelectedProjectId, fetchTasks]);

  // ── Refresh projects if we arrive with none ─────────────────
  useEffect(() => {
    if (user && projects.length === 0) fetchProjects(user.id, user.email);
  }, [user, projects.length, fetchProjects]);

  // ── Logout ──────────────────────────────────────────────────
  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  // ── Board handlers ──────────────────────────────────────────
  const selectProject = (project: Project) => {
    setSelectedProjectId(project.id);
    fetchTasks(project.id);
    setEditingBoardId(null);
    setSidebarOpen(false);
  };

  const handleCreateBoard = async (e: FormEvent) => {
    e.preventDefault();
    if (!newBoardName.trim()) return;
    const name = newBoardName;
    setNewBoardName("");
    await createProject(name, newBoardShared);
    setSidebarOpen(false);
  };

  const selectedProject = projects.find((p) => p.id === selectedProjectId) ?? null;

  const startBoardRename = () => {
    if (!selectedProject) return;
    setBoardTitleDraft(selectedProject.name);
    setEditingBoardId(selectedProject.id);
  };

  const commitBoardRename = async () => {
    if (!selectedProject) return;
    const trimmed = boardTitleDraft.trim();
    setEditingBoardId(null);
    if (trimmed && trimmed !== selectedProject.name) {
      await renameProject(selectedProject.id, trimmed);
    }
  };

  // ── Filtered & derived state ────────────────────────────────
  const sharedBoards = useMemo(
    () => projects.filter((p) => isBoardShared(p) || p.userId !== user?.id),
    [projects, user?.id]
  );
  const privateBoards = useMemo(
    () => projects.filter((p) => !isBoardShared(p) && p.userId === user?.id),
    [projects, user?.id]
  );

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
      );
    });
  }, [tasks, searchQuery, priorityFilter]);

  const todoCount       = tasks.filter((t) => t.status === "todo").length;
  const inProgressCount = tasks.filter((t) => t.status === "in_progress").length;
  const doneCount       = tasks.filter((t) => t.status === "done").length;

  const firstName = user?.name?.split(" ")[0] ?? "";
  const isOwner   = selectedProject ? selectedProject.userId === user?.id : false;

  const handleSaveBoard = async () => {
    if (isSaving || !selectedProject) return;
    const ok = await saveBoard();
    if (ok) {
      setJustSaved(true);
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
      savedTimerRef.current = window.setTimeout(() => {
        setJustSaved(false);
      }, 1800);
    }
  };

  const handleQuickAdd = async (input: CreateTaskInput) => {
    await createTask(input);
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <span className="loading-text">Loading Workspace...</span>
      </div>
    );
  }

  return (
    <div className="dashboard">
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ── Notion-style Left Sidebar ─────────────────────────── */}
      <aside className={`sidebar ${sidebarOpen ? "sidebar--open" : ""}`}>
        <div className="sidebar-brand-row">
          <div className="sidebar-brand">
            {firstName ? `${firstName}'s Workspace` : "TaskMaster"}
          </div>
          <button
            type="button"
            className="btn-icon sidebar-close-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleCreateBoard} className="sidebar-create-form">
          <div className="sidebar-create-row">
            <input
              id="new-project-input"
              type="text"
              value={newBoardName}
              onChange={(e) => setNewBoardName(e.target.value)}
              placeholder="New board..."
              className="field-input field-input--sm"
            />
            <button
              id="create-project-btn"
              type="submit"
              disabled={!newBoardName.trim()}
              className="btn btn-primary btn-sm"
            >
              +
            </button>
          </div>
          <button
            type="button"
            className="visibility-toggle-btn"
            onClick={() => setNewBoardShared((prev) => !prev)}
            title="Toggle default visibility for new board"
          >
            <span>Access:</span>
            <span className="shared-badge">
              {newBoardShared ? "Team" : "Private"}
            </span>
          </button>
        </form>

        <nav className="sidebar-nav" aria-label="Workspace boards">
          <div className="sidebar-group">
            <span className="sidebar-section-label">
              Shared Boards ({sharedBoards.length})
            </span>
            {sharedBoards.length === 0 ? (
              <p className="sidebar-empty">No shared boards yet</p>
            ) : (
              <ul className="sidebar-board-list">
                {sharedBoards.map((project) => (
                  <li
                    key={project.id}
                    className={`sidebar-board-row ${
                      selectedProjectId === project.id ? "sidebar-board-row--active" : ""
                    }`}
                  >
                    <button
                      type="button"
                      className="sidebar-board-btn"
                      onClick={() => selectProject(project)}
                    >
                      <span className="sidebar-board-name">{project.name}</span>
                      <span className="shared-badge">
                        {project.sharedWith.includes("*") ? "Team" : "Shared"}
                      </span>
                    </button>
                    {project.userId === user?.id && (
                      <button
                        type="button"
                        className="btn-icon btn-icon--danger sidebar-board-delete"
                        onClick={() => void deleteProject(project.id)}
                        title="Delete board"
                        aria-label={`Delete board ${project.name}`}
                      >
                        &times;
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="sidebar-group">
            <span className="sidebar-section-label">
              Private ({privateBoards.length})
            </span>
            {privateBoards.length === 0 ? (
              <p className="sidebar-empty">No private boards</p>
            ) : (
              <ul className="sidebar-board-list">
                {privateBoards.map((project) => (
                  <li
                    key={project.id}
                    className={`sidebar-board-row ${
                      selectedProjectId === project.id ? "sidebar-board-row--active" : ""
                    }`}
                  >
                    <button
                      type="button"
                      className="sidebar-board-btn"
                      onClick={() => selectProject(project)}
                    >
                      <span className="sidebar-board-name">{project.name}</span>
                    </button>
                    <button
                      type="button"
                      className="btn-icon btn-icon--danger sidebar-board-delete"
                      onClick={() => void deleteProject(project.id)}
                      title="Delete board"
                      aria-label={`Delete board ${project.name}`}
                    >
                      &times;
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">{user?.name?.[0]?.toUpperCase() ?? "?"}</div>
            <div className="user-meta">
              <span className="user-name">{user?.name}</span>
              <span className="user-email">{user?.email}</span>
            </div>
          </div>
          <button id="logout-btn" onClick={handleLogout} className="btn btn-ghost btn-sm">
            Sign out
          </button>
        </div>
      </aside>

      {/* ── Main Notion-style Workspace ───────────────────────── */}
      <main className="main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn btn-ghost btn-sm mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open boards menu"
            >
              Boards
            </button>

            <div className="breadcrumb">
              <span className="breadcrumb-root">Workspace</span>
              {selectedProject && (
                <>
                  <span className="breadcrumb-sep">/</span>
                  <span className="breadcrumb-current">{selectedProject.name}</span>
                  <span className="shared-badge">
                    {selectedProject.sharedWith.includes("*")
                      ? "Team"
                      : selectedProject.sharedWith.length > 0 || !isOwner
                        ? "Shared"
                        : "Private"}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="topbar-right">
            {selectedProject &&
              selectedProject.sharedWith.filter((e) => e !== "*").length > 0 && (
                <div className="shared-with-list topbar-pills">
                  {selectedProject.sharedWith
                    .filter((e) => e !== "*")
                    .slice(0, 3)
                    .map((email) => (
                      <span key={email} className="shared-user-pill" title={email}>
                        {email.split("@")[0]}
                      </span>
                    ))}
                </div>
              )}

            {selectedProject && (
              <>
                <button
                  type="button"
                  id="save-board-btn"
                  className="btn btn-ghost btn-sm"
                  onClick={() => void handleSaveBoard()}
                  disabled={isSaving}
                  title="Save board"
                >
                  {isSaving ? "Saving..." : justSaved ? "Saved" : "Save"}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShareModalOpen(true)}
                >
                  Share
                </button>
              </>
            )}
          </div>
        </header>

        {selectedProject ? (
          <div className="board-page">
            <div className="board-header">
              <div className="board-title-block">
                {editingBoardId === selectedProject.id ? (
                  <input
                    type="text"
                    value={boardTitleDraft}
                    onChange={(e) => setBoardTitleDraft(e.target.value)}
                    onBlur={() => void commitBoardRename()}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void commitBoardRename();
                      if (e.key === "Escape") setEditingBoardId(null);
                    }}
                    className="board-title-input"
                    autoFocus
                  />
                ) : (
                  <h1
                    className="board-title"
                    onClick={startBoardRename}
                    title="Click to rename board"
                  >
                    {selectedProject.name}
                  </h1>
                )}

                <div className="task-stats">
                  <span className="stat">{tasks.length} total</span>
                  <span className="stat">{todoCount} to do</span>
                  <span className="stat stat--pending">{inProgressCount} in progress</span>
                  <span className="stat stat--done">{doneCount} done</span>
                </div>
              </div>

              <div className="board-toolbar">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search cards..."
                  className="field-input field-input--sm board-search"
                  aria-label="Search cards"
                />

                <div className="priority-filter-group" role="group" aria-label="Filter by priority">
                  {(["all", "high", "medium", "low"] as PriorityFilter[]).map((level) => (
                    <button
                      key={level}
                      type="button"
                      className={`filter-chip ${
                        priorityFilter === level ? "filter-chip--active" : ""
                      }`}
                      onClick={() => setPriorityFilter(level)}
                    >
                      {level === "all"
                        ? "All"
                        : level.charAt(0).toUpperCase() + level.slice(1)}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  id="new-card-btn"
                  className="btn btn-primary btn-sm"
                  onClick={() => setAddModalState({ open: true, defaultStatus: "todo" })}
                >
                  + New card
                </button>
              </div>
            </div>

            <div className="board-canvas">
              {isTasksLoading ? (
                <div className="empty-state">
                  <p className="empty-state-msg">Loading board cards...</p>
                </div>
              ) : (
                <KanbanBoard
                  tasks={filteredTasks}
                  onMoveTask={moveTask}
                  onSelectTask={(task) => setEditingTask(task)}
                  onQuickAdd={handleQuickAdd}
                  onOpenAddModal={(defaultStatus) =>
                    setAddModalState({ open: true, defaultStatus })
                  }
                  onDeleteTask={deleteTask}
                />
              )}
            </div>
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-board-box">
              <p className="empty-state-msg">
                {projects.length === 0
                  ? "Create a shared board in the sidebar to get started."
                  : "Select a board from the sidebar to view cards."}
              </p>
            </div>
          </div>
        )}
      </main>

      {addModalState.open && (
        <AddTaskModal
          key={`add-${addModalState.defaultStatus}`}
          isOpen={addModalState.open}
          defaultStatus={addModalState.defaultStatus}
          onClose={() => setAddModalState({ open: false, defaultStatus: "todo" })}
          onAdd={createTask}
        />
      )}

      {editingTask && (
        <EditTaskModal
          key={editingTask.id}
          task={editingTask}
          onClose={() => setEditingTask(null)}
          onSave={updateTask}
          onDelete={deleteTask}
        />
      )}

      {shareModalOpen && selectedProject && (
        <ShareBoardModal
          key={selectedProject.id}
          project={selectedProject}
          isOwner={isOwner}
          onClose={() => setShareModalOpen(false)}
          onToggleWorkspaceAccess={(isSharedAll) =>
            setProjectVisibility(selectedProject.id, isSharedAll)
          }
          onInviteEmail={(email) => shareProject(selectedProject.id, email)}
          onRemoveEmail={(email) => unshareProject(selectedProject.id, email)}
        />
      )}
    </div>
  );
}
