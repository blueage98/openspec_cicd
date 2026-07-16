requireAuth();

const user = getUser();
if (user && user.team_id) {
  // Already has a team — redirect straight to the workspace.
  location.href = "/app.html";
}
document.getElementById("user-email").textContent = user ? user.email : "";

document.getElementById("logout-btn").addEventListener("click", async () => {
  try {
    await api("/auth/logout", { method: "POST" });
  } finally {
    clearToken();
    localStorage.removeItem("user");
    location.href = "/login.html";
  }
});

// --- Create team ---
const createForm = document.getElementById("create-team-form");
const createError = document.getElementById("create-error");

createForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  createError.classList.add("hidden");
  const name = document.getElementById("team-name").value.trim();

  try {
    const team = await api("/teams", { method: "POST", body: { name } });
    const updatedUser = { ...user, team_id: team.id };
    setUser(updatedUser);

    document.getElementById("invite-code-display").textContent = team.invite_code;
    document.getElementById("create-success").classList.remove("hidden");
    createForm.classList.add("hidden");

    document.getElementById("copy-code-btn").addEventListener("click", () => {
      navigator.clipboard.writeText(team.invite_code);
    });
    document.getElementById("goto-app-btn").addEventListener("click", () => {
      location.href = "/app.html";
    });
  } catch (err) {
    createError.textContent = err.message || "팀 생성에 실패했습니다";
    createError.classList.remove("hidden");
  }
});

// --- Join team ---
const joinForm = document.getElementById("join-team-form");
const joinError = document.getElementById("join-error");

joinForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  joinError.classList.add("hidden");
  const inviteCode = document.getElementById("invite-code").value.trim().toUpperCase();

  try {
    const result = await api("/teams/join", { method: "POST", body: { invite_code: inviteCode } });
    setUser({ ...user, team_id: result.team.id });
    location.href = "/app.html";
  } catch (err) {
    const messages = {
      VALIDATION_ERROR: "⚠ 형식이 올바르지 않습니다 (예: FRNT-2026)",
      NOT_FOUND: "⚠ 해당 초대코드를 찾을 수 없습니다",
    };
    joinError.textContent = messages[err.code] || `⚠ ${err.message || "합류에 실패했습니다"}`;
    joinError.classList.remove("hidden");
  }
});
