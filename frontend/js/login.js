const form = document.getElementById("login-form");
const submitBtn = document.getElementById("submit-btn");
const loginError = document.getElementById("login-error");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginError.classList.add("hidden");

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  submitBtn.disabled = true;
  submitBtn.textContent = "처리 중…";

  try {
    const data = await api("/auth/login", { method: "POST", body: { email, password } });
    setToken(data.token);
    setUser(data.user);
    submitBtn.textContent = "성공! 이동 중…";
    location.href = data.user.team_id ? "/app.html" : "/team-select.html";
  } catch (err) {
    submitBtn.disabled = false;
    submitBtn.textContent = "로그인";
    loginError.textContent =
      err.code === "INVALID_CREDENTIALS"
        ? "✕ 이메일 또는 비밀번호가 일치하지 않습니다"
        : `✕ ${err.message || "알 수 없는 오류"}`;
    loginError.classList.remove("hidden");
  }
});
