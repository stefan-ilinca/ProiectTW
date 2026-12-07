// All HTTP requests live here; components never call fetch directly.
// The address comes from the environment, with the local Express API as fallback.
export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

const TOKEN_KEY = "flowforge_token";

// The token is kept in localStorage for simplicity. Any script that runs in the page
// can read it, which is why real applications prefer httpOnly cookies.
export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

// AuthProvider registers a logout function here, used on 401
let onUnauthorized = () => {};

export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

// Shared helper: sends JSON, adds the token, and throws if the response is not 2xx
async function request(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  // fetch only rejects when the server cannot be reached, so 404 / 500 are checked here
  if (!res.ok) {
    // The API answers with { error: "..." }; a body that is not JSON falls back to the status
    const body = await res.json().catch(() => ({}));
    // Expired or invalid token on a protected route: log out
    if (res.status === 401 && token && !path.startsWith("/auth/")) {
      onUnauthorized();
    }
    throw new Error(body.error || `Server error: ${res.status}`);
  }
  // 204 No Content has no body
  return res.status === 204 ? null : res.json();
}

// Authentication. The field names nume and parola are fixed by the course guide.
export function login(email, password) {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, parola: password }),
  });
}

export function register(name, email, password) {
  return request("/auth/register", {
    method: "POST",
    body: JSON.stringify({ nume: name, email, parola: password }),
  });
}

export function fetchMe() {
  return request("/auth/me");
}

// Workflows and categories
export function fetchWorkflows() {
  return request("/workflows");
}

export function fetchWorkflow(id) {
  return request(`/workflows/${id}`);
}

export function createWorkflow(workflow) {
  return request("/workflows", {
    method: "POST",
    body: JSON.stringify(workflow),
  });
}

export function updateWorkflow(id, changes) {
  return request(`/workflows/${id}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
}

export function deleteWorkflow(id) {
  return request(`/workflows/${id}`, { method: "DELETE" });
}

export function fetchCategories() {
  return request("/categories");
}
