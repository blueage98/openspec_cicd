requireAuth();

const state = {
  user: getUser(),
  team: null,
  tasks: [],
  members: [],
};

async function init() {
  try {
    state.user = await api("/auth/me");
    setUser(state.user);

    if (!state.user.team_id) {
      location.href = "/team-select.html";
      return;
    }

    state.team = await api(`/teams/${state.user.team_id}`);
  } catch (err) {
    if (err.status === 403) {
      document.getElementById("main-content").classList.add("hidden");
      document.getElementById("forbidden-view").classList.remove("hidden");
      document.getElementById("forbidden-view").classList.add("flex");
      return;
    }
    throw err;
  }

  document.getElementById("team-name").textContent = state.team.name;
  document.getElementById("team-name-mobile").textContent = state.team.name;
  document.getElementById("user-email-desktop").textContent = state.user.email;
  document.getElementById("user-email-mobile").textContent = state.user.email;
  document.getElementById("team-role-mobile").textContent =
    state.team.owner_id === state.user.id ? `${state.team.name} · owner` : `${state.team.name} · member`;

  await loadMembers();
  await loadTasks();
  switchTab("kanban");
}

init();
