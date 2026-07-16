function switchTab(tab) {
  document.getElementById("kanban-view").classList.toggle("hidden", tab !== "kanban");
  document.getElementById("kanban-view").classList.toggle("flex", tab === "kanban");
  document.getElementById("chat-view").classList.toggle("hidden", tab !== "chat");
  document.getElementById("chat-view").classList.toggle("flex", tab === "chat");
  document.getElementById("members-view").classList.toggle("hidden", tab !== "members");
  document.getElementById("members-view").classList.toggle("flex", tab === "members");

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    const active = btn.dataset.tab === tab;
    btn.classList.toggle("text-indigo-600", active);
    btn.classList.toggle("font-medium", active);
    btn.classList.toggle("text-slate-500", !active);
  });

  document.getElementById("mobile-menu").classList.add("hidden");

  if (tab === "chat") startChatPolling();
  else stopChatPolling();
}

document.querySelectorAll(".tab-btn, .tab-btn-mobile").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

document.getElementById("hamburger-btn").addEventListener("click", () => {
  document.getElementById("mobile-menu").classList.toggle("hidden");
});

async function doLogout() {
  try {
    await api("/auth/logout", { method: "POST" });
  } finally {
    clearToken();
    localStorage.removeItem("user");
    location.href = "/login.html";
  }
}

document.getElementById("logout-btn-desktop").addEventListener("click", doLogout);
document.getElementById("logout-btn-mobile").addEventListener("click", doLogout);
