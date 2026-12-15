(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.TestWebApp = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const STORAGE_KEY = "test-new-app-state-v1";

  /**
   * Create the default application state.
   */
  function createInitialState() {
    return {
      count: 0,
      theme: "light",
      tasks: [],
    };
  }

  /**
   * Adjust the counter value by a delta, or reset to 0 when delta is null.
   */
  function updateCount(state, delta) {
    const nextCount = delta === null ? 0 : state.count + delta;
    return { ...state, count: nextCount };
  }

  /**
   * Toggle between light and dark theme.
   */
  function toggleTheme(state) {
    return { ...state, theme: state.theme === "dark" ? "light" : "dark" };
  }

  /**
   * Add a trimmed task to the state if non-empty.
   */
  function addTask(state, title, id) {
    const cleanTitle = String(title || "").trim();
    if (!cleanTitle) {
      return state;
    }
    const task = {
      id: id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title: cleanTitle,
      completed: false,
    };
    return { ...state, tasks: [...state.tasks, task] };
  }

  /**
   * Toggle completion state of a task by id.
   */
  function toggleTask(state, id) {
    return {
      ...state,
      tasks: state.tasks.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task
      ),
    };
  }

  /**
   * Remove a task by id.
   */
  function removeTask(state, id) {
    return {
      ...state,
      tasks: state.tasks.filter((task) => task.id !== id),
    };
  }

  /**
   * Remove all completed tasks.
   */
  function clearCompleted(state) {
    return {
      ...state,
      tasks: state.tasks.filter((task) => !task.completed),
    };
  }

  /**
   * Load persisted state safely from storage.
   */
  function loadState(storage) {
    const fallback = createInitialState();
    if (!storage) {
      return fallback;
    }
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) {
        return fallback;
      }
      const parsed = JSON.parse(raw);
      return {
        count: typeof parsed.count === "number" ? parsed.count : 0,
        theme: parsed.theme === "dark" ? "dark" : "light",
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      };
    } catch {
      return fallback;
    }
  }

  /**
   * Initialize browser DOM bindings when running in a document context.
   */
  function initBrowserApp() {
    if (typeof document === "undefined") {
      return;
    }

    const storage = typeof window !== "undefined" ? window.localStorage : null;
    let state = loadState(storage);

    const counterValue = document.getElementById("counter-value");
    const decrementBtn = document.getElementById("decrement-btn");
    const incrementBtn = document.getElementById("increment-btn");
    const resetBtn = document.getElementById("reset-btn");
    const themeToggle = document.getElementById("theme-toggle");
    const taskForm = document.getElementById("task-form");
    const taskInput = document.getElementById("task-input");
    const taskList = document.getElementById("task-list");
    const taskSummary = document.getElementById("task-summary");
    const clearCompletedBtn = document.getElementById("clear-completed-btn");

    function persistAndRender() {
      if (storage) {
        storage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
      document.documentElement.setAttribute("data-theme", state.theme);
      themeToggle.textContent = state.theme === "dark" ? "Light mode" : "Dark mode";
      counterValue.textContent = String(state.count);

      const doneCount = state.tasks.filter((t) => t.completed).length;
      taskSummary.textContent = `${doneCount} / ${state.tasks.length} done`;
      clearCompletedBtn.disabled = doneCount === 0;

      taskList.innerHTML = "";
      if (state.tasks.length === 0) {
        const empty = document.createElement("li");
        empty.className = "empty-state";
        empty.textContent = "No tasks yet. Add one above.";
        taskList.appendChild(empty);
        return;
      }

      for (const task of state.tasks) {
        const item = document.createElement("li");
        item.className = `task-item${task.completed ? " completed" : ""}`;

        const label = document.createElement("label");
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = task.completed;
        checkbox.addEventListener("change", () => {
          state = toggleTask(state, task.id);
          persistAndRender();
        });

        const text = document.createElement("span");
        text.className = "task-text";
        text.textContent = task.title;

        label.appendChild(checkbox);
        label.appendChild(text);

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "delete-btn";
        deleteBtn.textContent = "Delete";
        deleteBtn.setAttribute("aria-label", `Delete ${task.title}`);
        deleteBtn.addEventListener("click", () => {
          state = removeTask(state, task.id);
          persistAndRender();
        });

        item.appendChild(label);
        item.appendChild(deleteBtn);
        taskList.appendChild(item);
      }
    }

    decrementBtn.addEventListener("click", () => {
      state = updateCount(state, -1);
      persistAndRender();
    });

    incrementBtn.addEventListener("click", () => {
      state = updateCount(state, 1);
      persistAndRender();
    });

    resetBtn.addEventListener("click", () => {
      state = updateCount(state, null);
      persistAndRender();
    });

    themeToggle.addEventListener("click", () => {
      state = toggleTheme(state);
      persistAndRender();
    });

    taskForm.addEventListener("submit", (event) => {
      event.preventDefault();
      state = addTask(state, taskInput.value);
      taskInput.value = "";
      persistAndRender();
    });

    clearCompletedBtn.addEventListener("click", () => {
      state = clearCompleted(state);
      persistAndRender();
    });

    persistAndRender();
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initBrowserApp);
    } else {
      initBrowserApp();
    }
  }

  return {
    STORAGE_KEY,
    createInitialState,
    updateCount,
    toggleTheme,
    addTask,
    toggleTask,
    removeTask,
    clearCompleted,
    loadState,
  };
});
