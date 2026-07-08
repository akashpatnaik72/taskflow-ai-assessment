import React, { useState, useEffect, useCallback } from "react";

const API_BASE = "http://localhost:8000";

function App() {
  // Theme state (persisted in localStorage)
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "dark");

  // Sync theme to body class
  useEffect(() => {
    if (theme === "light") {
      document.body.classList.add("light-theme");
    } else {
      document.body.classList.remove("light-theme");
    }
    localStorage.setItem("theme", theme);
  }, [theme]);

  // Data state
  const [allTasks, setAllTasks] = useState([]); // Used for statistics
  const [tasks, setTasks] = useState([]);       // Displayed tasks (fetched with backend query params)
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Creation state
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("medium"); // default: medium

  // Filtering / Search state
  const [statusFilter, setStatusFilter] = useState("all"); // 'all', 'active', 'completed'
  const [priorityFilter, setPriorityFilter] = useState(""); // '', 'low', 'medium', 'high'
  const [searchQuery, setSearchQuery] = useState("");

  // Editing state
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editPriority, setEditPriority] = useState("medium");

  // Feedback notifications (Toast)
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  // Fetch tasks
  const fetchTasks = useCallback(async () => {
    setIsLoading(true);
    try {
      setError(null);
      
      // 1. Fetch all tasks to keep statistics accurate
      const allRes = await fetch(`${API_BASE}/tasks`);
      if (!allRes.ok) throw new Error("Failed to fetch statistics");
      const allData = await allRes.json();
      setAllTasks(allData);

      // 2. Fetch displayed tasks based on priority filter using the backend endpoint: GET /tasks?priority=...
      let fetchUrl = `${API_BASE}/tasks`;
      if (priorityFilter) {
        fetchUrl += `?priority=${priorityFilter}`;
      }

      const res = await fetch(fetchUrl);
      if (!res.ok) throw new Error("Failed to fetch task list");
      const data = await res.json();
      setTasks(data);
    } catch (err) {
      setError(err.message || "An error occurred");
      showToast(err.message || "An error occurred", "error");
    } finally {
      setIsLoading(false);
    }
  }, [priorityFilter]);

  // Refresh lists on load or filter change
  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Add Task
  const handleAddTask = async (e) => {
    if (e) e.preventDefault();
    
    if (!title.trim()) {
      showToast("Task title cannot be empty", "error");
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          priority,
        }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail?.[0]?.msg || "Failed to create task");
      }

      setTitle("");
      setPriority("medium");
      showToast("Task created successfully", "success");
      fetchTasks();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  // Toggle Completed status
  const handleToggleComplete = async (task) => {
    try {
      const response = await fetch(`${API_BASE}/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          completed: !task.completed,
        }),
      });

      if (!response.ok) throw new Error("Failed to update status");
      const updated = await response.json();
      showToast(
        updated.completed ? "Task marked Done!" : "Task reactivated!",
        "success"
      );
      fetchTasks();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  // Save Edit
  const handleSaveEdit = async (id) => {
    if (!editTitle.trim()) {
      showToast("Title cannot be empty", "error");
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle.trim(),
          priority: editPriority,
        }),
      });

      if (!response.ok) throw new Error("Failed to save changes");
      showToast("Task updated successfully", "success");
      setEditingTaskId(null);
      fetchTasks();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  // Delete Task
  const handleDeleteTask = async (id) => {
    try {
      const response = await fetch(`${API_BASE}/tasks/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Failed to delete task");
      showToast("Task deleted", "success");
      fetchTasks();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  // Start Edit Mode
  const startEdit = (task) => {
    setEditingTaskId(task.id);
    setEditTitle(task.title);
    setEditPriority(task.priority);
  };

  // Calculate Statistics (Always based on ALL tasks)
  const totalCount = allTasks.length;
  const completedCount = allTasks.filter((t) => t.completed).length;
  const remainingCount = totalCount - completedCount;
  const highPriorityCount = allTasks.filter((t) => t.priority === "high").length;
  const completionPercentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  // Process and filter displayed tasks locally based on search query
  const getProcessedTasks = () => {
    let result = [...tasks];

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter((t) => t.title.toLowerCase().includes(query));
    }

    return result;
  };

  const processedTasks = getProcessedTasks();

  // Helper weight for smart sorting priority (high = 1, medium = 2, low = 3)
  const getPriorityWeight = (p) => {
    if (p === "high") return 1;
    if (p === "medium") return 2;
    if (p === "low") return 3;
    return 4;
  };

  // 1. Focus Tasks: completed = false && priority = high
  const focusTasks = processedTasks
    .filter((t) => !t.completed && t.priority === "high");

  // 2. Active Tasks: incomplete tasks, sorted by priority (high -> medium -> low)
  const activeTasks = processedTasks
    .filter((t) => !t.completed)
    .sort((a, b) => getPriorityWeight(a.priority) - getPriorityWeight(b.priority));

  // 3. Completed Tasks: completed = true, sorted by priority
  const completedTasks = processedTasks
    .filter((t) => t.completed)
    .sort((a, b) => getPriorityWeight(a.priority) - getPriorityWeight(b.priority));

  return (
    <div className="dashboard-container">
      {/* Toast Notification */}
      {toast && (
        <div className={`toast toast-${toast.type}`}>
          <span className="toast-icon">
            {toast.type === "success" ? "✓" : "⚡"}
          </span>
          <span className="toast-message">{toast.message}</span>
        </div>
      )}

      {/* Main Header */}
      <header className="dashboard-header">
        <div className="header-info-row">
          <div className="header-info">
            <h1>Productivity Dashboard</h1>
            <p>Organize your tasks, prioritize what matters, and execute.</p>
          </div>
          
          {/* Visible Theme Toggle Button */}
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="theme-toggle-btn"
            title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          >
            {theme === "dark" ? (
              <svg viewBox="0 0 24 24" className="theme-icon">
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="theme-icon">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )}
          </button>
        </div>
        
        {/* Statistics Cards */}
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-value">{totalCount}</span>
            <span className="stat-label">Total Tasks</span>
          </div>
          <div className="stat-card completed">
            <span className="stat-value">{completedCount}</span>
            <span className="stat-label">Completed</span>
          </div>
          <div className="stat-card remaining">
            <span className="stat-value">{remainingCount}</span>
            <span className="stat-label">Remaining</span>
          </div>
          <div className="stat-card urgent">
            <span className="stat-value">{highPriorityCount}</span>
            <span className="stat-label">Urgent (High)</span>
          </div>
        </div>
      </header>

      {/* Two-Column Grid */}
      <main className="dashboard-grid">
        {/* LEFT COLUMN: Creation Panel */}
        <section className="left-panel">
          <div className="card panel-card">
            <h2>Create New Task</h2>
            <p className="panel-subtitle">Plan a new assignment and assign importance</p>
            
            <form onSubmit={handleAddTask} className="create-task-form">
              <div className="form-group">
                <label htmlFor="task-title">Task Title</label>
                <input
                  id="task-title"
                  type="text"
                  placeholder="What needs to be done?"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="input-title-large"
                />
              </div>

              <div className="form-group">
                <label>Select Priority</label>
                <div className="priority-cards">
                  {/* High Card */}
                  <button
                    type="button"
                    onClick={() => setPriority("high")}
                    className={`priority-card priority-card-high ${
                      priority === "high" ? "selected" : ""
                    }`}
                  >
                    <span className="p-dot"></span>
                    <span className="p-name">High Priority</span>
                    {priority === "high" && (
                      <span className="check-indicator">
                        <svg viewBox="0 0 24 24" className="check-icon">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </span>
                    )}
                  </button>

                  {/* Medium Card */}
                  <button
                    type="button"
                    onClick={() => setPriority("medium")}
                    className={`priority-card priority-card-medium ${
                      priority === "medium" ? "selected" : ""
                    }`}
                  >
                    <span className="p-dot"></span>
                    <span className="p-name">Medium Priority</span>
                    {priority === "medium" && (
                      <span className="check-indicator">
                        <svg viewBox="0 0 24 24" className="check-icon">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </span>
                    )}
                  </button>

                  {/* Low Card */}
                  <button
                    type="button"
                    onClick={() => setPriority("low")}
                    className={`priority-card priority-card-low ${
                      priority === "low" ? "selected" : ""
                    }`}
                  >
                    <span className="p-dot"></span>
                    <span className="p-name">Low Priority</span>
                    {priority === "low" && (
                      <span className="check-indicator">
                        <svg viewBox="0 0 24 24" className="check-icon">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </span>
                    )}
                  </button>
                </div>
              </div>

              <button type="submit" className="btn-submit-task">
                Add Task
              </button>
            </form>
          </div>
        </section>

        {/* RIGHT COLUMN: Task Workspace */}
        <section className="right-panel">
          <div className="card panel-card flex-column">
            
            {/* Visual Progress Overview */}
            <div className="progress-section">
              <div className="progress-header">
                <span className="progress-text">{completedCount} of {totalCount} tasks completed</span>
                <span className="progress-percent">{completionPercentage}% complete</span>
              </div>
              <div className="progress-bar-container">
                <div className="progress-bar-fill" style={{ width: `${completionPercentage}%` }}></div>
              </div>
            </div>

            {/* Search and Filters Bar */}
            <div className="management-controls">
              
              {/* Search Bar */}
              <div className="search-bar">
                <svg viewBox="0 0 24 24" className="search-icon">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="text"
                  placeholder="Search tasks by title..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="search-input"
                />
              </div>

              {/* Status and Priority Filters in a Grid */}
              <div className="filters-grid">
                <div className="filter-group-inline">
                  <span className="filter-label">Status:</span>
                  <div className="filter-pills">
                    <button
                      onClick={() => setStatusFilter("all")}
                      className={`filter-pill ${statusFilter === "all" ? "active" : ""}`}
                    >
                      All
                    </button>
                    <button
                      onClick={() => setStatusFilter("active")}
                      className={`filter-pill ${statusFilter === "active" ? "active" : ""}`}
                    >
                      Active
                    </button>
                    <button
                      onClick={() => setStatusFilter("completed")}
                      className={`filter-pill ${statusFilter === "completed" ? "active" : ""}`}
                    >
                      Completed
                    </button>
                  </div>
                </div>

                <div className="filter-group-inline">
                  <span className="filter-label">Priority:</span>
                  <div className="filter-pills">
                    <button
                      onClick={() => setPriorityFilter("")}
                      className={`filter-pill ${priorityFilter === "" ? "active" : ""}`}
                    >
                      All
                    </button>
                    <button
                      onClick={() => setPriorityFilter("low")}
                      className={`filter-pill ${priorityFilter === "low" ? "active" : ""}`}
                    >
                      Low
                    </button>
                    <button
                      onClick={() => setPriorityFilter("medium")}
                      className={`filter-pill ${priorityFilter === "medium" ? "active" : ""}`}
                    >
                      Medium
                    </button>
                    <button
                      onClick={() => setPriorityFilter("high")}
                      className={`filter-pill ${priorityFilter === "high" ? "active" : ""}`}
                    >
                      High
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Vertical Workflow Lists Area */}
            <div className="task-scroll-area">
              {isLoading ? (
                <div className="loading-state">
                  <div className="spinner"></div>
                  <p>Fetching tasks...</p>
                </div>
              ) : processedTasks.length === 0 ? (
                <div className="empty-state">
                  <p>No tasks yet. Add your first task.</p>
                </div>
              ) : (
                <div className="workflow-container">
                  
                  {/* SECTION 1: FOCUS TASKS (Need Attention) */}
                  {(statusFilter === "all" || statusFilter === "active") && (
                    <div className="workflow-section focus-section">
                      <div className="workflow-header-row">
                        <h3>⚡ Need Attention (Focus Queue)</h3>
                        <span className="section-dot dot-red"></span>
                      </div>
                      
                      {focusTasks.length === 0 ? (
                        <div className="section-empty-state">
                          <p>No urgent tasks right now.</p>
                        </div>
                      ) : (
                        <div className="task-items-grid">
                          {focusTasks.map((task) => (
                            <TaskCard
                              key={`focus-${task.id}`}
                              task={task}
                              editingTaskId={editingTaskId}
                              editTitle={editTitle}
                              editPriority={editPriority}
                              setEditTitle={setEditTitle}
                              setEditPriority={setEditPriority}
                              onToggleComplete={handleToggleComplete}
                              onStartEdit={startEdit}
                              onSaveEdit={handleSaveEdit}
                              onCancelEdit={() => setEditingTaskId(null)}
                              onDelete={handleDeleteTask}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Flow Arrow */}
                  {(statusFilter === "all" || statusFilter === "active") && (
                    <div className="workflow-arrow">↓</div>
                  )}

                  {/* SECTION 2: ACTIVE TASKS (Working) */}
                  {(statusFilter === "all" || statusFilter === "active") && (
                    <div className="workflow-section active-section">
                      <div className="workflow-header-row">
                        <h3>📋 Working (Active Tasks)</h3>
                        <span className="section-dot dot-blue"></span>
                      </div>

                      {activeTasks.length === 0 ? (
                        <div className="section-empty-state">
                          <p>No active tasks in this view.</p>
                        </div>
                      ) : (
                        <div className="task-items-grid">
                          {activeTasks.map((task) => (
                            <TaskCard
                              key={`active-${task.id}`}
                              task={task}
                              editingTaskId={editingTaskId}
                              editTitle={editTitle}
                              editPriority={editPriority}
                              setEditTitle={setEditTitle}
                              setEditPriority={setEditPriority}
                              onToggleComplete={handleToggleComplete}
                              onStartEdit={startEdit}
                              onSaveEdit={handleSaveEdit}
                              onCancelEdit={() => setEditingTaskId(null)}
                              onDelete={handleDeleteTask}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Flow Arrow */}
                  {statusFilter === "all" && (
                    <div className="workflow-arrow">↓</div>
                  )}

                  {/* SECTION 3: COMPLETED TASKS (Done) */}
                  {(statusFilter === "all" || statusFilter === "completed") && (
                    <div className="workflow-section completed-section">
                      <div className="workflow-header-row">
                        <h3>✓ Done (Completed Tasks)</h3>
                        <span className="section-dot dot-green"></span>
                      </div>

                      {completedTasks.length === 0 ? (
                        <div className="section-empty-state">
                          <p>No completed tasks yet.</p>
                        </div>
                      ) : (
                        <div className="task-items-grid">
                          {completedTasks.map((task) => (
                            <TaskCard
                              key={`completed-${task.id}`}
                              task={task}
                              editingTaskId={editingTaskId}
                              editTitle={editTitle}
                              editPriority={editPriority}
                              setEditTitle={setEditTitle}
                              setEditPriority={setEditPriority}
                              onToggleComplete={handleToggleComplete}
                              onStartEdit={startEdit}
                              onSaveEdit={handleSaveEdit}
                              onCancelEdit={() => setEditingTaskId(null)}
                              onDelete={handleDeleteTask}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                </div>
              )}
            </div>

          </div>
        </section>
      </main>
    </div>
  );
}

// Upgraded TaskCard component
function TaskCard({
  task,
  editingTaskId,
  editTitle,
  editPriority,
  setEditTitle,
  setEditPriority,
  onToggleComplete,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onDelete,
}) {
  const isEditing = editingTaskId === task.id;

  return (
    <div className={`task-dashboard-card ${task.completed ? "card-completed" : ""}`}>
      {isEditing ? (
        <div className="task-edit-panel">
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            className="input-edit-title"
          />
          <div className="edit-controls-row">
            <select
              value={editPriority}
              onChange={(e) => setEditPriority(e.target.value)}
              className="select-edit-priority"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            <div className="edit-action-btns">
              <button onClick={() => onSaveEdit(task.id)} className="btn-edit-save">
                Save
              </button>
              <button onClick={onCancelEdit} className="btn-edit-cancel">
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="task-view-panel">
          <div className="task-view-top">
            <div className="checkbox-wrapper">
              <input
                type="checkbox"
                checked={task.completed}
                onChange={() => onToggleComplete(task)}
                className="modern-checkbox"
                id={`chk-${task.id}-${task.completed ? "comp" : "act"}`}
              />
              <label htmlFor={`chk-${task.id}-${task.completed ? "comp" : "act"}`} className="checkbox-label"></label>
            </div>
            
            <span className="task-card-title">{task.title}</span>
          </div>

          <div className="task-view-bottom">
            <div className="card-tags-row">
              <span className={`badge-pill badge-p-${task.priority}`}>
                {task.priority === "high" ? "Urgent" : task.priority === "medium" ? "Attention" : "Low Importance"}
              </span>
              <span className={`badge-state ${task.completed ? "state-completed" : "state-active"}`}>
                {task.completed ? "Completed" : "Active"}
              </span>
            </div>

            <div className="card-actions">
              <button
                onClick={() => onStartEdit(task)}
                className="action-link-btn"
                title="Edit task"
              >
                Edit
              </button>
              <button
                onClick={() => onDelete(task.id)}
                className="action-link-btn delete"
                title="Delete task"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
