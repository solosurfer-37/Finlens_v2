// Auth use-cases. Pages call these, never api.js or state.js directly.
import { api } from "../js/api.js";
import { setToken, clearToken, isLoggedIn } from "../js/state.js";

export async function login(email, password, opts) {
  const data = await api.post("/auth/login", { email, password }, opts);
  setToken(data.access_token);
}

// Register does not return a token, so log in right after.
export async function register(email, password, opts) {
  await api.post("/auth/register", { email, password }, opts);
  await login(email, password, opts);
}

export function logout() {
  clearToken();
}

export { isLoggedIn };
