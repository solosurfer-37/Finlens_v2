// Auth guard and navigation helpers for protected pages.
import { isLoggedIn } from "./state.js";

const LOGIN_URL = new URL("../index.html", import.meta.url).href;

export function goToLogin() {
  window.location.replace(LOGIN_URL);
}

// Returns true if the user may stay. Otherwise redirects to login.
export function requireAuth() {
  if (isLoggedIn()) return true;
  goToLogin();
  return false;
}
