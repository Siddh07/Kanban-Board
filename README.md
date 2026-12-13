# TaskMaster — Collaborative Kanban Board

A clean, Notion-inspired Kanban workspace built with **React**, **TypeScript**, and **Vite**, backed by a lightweight **Google Apps Script** Web App API. Designed for fast personal task tracking and shared team collaboration without heavy setup.

---

## Features

- **3-Column Kanban Board** — Organize cards across **To Do**, **In Progress**, and **Done** with smooth drag-and-drop reordering and quick move controls (`←` / `→`) for keyboard and mobile use.
- **Inline & Modal Card Management** — Quickly add cards directly inside any column (`+ New`) or open the card editor to update title, status, priority (`High`, `Medium`, `Low`), and detailed notes.
- **Shared & Private Boards** — Create **Team** boards accessible to all signed-in workspace members, or **Private** boards with granular email invites and collaborator management.
- **Notion-Style Workspace** — Collapsible board sidebar, inline-editable board titles, real-time card search, priority filter chips, and an explicit **Save** button alongside automatic background updates.
- **User Authentication** — Sign up and sign in with email and password, with session persistence across reloads.
- **Responsive Design** — Adapts cleanly from desktop multi-column views to tablet and mobile screens.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite |
| **Routing** | React Router DOM v7 |
| **Styling** | CSS Custom Properties & Tailwind CSS |
| **Backend API** | Google Apps Script Web App (`POST` JSON over `text/plain`) |

---

## Project Structure

```text
src/
├── components/
│   ├── AddTaskModal.tsx      # Create card modal (title, column, priority, notes)
│   ├── EditTaskModal.tsx     # Edit/delete card modal with metadata
│   ├── KanbanBoard.tsx       # 3-column Kanban layout and drag state
│   ├── KanbanCard.tsx        # Draggable card with priority badge & quick actions
│   ├── KanbanColumn.tsx      # Drop target column with inline quick-add
│   └── ShareBoardModal.tsx   # Team visibility & email collaborator controls
├── context/
│   └── TaskContext.tsx       # Workspace state, optimistic updates & API calls
├── lib/
│   └── api.ts                # Fetch wrapper for the Web App endpoint
├── pages/
│   ├── DashboardPage.tsx     # Sidebar, topbar, filters & Kanban workspace
│   ├── LoginPage.tsx         # Sign-in screen
│   └── RegisterPage.tsx      # Account registration screen
├── App.tsx                   # Application routes
├── index.css                 # Design tokens and component styles
└── main.tsx                  # Entry point
```

---

## Getting Started

### Prerequisites

- **Node.js** 18+ and **npm**
- A deployed Google Apps Script Web App endpoint (configured to execute as **Me** with access **Anyone**)

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/Siddh07/Kanban-Board.git
   cd Kanban-Board
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Configure environment variables**

   Create a `.env` file in the project root:

   ```env
   VITE_API_URL=https://script.google.com/macros/s/<your-deployment-id>/exec
   ```

4. **Start the development server**

   ```bash
   npm run dev
   ```

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server with HMR |
| `npm run build` | Type-check (`tsc -b`) and build production bundle into `dist/` |
| `npm run lint` | Run ESLint across all TypeScript/TSX files |
| `npm run preview` | Preview the production build locally |
