const form = document.getElementById("signup-form");
const submitBtn = document.getElementById("submit-btn");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const emailError = document.getElementById("email-error");
const passwordError = document.getElementById("password-error");

function showError(el, message) {
  el.textContent = message;
  el.classList.remove("hidden");
}

function clearErrors() {
  emailError.classList.add("hidden");
  passwordError.classList.add("hidden");
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearErrors();

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showError(emailError, "올바른 이메일 형식이 아닙니다");
    return;
  }
  if (password.length < 8) {
    showError(passwordError, "8자 이상 입력해주세요");
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "처리 중…";

  try {
    const data = await api("/auth/signup", { method: "POST", body: { email, password } });
    setToken(data.token);
    setUser(data.user);
    submitBtn.textContent = "성공! 이동 중…";
    location.href = data.user.team_id ? "/app.html" : "/team-select.html";
  } catch (err) {
    submitBtn.disabled = false;
    submitBtn.textContent = "가입하기";
    if (err.code === "EMAIL_TAKEN") {
      showError(emailError, "이미 가입된 이메일입니다");
    } else if (err.code === "VALIDATION_ERROR") {
      showError(emailError, err.message);
    } else {
      showError(emailError, err.message || "알 수 없는 오류가 발생했습니다");
    }
  }
});
