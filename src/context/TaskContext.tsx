import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import { api } from "../lib/api";

// ── Types ─────────────────────────────────────────────────────

export type TaskStatus   = "todo" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high";

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface Project {
  id: string;
  userId: string;
  name: string;
  createdAt: string;
  sharedWith: string[];
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  position: number;
  completed: boolean;
  createdAt: string;
  updatedBy: string;
  updatedAt: string;
}

export interface CreateTaskInput {
  title: string;
  status?: TaskStatus;
  description?: string;
  priority?: TaskPriority;
}

export type UpdateTaskPatch = Partial<
  Pick<Task, "title" | "description" | "status" | "priority" | "position">
>;

interface TaskContextType {
  user: User | null;
  projects: Project[];
  tasks: Task[];
  isTasksLoading: boolean;
  loading: boolean;
  isSaving: boolean;
  selectedProjectId: string | null;

  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  setSelectedProjectId: React.Dispatch<React.SetStateAction<string | null>>;

  // Data Methods
  fetchProjects: (userId: string, userEmail: string) => Promise<void>;
  fetchTasks: (projectId: string) => Promise<void>;
  clearProjectTaskCache: (projectId: string) => void;
  saveBoard: () => Promise<boolean>;
  logout: () => void;

  // Board / Project Operations
  createProject: (name: string, isSharedAll?: boolean) => Promise<string | null>;
  renameProject: (projectId: string, name: string) => Promise<boolean>;
  deleteProject: (projectId: string) => Promise<void>;
  shareProject: (projectId: string, email: string) => Promise<boolean>;
  unshareProject: (projectId: string, email: string) => Promise<boolean>;
  setProjectVisibility: (projectId: string, isSharedAll: boolean) => Promise<boolean>;

  // Card / Task Operations
  createTask: (input: CreateTaskInput) => Promise<void>;
  updateTask: (taskId: string, patch: UpdateTaskPatch) => Promise<void>;
  moveTask: (taskId: string, targetStatus: TaskStatus, targetIndex?: number) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
}

// ── Normalizers ───────────────────────────────────────────────

const VALID_STATUSES: TaskStatus[]     = ["todo", "in_progress", "done"];
const VALID_PRIORITIES: TaskPriority[] = ["low", "medium", "high"];

function normalizeProject(raw: Record<string, unknown>): Project {
  const shared = Array.isArray(raw.sharedWith)
    ? raw.sharedWith.map((item) => String(item))
    : [];

  return {
    id:         String(raw.id ?? ""),
    userId:     String(raw.userId ?? ""),
    name:       String(raw.name ?? "Untitled Board"),
    createdAt:  String(raw.createdAt ?? ""),
    sharedWith: shared,
  };
}

function normalizeTask(raw: Record<string, unknown>, fallbackPos = 0): Task {
  const rawCompleted = Boolean(raw.completed);
  const rawStatus = String(raw.status ?? "");
  const status: TaskStatus = VALID_STATUSES.includes(rawStatus as TaskStatus)
    ? (rawStatus as TaskStatus)
    : rawCompleted
      ? "done"
      : "todo";

  const rawPriority = String(raw.priority ?? "");
  const priority: TaskPriority = VALID_PRIORITIES.includes(rawPriority as TaskPriority)
    ? (rawPriority as TaskPriority)
    : "medium";

  const parsedPos = Number(raw.position);
  const position = Number.isFinite(parsedPos) ? parsedPos : fallbackPos;

  return {
    id:          String(raw.id ?? ""),
    projectId:   String(raw.projectId ?? ""),
    title:       String(raw.title ?? ""),
    description: String(raw.description ?? ""),
    status,
    priority,
    position,
    completed:   status === "done",
    createdAt:   String(raw.createdAt ?? ""),
    updatedBy:   String(raw.updatedBy ?? ""),
    updatedAt:   String(raw.updatedAt ?? raw.createdAt ?? ""),
  };
}

function sortTasks(list: Task[]): Task[] {
  return [...list].sort((a, b) => {
    if (a.position !== b.position) return a.position - b.position;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

// ── Context ───────────────────────────────────────────────────

const TaskContext = createContext<TaskContextType | null>(null);

export const TaskProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser]                           = useState<User | null>(null);
  const [projects, setProjects]                   = useState<Project[]>([]);
  const [loading, setLoading]                     = useState(true);
  const [isSaving, setIsSaving]                   = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  const [projectTasks, setProjectTasks] = useState<Record<string, Task[]>>({});
  const fetchedRef = useRef<Set<string>>(new Set());

  // Tracks active mutations so background polling never overwrites optimistic UI.
  const activeMutationsRef = useRef(0);

  const tasks: Task[] = selectedProjectId
    ? (projectTasks[selectedProjectId] ?? [])
    : [];

  const isTasksLoading = selectedProjectId
    ? projectTasks[selectedProjectId] === undefined
    : false;

  const _setTasksInternal = useCallback(
    (projectId: string, updater: Task[] | ((prev: Task[]) => Task[])) => {
      setProjectTasks((prev) => {
        const current = prev[projectId] ?? [];
        const next    = typeof updater === "function" ? updater(current) : updater;
        return { ...prev, [projectId]: next };
      });
    },
    []
  );

  // ── fetchProjects ─────────────────────────────────────────────
  const fetchProjects = useCallback(async (userId: string, userEmail: string) => {
    try {
      const data = await api("getProjects", { userId, userEmail });
      const rawList = Array.isArray(data.projects)
        ? (data.projects as Record<string, unknown>[])
        : [];
      setProjects(rawList.map(normalizeProject));
    } catch (err) {
      console.error("fetchProjects failed:", err);
    }
  }, []);

  // ── fetchTasks ────────────────────────────────────────────────
  const fetchTasks = useCallback(async (projectId: string) => {
    if (fetchedRef.current.has(projectId)) return;
    fetchedRef.current.add(projectId);
    try {
      const data = await api("getTasks", { projectId });
      const rawList = Array.isArray(data.tasks)
        ? (data.tasks as Record<string, unknown>[])
        : [];
      const fetched = sortTasks(rawList.map((item, idx) => normalizeTask(item, idx)));
      setProjectTasks((prev) => ({ ...prev, [projectId]: fetched }));
    } catch (err) {
      fetchedRef.current.delete(projectId);
      console.error("fetchTasks failed:", err);
    }
  }, []);

  // ── Logout ────────────────────────────────────────────────────
  const logout = useCallback(() => {
    ["userId", "userName", "userEmail"].forEach((k) => localStorage.removeItem(k));
    fetchedRef.current.clear();
    setUser(null);
    setProjects([]);
    setProjectTasks({});
    setSelectedProjectId(null);
  }, []);

  // ── Board / Project Operations ────────────────────────────────
  const createProject = async (name: string, isSharedAll = true): Promise<string | null> => {
    if (!user) return null;
    const trimmed = name.trim();
    if (!trimmed) return null;

    activeMutationsRef.current += 1;
    const tempId = crypto.randomUUID();
    const temp: Project = {
      id:         tempId,
      userId:     user.id,
      name:       trimmed,
      createdAt:  new Date().toISOString(),
      sharedWith: isSharedAll ? ["*"] : [],
    };

    setProjects((prev) => [...prev, temp]);
    setSelectedProjectId(tempId);
    _setTasksInternal(tempId, []);

    try {
      const data = await api("createProject", {
        userId: user.id,
        name:   trimmed,
        isSharedAll,
      });
      if (data.success && data.project) {
        const real = normalizeProject(data.project as Record<string, unknown>);
        setProjects((prev) => prev.map((p) => (p.id === tempId ? real : p)));
        setProjectTasks((prev) => {
          const next = { ...prev };
          const tempTasks = next[tempId] ?? [];
          delete next[tempId];
          next[real.id] = tempTasks;
          return next;
        });
        fetchedRef.current.add(real.id);
        setSelectedProjectId(real.id);
        return real.id;
      }
      setProjects((prev) => prev.filter((p) => p.id !== tempId));
      return null;
    } catch (err) {
      console.error("createProject failed:", err);
      setProjects((prev) => prev.filter((p) => p.id !== tempId));
      return null;
    } finally {
      activeMutationsRef.current -= 1;
    }
  };

  const renameProject = async (projectId: string, name: string): Promise<boolean> => {
    if (!user) return false;
    const trimmed = name.trim();
    if (!trimmed) return false;

    const existing = projects.find((p) => p.id === projectId);
    if (!existing || existing.name === trimmed) return false;

    activeMutationsRef.current += 1;
    const prevName = existing.name;
    setProjects((prev) => prev.map((p) => (p.id === projectId ? { ...p, name: trimmed } : p)));

    try {
      const data = await api("renameProject", {
        projectId,
        name:      trimmed,
        userId:    user.id,
        userEmail: user.email,
      });
      if (!data.success) {
        setProjects((prev) => prev.map((p) => (p.id === projectId ? { ...p, name: prevName } : p)));
        return false;
      }
      return true;
    } catch (err) {
      console.error("renameProject failed:", err);
      setProjects((prev) => prev.map((p) => (p.id === projectId ? { ...p, name: prevName } : p)));
      return false;
    } finally {
      activeMutationsRef.current -= 1;
    }
  };

  const deleteProject = async (projectId: string) => {
    if (!user) return;
    activeMutationsRef.current += 1;
    const snapshot = projects.find((p) => p.id === projectId);
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    if (selectedProjectId === projectId) setSelectedProjectId(null);

    try {
      const data = await api("deleteProject", { projectId, userId: user.id });
      if (!data.success && snapshot) {
        setProjects((prev) => [...prev, snapshot]);
      }
    } catch (err) {
      console.error("deleteProject failed:", err);
      if (snapshot) setProjects((prev) => [...prev, snapshot]);
    } finally {
      activeMutationsRef.current -= 1;
    }
  };

  const shareProject = async (projectId: string, email: string): Promise<boolean> => {
    if (!user) return false;
    const normalized = email.trim().toLowerCase();
    if (!normalized) return false;

    activeMutationsRef.current += 1;
    try {
      const data = await api("shareProject", {
        projectId,
        email:  normalized,
        userId: user.id,
      });
      if (data.success) {
        const sharedWith = Array.isArray(data.sharedWith)
          ? (data.sharedWith as string[])
          : [];
        setProjects((prev) =>
          prev.map((p) => (p.id === projectId ? { ...p, sharedWith } : p))
        );
        return true;
      }
      return false;
    } catch (err) {
      console.error("shareProject failed:", err);
      return false;
    } finally {
      activeMutationsRef.current -= 1;
    }
  };

  const unshareProject = async (projectId: string, email: string): Promise<boolean> => {
    if (!user) return false;
    activeMutationsRef.current += 1;
    try {
      const data = await api("unshareProject", {
        projectId,
        email,
        userId: user.id,
      });
      if (data.success) {
        const sharedWith = Array.isArray(data.sharedWith)
          ? (data.sharedWith as string[])
          : [];
        setProjects((prev) =>
          prev.map((p) => (p.id === projectId ? { ...p, sharedWith } : p))
        );
        return true;
      }
      return false;
    } catch (err) {
      console.error("unshareProject failed:", err);
      return false;
    } finally {
      activeMutationsRef.current -= 1;
    }
  };

  const setProjectVisibility = async (
    projectId: string,
    isSharedAll: boolean
  ): Promise<boolean> => {
    if (!user) return false;
    activeMutationsRef.current += 1;
    try {
      const data = await api("setProjectVisibility", {
        projectId,
        userId: user.id,
        isSharedAll,
      });
      if (data.success) {
        const sharedWith = Array.isArray(data.sharedWith)
          ? (data.sharedWith as string[])
          : [];
        setProjects((prev) =>
          prev.map((p) => (p.id === projectId ? { ...p, sharedWith } : p))
        );
        return true;
      }
      return false;
    } catch (err) {
      console.error("setProjectVisibility failed:", err);
      return false;
    } finally {
      activeMutationsRef.current -= 1;
    }
  };

  // ── Card / Task Operations ────────────────────────────────────
  const createTask = async (input: CreateTaskInput) => {
    if (!selectedProjectId) return;
    const projectId = selectedProjectId;
    const trimmedTitle = input.title.trim();
    if (!trimmedTitle) return;

    const status: TaskStatus     = input.status ?? "todo";
    const priority: TaskPriority = input.priority ?? "medium";
    const description            = input.description?.trim() ?? "";
    const updatedBy              = user?.name ?? "";
    const now                    = new Date().toISOString();

    activeMutationsRef.current += 1;
    const currentColCount = (projectTasks[projectId] ?? []).filter(
      (t) => t.status === status
    ).length;

    const tempId = crypto.randomUUID();
    const temp: Task = {
      id:          tempId,
      projectId,
      title:       trimmedTitle,
      description,
      status,
      priority,
      position:    currentColCount,
      completed:   status === "done",
      createdAt:   now,
      updatedBy,
      updatedAt:   now,
    };

    _setTasksInternal(projectId, (prev) => [...prev, temp]);

    try {
      const data = await api("createTask", {
        projectId,
        title:       trimmedTitle,
        status,
        description,
        priority,
        updatedBy,
      });
      if (data.success && data.task) {
        const created = normalizeTask(data.task as Record<string, unknown>, currentColCount);
        _setTasksInternal(projectId, (prev) =>
          sortTasks(prev.map((t) => (t.id === tempId ? created : t)))
        );
      } else {
        _setTasksInternal(projectId, (prev) => prev.filter((t) => t.id !== tempId));
      }
    } catch (err) {
      console.error("createTask failed:", err);
      _setTasksInternal(projectId, (prev) => prev.filter((t) => t.id !== tempId));
    } finally {
      activeMutationsRef.current -= 1;
    }
  };

  const updateTask = async (taskId: string, patch: UpdateTaskPatch) => {
    if (!selectedProjectId) return;
    const projectId = selectedProjectId;
    const currentList = projectTasks[projectId] ?? [];
    const target = currentList.find((t) => t.id === taskId);
    if (!target) return;

    const updatedBy = user?.name ?? target.updatedBy;
    const now       = new Date().toISOString();
    const nextStatus = patch.status ?? target.status;

    const optimistic: Task = {
      ...target,
      ...patch,
      status:    nextStatus,
      completed: nextStatus === "done",
      updatedBy,
      updatedAt: now,
    };

    activeMutationsRef.current += 1;
    _setTasksInternal(projectId, (prev) =>
      sortTasks(prev.map((t) => (t.id === taskId ? optimistic : t)))
    );

    try {
      const data = await api("updateTask", {
        taskId,
        ...patch,
        completed: nextStatus === "done",
        updatedBy,
      });
      if (data.success && data.task) {
        const saved = normalizeTask(data.task as Record<string, unknown>, optimistic.position);
        _setTasksInternal(projectId, (prev) =>
          sortTasks(prev.map((t) => (t.id === taskId ? saved : t)))
        );
      } else {
        throw new Error("updateTask failed");
      }
    } catch (err) {
      console.error("updateTask failed:", err);
      _setTasksInternal(projectId, (prev) =>
        sortTasks(prev.map((t) => (t.id === taskId ? target : t)))
      );
    } finally {
      activeMutationsRef.current -= 1;
    }
  };

  const moveTask = async (
    taskId: string,
    targetStatus: TaskStatus,
    targetIndex?: number
  ) => {
    if (!selectedProjectId) return;
    const projectId = selectedProjectId;
    const snapshot  = projectTasks[projectId] ?? [];
    const moving    = snapshot.find((t) => t.id === taskId);
    if (!moving) return;

    const updatedBy = user?.name ?? moving.updatedBy;
    const now       = new Date().toISOString();
    const sourceStatus = moving.status;

    const withoutMoving = snapshot.filter((t) => t.id !== taskId);
    const destCol = sortTasks(withoutMoving.filter((t) => t.status === targetStatus));
    const insertAt =
      targetIndex !== undefined
        ? Math.max(0, Math.min(targetIndex, destCol.length))
        : destCol.length;

    const movedTask: Task = {
      ...moving,
      status:    targetStatus,
      completed: targetStatus === "done",
      updatedBy,
      updatedAt: now,
    };

    destCol.splice(insertAt, 0, movedTask);

    const reindexedDest = destCol.map((t, idx) => ({
      ...t,
      position:  idx,
      updatedBy: t.id === taskId ? updatedBy : t.updatedBy,
      updatedAt: t.id === taskId ? now : t.updatedAt,
    }));

    let reindexedSource: Task[] = [];
    if (sourceStatus !== targetStatus) {
      reindexedSource = sortTasks(
        withoutMoving.filter((t) => t.status === sourceStatus)
      ).map((t, idx) => ({ ...t, position: idx }));
    }

    const untouched = withoutMoving.filter(
      (t) => t.status !== targetStatus && t.status !== sourceStatus
    );

    const nextTasks = sortTasks([...untouched, ...reindexedSource, ...reindexedDest]);
    const updates = [...reindexedSource, ...reindexedDest].map((t) => ({
      taskId:   t.id,
      status:   t.status,
      position: t.position,
    }));

    activeMutationsRef.current += 1;
    _setTasksInternal(projectId, nextTasks);

    try {
      const data = await api("reorderTasks", {
        projectId,
        updates,
        updatedBy,
      });
      if (!data.success) {
        // Fallback to single updateTask if backend only supports updateTask
        const fallback = await api("updateTask", {
          taskId,
          status:    targetStatus,
          position:  insertAt,
          completed: targetStatus === "done",
          updatedBy,
        });
        if (!fallback.success) throw new Error("moveTask failed");
      }
    } catch (err) {
      console.error("moveTask failed:", err);
      _setTasksInternal(projectId, snapshot);
    } finally {
      activeMutationsRef.current -= 1;
    }
  };

  const deleteTask = async (taskId: string) => {
    if (!selectedProjectId) return;
    const projectId = selectedProjectId;
    const snapshot  = (projectTasks[projectId] || []).find((t) => t.id === taskId);

    activeMutationsRef.current += 1;
    _setTasksInternal(projectId, (prev) => prev.filter((t) => t.id !== taskId));

    try {
      const data = await api("deleteTask", { taskId });
      if (!data.success && snapshot) {
        _setTasksInternal(projectId, (prev) => sortTasks([...prev, snapshot]));
      }
    } catch (err) {
      console.error("deleteTask failed:", err);
      if (snapshot) _setTasksInternal(projectId, (prev) => sortTasks([...prev, snapshot]));
    } finally {
      activeMutationsRef.current -= 1;
    }
  };

  const clearProjectTaskCache = useCallback((projectId: string) => {
    fetchedRef.current.delete(projectId);
    setProjectTasks((prev) => {
      const next = { ...prev };
      delete next[projectId];
      return next;
    });
  }, []);

  // ── Manual Save & Silent Background Refresh ───────────────────
  const refreshInBackground = useCallback(async () => {
    if (activeMutationsRef.current > 0 || !user || document.hidden) return;
    try {
      const pData = await api("getProjects", { userId: user.id, userEmail: user.email });
      if (activeMutationsRef.current === 0 && pData.success) {
        const rawProjects = Array.isArray(pData.projects)
          ? (pData.projects as Record<string, unknown>[])
          : [];
        setProjects(rawProjects.map(normalizeProject));
      }
      if (selectedProjectId) {
        const tData = await api("getTasks", { projectId: selectedProjectId });
        if (activeMutationsRef.current === 0 && tData.success) {
          const rawTasks = Array.isArray(tData.tasks)
            ? (tData.tasks as Record<string, unknown>[])
            : [];
          const incoming = sortTasks(
            rawTasks.map((item, idx) => normalizeTask(item, idx))
          );
          setProjectTasks((prev) => ({ ...prev, [selectedProjectId]: incoming }));
        }
      }
    } catch {
      // Silent background refresh — retry on next interval
    }
  }, [user, selectedProjectId]);

  const saveBoard = useCallback(async (): Promise<boolean> => {
    if (!user || !selectedProjectId) return false;
    setIsSaving(true);
    activeMutationsRef.current += 1;

    try {
      const currentTasks = projectTasks[selectedProjectId] ?? [];
      if (currentTasks.length > 0) {
        const updates = currentTasks.map((t) => ({
          taskId:   t.id,
          status:   t.status,
          position: t.position,
        }));
        const saveRes = await api("reorderTasks", {
          projectId: selectedProjectId,
          updates,
          updatedBy: user.name,
        });
        if (!saveRes.success) return false;
      }

      const [pData, tData] = await Promise.all([
        api("getProjects", { userId: user.id, userEmail: user.email }),
        api("getTasks", { projectId: selectedProjectId }),
      ]);

      if (pData.success) {
        const rawProjects = Array.isArray(pData.projects)
          ? (pData.projects as Record<string, unknown>[])
          : [];
        setProjects(rawProjects.map(normalizeProject));
      }

      if (tData.success) {
        const rawTasks = Array.isArray(tData.tasks)
          ? (tData.tasks as Record<string, unknown>[])
          : [];
        const incoming = sortTasks(
          rawTasks.map((item, idx) => normalizeTask(item, idx))
        );
        setProjectTasks((prev) => ({ ...prev, [selectedProjectId]: incoming }));
      }

      return true;
    } catch (err) {
      console.error("saveBoard failed:", err);
      return false;
    } finally {
      activeMutationsRef.current -= 1;
      setIsSaving(false);
    }
  }, [user, selectedProjectId, projectTasks]);

  useEffect(() => {
    const timer = setInterval(refreshInBackground, 6000);
    return () => clearInterval(timer);
  }, [refreshInBackground]);

  useEffect(() => {
    const userId    = localStorage.getItem("userId");
    const userName  = localStorage.getItem("userName");
    const userEmail = localStorage.getItem("userEmail");
    if (userId && userName && userEmail) {
      setUser({ id: userId, name: userName, email: userEmail });
      fetchProjects(userId, userEmail).finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [fetchProjects]);

  return (
    <TaskContext.Provider
      value={{
        user,
        projects,
        tasks,
        isTasksLoading,
        loading,
        isSaving,
        selectedProjectId,
        setUser,
        setSelectedProjectId,
        fetchProjects,
        fetchTasks,
        clearProjectTaskCache,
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
      }}
    >
      {children}
    </TaskContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useTask = (): TaskContextType => {
  const context = useContext(TaskContext);
  if (!context) throw new Error("useTask must be used within a <TaskProvider>");
  return context;
};
