const API_BASE = window.TASKFLOW_API_BASE || "http://localhost:8000";

function getToken() {
  return localStorage.getItem("token");
}

function setToken(token) {
  localStorage.setItem("token", token);
}

function clearToken() {
  localStorage.removeItem("token");
}

function setUser(user) {
  localStorage.setItem("user", JSON.stringify(user));
}

function getUser() {
  const raw = localStorage.getItem("user");
  return raw ? JSON.parse(raw) : null;
}

/**
 * Thin fetch wrapper: attaches JWT, throws a normalized error object
 * `{ status, code, message }` on any 4xx/5xx, and force-redirects to
 * /login.html on 401 (TOKEN_EXPIRED) since there is no refresh token.
 */
async function api(path, { method = "GET", body, params } = {}) {
  let url = `${API_BASE}${path}`;
  if (params) {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null)
    ).toString();
    if (qs) url += `?${qs}`;
  }

  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null;

  let data = null;
  try {
    data = await res.json();
  } catch (e) {
    data = null;
  }

  if (!res.ok) {
    const err = data && data.error ? data.error : { code: "UNKNOWN", message: "알 수 없는 오류" };
    if (res.status === 401) {
      clearToken();
      localStorage.removeItem("user");
      if (!location.pathname.endsWith("/login.html")) {
        location.href = "/login.html";
      }
    }
    throw { status: res.status, ...err };
  }

  return data;
}

function requireAuth() {
  if (!getToken()) {
    location.href = "/login.html";
  }
}
