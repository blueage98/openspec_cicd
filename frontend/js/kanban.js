const STATUSES = ["TODO", "DOING", "DONE"];
const STATUS_LABELS = { TODO: "TODO", DOING: "DOING", DONE: "DONE" };

let currentFilter = "";
let mobileColumnIndex = 0;
let pendingDeleteTaskId = null;
let longPressTimer = null;

function assigneeLabel(task) {
  if (!task.assignee_id) return "⚠ 미할당";
  const m = state.members.find((mm) => mm.id === task.assignee_id);
  const isMe = task.assignee_id === state.user.id;
  return isMe ? "@me" : m ? `@${m.email.split("@")[0]}` : "@?";
}

async function loadTasks() {
  state.tasks = await api(`/teams/${state.team.id}/tasks`, {
    params: currentFilter ? { filter: currentFilter } : undefined,
  });
  renderBoard();
}

function taskCardHTML(task) {
  return `
    <div class="task-card bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-3 mb-2 shadow-sm dark:shadow-none dark:ring-1 dark:ring-white/5 cursor-pointer transition-colors hover:border-indigo-300 dark:hover:border-indigo-500"
         draggable="true" data-task-id="${task.id}">
      <p class="text-sm text-slate-800 dark:text-slate-100">${escapeHtml(task.title)}</p>
      <p class="text-xs text-slate-400 dark:text-slate-500 mt-1">#${task.id} · ${assigneeLabel(task)}</p>
    </div>`;
}

function escapeHtml(s) {
  const div = document.createElement("div");
  div.textContent = s;
  return div.innerHTML;
}

function renderBoard() {
  renderDesktopBoard();
  renderMobileBoard();
}

function renderDesktopBoard() {
  const container = document.getElementById("board-desktop");
  container.innerHTML = "";
  STATUSES.forEach((status) => {
    const tasksInCol = state.tasks.filter((t) => t.status === status);
    const col = document.createElement("div");
    col.className = "flex-1 min-w-[240px] bg-slate-100 dark:bg-slate-800/60 rounded-lg p-3 flex flex-col transition-colors";
    col.dataset.status = status;
    col.innerHTML = `
      <div class="flex justify-between items-center mb-2">
        <span class="font-medium text-sm text-slate-700 dark:text-slate-300">${STATUS_LABELS[status]} · ${tasksInCol.length}</span>
        ${status === "TODO" ? '<button id="inline-add-btn" class="text-indigo-600 dark:text-indigo-400 text-lg leading-none">+</button>' : ""}
      </div>
      <div class="task-column flex-1 overflow-y-auto rounded-md transition-colors" data-status="${status}">
        ${
          tasksInCol.length === 0
            ? `<div class="text-center text-slate-400 dark:text-slate-500 text-sm py-8">📋<br/>카드 없음${status !== "TODO" ? "<br/>드래그로 이동" : ""}</div>`
            : tasksInCol.map(taskCardHTML).join("")
        }
      </div>`;
    container.appendChild(col);

    col.querySelectorAll(".task-card").forEach((el) => {
      el.addEventListener("click", () => openTaskModal(Number(el.dataset.taskId)));
      el.addEventListener("dragstart", (e) => {
        e.dataTransfer.setData("text/plain", el.dataset.taskId);
      });
    });

    const taskColumn = col.querySelector(".task-column");
    col.addEventListener("dragover", (e) => {
      e.preventDefault();
      taskColumn.classList.add("ring-2", "ring-indigo-400", "dark:ring-indigo-500");
    });
    col.addEventListener("dragleave", () => {
      taskColumn.classList.remove("ring-2", "ring-indigo-400", "dark:ring-indigo-500");
    });
    col.addEventListener("drop", async (e) => {
      e.preventDefault();
      taskColumn.classList.remove("ring-2", "ring-indigo-400", "dark:ring-indigo-500");
      const taskId = Number(e.dataTransfer.getData("text/plain"));
      await api(`/tasks/${taskId}/status`, { method: "PATCH", body: { status } });
      await loadTasks();
    });
  });

  const addBtn = document.getElementById("inline-add-btn");
  if (addBtn) addBtn.addEventListener("click", showInlineCreateForm);
}

function showInlineCreateForm() {
  const todoCol = document.querySelector('.task-column[data-status="TODO"]');
  const form = document.createElement("div");
  form.className = "bg-white dark:bg-slate-800 border border-indigo-300 dark:border-indigo-500 rounded-lg p-2 mb-2 transition-colors";
  form.innerHTML = `
    <input class="inline-title w-full text-sm bg-transparent text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-600 mb-1 focus:outline-none" placeholder="제목" />
    <div class="flex justify-between items-center">
      <select class="inline-assignee text-xs bg-transparent text-slate-700 dark:text-slate-300 border-none">
        <option value="">담당자: 없음</option>
        ${state.members.map((m) => `<option value="${m.id}">${m.id === state.user.id ? "@me" : escapeHtml(m.email)}</option>`).join("")}
      </select>
      <span class="text-xs text-slate-400 dark:text-slate-500">Enter: 저장 · Esc: 취소</span>
    </div>`;
  todoCol.prepend(form);
  const input = form.querySelector(".inline-title");
  input.focus();

  input.addEventListener("keydown", async (e) => {
    if (e.key === "Enter" && input.value.trim()) {
      const assigneeId = form.querySelector(".inline-assignee").value;
      await api(`/teams/${state.team.id}/tasks`, {
        method: "POST",
        body: { title: input.value.trim(), assignee_id: assigneeId ? Number(assigneeId) : null },
      });
      await loadTasks();
    } else if (e.key === "Escape") {
      form.remove();
    }
  });
}

// --- Mobile board ---
function renderMobileBoard() {
  const status = STATUSES[mobileColumnIndex];
  const indicator = document.getElementById("mobile-column-indicator");
  indicator.innerHTML = STATUSES.map(
    (s, i) => `<span class="${i === mobileColumnIndex ? "text-indigo-600 dark:text-indigo-400 font-medium" : ""}">${s}</span>`
  ).join(" · ");

  const tasksInCol = state.tasks.filter((t) => t.status === status);
  const content = document.getElementById("mobile-column-content");
  content.innerHTML =
    tasksInCol.length === 0
      ? '<div class="text-center text-slate-400 dark:text-slate-500 text-sm py-8">📋<br/>카드 없음</div>'
      : tasksInCol.map(taskCardHTML).join("");

  content.querySelectorAll(".task-card").forEach((el) => {
    const taskId = Number(el.dataset.taskId);
    el.addEventListener("click", () => openTaskModal(taskId));

    // Long-press -> status-change menu (mobile substitutes for drag-and-drop)
    el.addEventListener("touchstart", () => {
      longPressTimer = setTimeout(() => openMobileStatusMenu(taskId), 500);
    });
    el.addEventListener("touchend", () => clearTimeout(longPressTimer));
    el.addEventListener("touchmove", () => clearTimeout(longPressTimer));
  });
}

let touchStartX = null;
document.getElementById("board-mobile").addEventListener("touchstart", (e) => {
  touchStartX = e.touches[0].clientX;
});
document.getElementById("board-mobile").addEventListener("touchend", (e) => {
  if (touchStartX === null) return;
  const dx = e.changedTouches[0].clientX - touchStartX;
  if (Math.abs(dx) > 60) {
    mobileColumnIndex = Math.min(STATUSES.length - 1, Math.max(0, mobileColumnIndex + (dx < 0 ? 1 : -1)));
    renderMobileBoard();
  }
  touchStartX = null;
});

function openMobileStatusMenu(taskId) {
  const task = state.tasks.find((t) => t.id === taskId);
  const menu = document.getElementById("mobile-status-menu");
  document.getElementById("mobile-status-menu-title").textContent = `#${task.id} ${task.title}`;
  menu.classList.remove("hidden");
  menu.classList.add("flex");

  menu.querySelectorAll(".mobile-status-option").forEach((btn) => {
    btn.onclick = async () => {
      await api(`/tasks/${taskId}/status`, { method: "PATCH", body: { status: btn.dataset.status } });
      menu.classList.add("hidden");
      menu.classList.remove("flex");
      await loadTasks();
    };
  });
}

document.getElementById("mobile-status-menu-cancel").addEventListener("click", () => {
  const menu = document.getElementById("mobile-status-menu");
  menu.classList.add("hidden");
  menu.classList.remove("flex");
});

document.getElementById("fab-add-task").addEventListener("click", () => {
  mobileColumnIndex = 0;
  renderMobileBoard();
  const title = prompt("새 태스크 제목");
  if (title && title.trim()) {
    api(`/teams/${state.team.id}/tasks`, { method: "POST", body: { title: title.trim() } }).then(loadTasks);
  }
});

// --- Filters ---
document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    currentFilter = btn.dataset.filter;
    document.querySelectorAll(".filter-btn").forEach((b) => {
      b.classList.toggle("bg-indigo-100", b === btn);
      b.classList.toggle("dark:bg-indigo-500/20", b === btn);
      b.classList.toggle("text-indigo-700", b === btn);
      b.classList.toggle("dark:text-indigo-300", b === btn);
      b.classList.toggle("text-slate-600", b !== btn);
      b.classList.toggle("dark:text-slate-400", b !== btn);
    });
    loadTasks();
  });
});

// --- Task detail modal ---
let activeTaskId = null;

function openTaskModal(taskId) {
  const task = state.tasks.find((t) => t.id === taskId);
  activeTaskId = taskId;

  document.getElementById("modal-task-title").textContent = `#${task.id} ${task.title}`;
  document.getElementById("modal-title-input").value = task.title;

  const statusButtons = document.getElementById("modal-status-buttons");
  statusButtons.innerHTML = STATUSES.map(
    (s) => `<button data-status="${s}" class="modal-status-btn px-3 py-1 rounded-lg text-sm transition-colors ${
      s === task.status
        ? "bg-indigo-600 dark:bg-indigo-500 text-white"
        : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
    }">${s}</button>`
  ).join("");
  statusButtons.querySelectorAll(".modal-status-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await api(`/tasks/${taskId}/status`, { method: "PATCH", body: { status: btn.dataset.status } });
      await loadTasks();
      openTaskModal(taskId);
    });
  });

  const assigneeSelect = document.getElementById("modal-assignee-select");
  assigneeSelect.innerHTML =
    '<option value="">미할당</option>' +
    state.members
      .map((m) => `<option value="${m.id}" ${m.id === task.assignee_id ? "selected" : ""}>${m.id === state.user.id ? "@me" : escapeHtml(m.email)}</option>`)
      .join("");

  const isOwner = state.team.owner_id === state.user.id;
  const isCreator = task.creator_id === state.user.id;
  const deleteBtn = document.getElementById("modal-delete-btn");
  deleteBtn.classList.toggle("hidden", !(isOwner || isCreator));

  document.getElementById("task-modal").classList.remove("hidden");
  document.getElementById("task-modal").classList.add("flex");
}

document.getElementById("modal-close-btn").addEventListener("click", () => {
  document.getElementById("task-modal").classList.add("hidden");
  document.getElementById("task-modal").classList.remove("flex");
});

document.getElementById("modal-save-btn").addEventListener("click", async () => {
  const title = document.getElementById("modal-title-input").value.trim();
  const assigneeVal = document.getElementById("modal-assignee-select").value;
  await api(`/tasks/${activeTaskId}`, {
    method: "PUT",
    body: { title, assignee_id: assigneeVal ? Number(assigneeVal) : null },
  });
  document.getElementById("task-modal").classList.add("hidden");
  document.getElementById("task-modal").classList.remove("flex");
  await loadTasks();
});

document.getElementById("modal-delete-btn").addEventListener("click", () => {
  const task = state.tasks.find((t) => t.id === activeTaskId);
  pendingDeleteTaskId = activeTaskId;
  document.getElementById("delete-confirm-text").textContent = `'#${task.id} ${task.title}' — 되돌릴 수 없습니다`;
  document.getElementById("delete-confirm-modal").classList.remove("hidden");
  document.getElementById("delete-confirm-modal").classList.add("flex");
});

document.getElementById("delete-cancel-btn").addEventListener("click", () => {
  document.getElementById("delete-confirm-modal").classList.add("hidden");
  document.getElementById("delete-confirm-modal").classList.remove("flex");
});

document.getElementById("delete-confirm-btn").addEventListener("click", async () => {
  await api(`/tasks/${pendingDeleteTaskId}`, { method: "DELETE" });
  document.getElementById("delete-confirm-modal").classList.add("hidden");
  document.getElementById("delete-confirm-modal").classList.remove("flex");
  document.getElementById("task-modal").classList.add("hidden");
  document.getElementById("task-modal").classList.remove("flex");
  await loadTasks();
});
