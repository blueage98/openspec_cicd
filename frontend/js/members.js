async function loadMembers() {
  state.members = await api(`/teams/${state.team.id}/members`);
  renderMembers();
}

function renderMembers() {
  const list = document.getElementById("members-list");
  list.innerHTML = "";
  state.members.forEach((m) => {
    const li = document.createElement("li");
    li.className =
      "flex items-center justify-between bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2 transition-colors";

    const left = document.createElement("span");
    left.className = "text-slate-800 dark:text-slate-100";
    left.textContent = `${m.email.split("@")[0][0].toUpperCase()}  ${m.email}${m.id === state.user.id ? " (나)" : ""}`;

    const right = document.createElement("span");
    right.className = "text-xs " + (m.role === "owner" ? "text-amber-600 dark:text-amber-400" : "text-slate-400 dark:text-slate-500");
    right.textContent = m.role === "owner" ? "★ owner" : "member";

    li.appendChild(left);
    li.appendChild(right);
    list.appendChild(li);
  });
}
