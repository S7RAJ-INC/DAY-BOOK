const STORAGE_KEY = "daybook-tasks-v1";
const legacySampleTaskIds = new Set(["starter-1", "starter-2", "starter-3", "starter-4"]);

const taskList = document.querySelector("#task-list");
const categoryList = document.querySelector("#category-list");
const taskFilter = document.querySelector("#task-filter");
const taskDialog = document.querySelector("#task-dialog");
const taskForm = document.querySelector("#task-form");
const taskTitleInput = document.querySelector("#task-title");
const toast = document.querySelector("#toast");

let tasks = loadTasks();
let toastTimeout;
let editingTaskId = null;

function isValidTask(task) {
  return (
    task &&
    typeof task.id === "string" &&
    !legacySampleTaskIds.has(task.id) &&
    typeof task.title === "string" &&
    typeof task.category === "string" &&
    typeof task.completed === "boolean"
  );
}

function loadTasks() {
  try {
    const savedTasks = localStorage.getItem(STORAGE_KEY);
    if (savedTasks === null) return [];
    const parsedTasks = JSON.parse(savedTasks);
    if (!Array.isArray(parsedTasks)) throw new Error("Saved tasks must be a list.");
    return parsedTasks.filter(isValidTask);
  } catch (error) {
    console.error("Could not load Daybook tasks from local storage.", error);
    return [];
  }
}

function saveTasks(nextTasks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextTasks));
    tasks = nextTasks;
    return true;
  } catch (error) {
    console.error("Could not save Daybook tasks to local storage.", error);
    showToast("Your change could not be saved. Check your browser storage.");
    return false;
  }
}

function getTodayLabel() {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date());
}

function renderTasks() {
  const filter = taskFilter.value;
  const visibleTasks = tasks.filter((task) => {
    if (filter === "active") return !task.completed;
    if (filter === "completed") return task.completed;
    return true;
  });

  taskList.replaceChildren();

  if (visibleTasks.length === 0) {
    const emptyState = document.createElement("div");
    emptyState.className = "empty-state";
    const illustration = document.createElement("span");
    illustration.className = "empty-illustration";
    illustration.setAttribute("aria-hidden", "true");
    illustration.textContent = filter === "completed" ? "✓" : "✦";
    const title = document.createElement("strong");
    title.textContent =
      filter === "completed"
        ? "No completed tasks"
        : filter === "active" && tasks.length > 0
          ? "All tasks are complete"
          : "No tasks yet";
    const message = document.createElement("p");
    message.textContent =
      filter === "completed"
        ? "Completed tasks will appear here."
        : filter === "active" && tasks.length > 0
          ? "There are no tasks in progress."
          : "Add a task to start your list.";
    emptyState.append(illustration, title, message);
    taskList.append(emptyState);
  } else {
    for (const task of visibleTasks) taskList.append(createTaskElement(task));
  }

  updateProgress();
}

function createTaskElement(task) {
  const row = document.createElement("div");
  row.className = `task-item${task.completed ? " is-complete" : ""}`;

  const checkbox = document.createElement("input");
  checkbox.className = "task-checkbox";
  checkbox.type = "checkbox";
  checkbox.checked = task.completed;
  checkbox.setAttribute("aria-label", `${task.completed ? "Mark incomplete" : "Complete"}: ${task.title}`);
  checkbox.addEventListener("change", () => {
    const completed = checkbox.checked;
    const updatedTasks = tasks.map((item) =>
      item.id === task.id ? { ...item, completed } : item,
    );
    if (saveTasks(updatedTasks)) {
      renderTasks();
      showToast(completed ? "Task marked complete." : "Task moved back to your list.");
    } else {
      checkbox.checked = task.completed;
    }
  });

  const copy = document.createElement("div");
  copy.className = "task-copy";
  const title = document.createElement("span");
  title.className = "task-title";
  title.textContent = task.title;
  const meta = document.createElement("div");
  meta.className = "task-meta";
  const category = document.createElement("span");
  category.className = "task-category";
  category.dataset.category = task.category;
  category.textContent = task.category;
  meta.append(category);
  copy.append(title, meta);

  const editButton = document.createElement("button");
  editButton.className = "edit-task";
  editButton.type = "button";
  editButton.textContent = "✎";
  editButton.setAttribute("aria-label", `Edit task: ${task.title}`);
  editButton.addEventListener("click", () => openTaskDialog(task));

  const deleteButton = document.createElement("button");
  deleteButton.className = "delete-task";
  deleteButton.type = "button";
  deleteButton.textContent = "×";
  deleteButton.setAttribute("aria-label", `Delete task: ${task.title}`);
  deleteButton.addEventListener("click", () => {
    const updatedTasks = tasks.filter((item) => item.id !== task.id);
    if (saveTasks(updatedTasks)) {
      renderTasks();
      showToast("Task removed from your day.");
    }
  });

  row.append(checkbox, copy, editButton, deleteButton);
  return row;
}

function updateProgress() {
  const completed = tasks.filter((task) => task.completed).length;
  const total = tasks.length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  document.querySelector("#total-count").textContent = total;
  document.querySelector("#completed-count").textContent = completed;
  document.querySelector("#heading-count").textContent = total;
  document.querySelector("#nav-task-count").textContent = total;
  document.querySelector("#progress-percent").textContent = `${percent}%`;
  document.querySelector("#progress-fill").style.width = `${percent}%`;
  document.querySelector("#progress-bar").setAttribute("aria-valuenow", percent);

  const message =
    total === 0
      ? "Add a task to see your progress."
      : completed === total
        ? "All tasks are complete."
        : "Progress updates as you complete tasks.";
  document.querySelector("#progress-message").textContent = message;
  renderCategories();
}

function renderCategories() {
  const counts = new Map();
  for (const task of tasks) {
    counts.set(task.category, (counts.get(task.category) ?? 0) + 1);
  }

  categoryList.replaceChildren();
  if (counts.size === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "category-empty";
    emptyMessage.textContent = "Categories will appear here when you add tasks.";
    categoryList.append(emptyMessage);
    return;
  }

  for (const [categoryName, count] of [...counts].sort(([first], [second]) => first.localeCompare(second))) {
    const row = document.createElement("div");
    row.className = "category-row";
    const details = document.createElement("div");
    details.className = "category-details";
    const name = document.createElement("span");
    name.textContent = categoryName;
    const countLabel = document.createElement("span");
    countLabel.textContent = count;
    details.append(name, countLabel);

    const track = document.createElement("div");
    track.className = "category-track";
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-label", `${categoryName} tasks`);
    track.setAttribute("aria-valuemin", 0);
    track.setAttribute("aria-valuemax", tasks.length);
    track.setAttribute("aria-valuenow", count);
    const fill = document.createElement("span");
    fill.style.width = `${(count / tasks.length) * 100}%`;
    track.append(fill);
    row.append(details, track);
    categoryList.append(row);
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove("is-visible"), 2400);
}

function openTaskDialog(task = null) {
  editingTaskId = task?.id ?? null;
  document.querySelector("#dialog-title").textContent = task ? "Edit task" : "Add a task";
  document.querySelector("#task-submit-label").textContent = task ? "Save changes" : "Add to my day";
  taskTitleInput.value = task?.title ?? "";
  document.querySelector("#task-category").value = task?.category ?? "Learning";
  taskDialog.showModal();
  taskTitleInput.focus();
}

document.querySelector("#today-label").textContent = getTodayLabel();
document.querySelector("#copyright-year").textContent = new Date().getFullYear();
document.querySelector("#add-task-button").addEventListener("click", () => openTaskDialog());
document.querySelector("#close-dialog").addEventListener("click", () => taskDialog.close());
document.querySelector("#cancel-dialog").addEventListener("click", () => taskDialog.close());
taskFilter.addEventListener("change", renderTasks);

document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", () => {
    document.querySelectorAll(".nav-link").forEach((navLink) => {
      navLink.classList.remove("is-active");
      navLink.removeAttribute("aria-current");
    });
    link.classList.add("is-active");
    link.setAttribute("aria-current", "page");
    if (link.dataset.filterLink) {
      taskFilter.value = link.dataset.filterLink;
      renderTasks();
      document.querySelector("#tasks-heading").scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      taskFilter.value = "all";
      renderTasks();
    }
  });
});

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(taskForm);
  const title = formData.get("title").trim();
  if (!title) {
    taskTitleInput.focus();
    return;
  }

  const isEditing = editingTaskId !== null;
  const updatedTasks = isEditing
    ? tasks.map((task) =>
        task.id === editingTaskId
          ? { ...task, title, category: formData.get("category") }
          : task,
      )
    : [
        {
          id: crypto.randomUUID(),
          title,
          category: formData.get("category"),
          completed: false,
        },
        ...tasks,
      ];
  if (!saveTasks(updatedTasks)) return;

  editingTaskId = null;
  taskForm.reset();
  taskDialog.close();
  taskFilter.value = "all";
  renderTasks();
  showToast(isEditing ? "Task updated." : "Task added.");
});

renderTasks();
