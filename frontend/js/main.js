// Login / register page logic.
import { login, register, isLoggedIn } from "../services/authService.js";
import { ApiError } from "./api.js";

// Post-login landing page (list of investigations).
const HOME_URL = new URL("../pages/history.html", import.meta.url).href;
const MIN_PASSWORD_LENGTH = 8; // UX only, backend does not enforce a rule
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const form = document.getElementById("auth-form");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const emailError = document.getElementById("email-error");
const passwordError = document.getElementById("password-error");
const statusBox = document.getElementById("status");
const submitBtn = document.getElementById("submit-btn");
const tabs = document.querySelectorAll(".tab");

let mode = "login"; // "login" | "register"

function setMode(next) {
  mode = next;
  tabs.forEach((tab) => {
    tab.setAttribute("aria-selected", String(tab.dataset.mode === mode));
  });
  const label = mode === "login" ? "Login" : "Create account";
  submitBtn.textContent = label;
  passwordInput.autocomplete =
    mode === "login" ? "current-password" : "new-password";
  clearMessages();
}

function clearMessages() {
  emailError.textContent = "";
  passwordError.textContent = "";
  emailInput.classList.remove("input--invalid");
  passwordInput.classList.remove("input--invalid");
  hideStatus();
}

function showStatus(message, type) {
  statusBox.textContent = message;
  statusBox.className = `alert alert--${type}`;
}

function hideStatus() {
  statusBox.textContent = "";
  statusBox.className = "hidden";
}

function validate(email, password) {
  let valid = true;
  if (!EMAIL_PATTERN.test(email)) {
    emailError.textContent = "Enter a valid email address.";
    emailInput.classList.add("input--invalid");
    valid = false;
  }
  if (!password) {
    passwordError.textContent = "Password is required.";
    passwordInput.classList.add("input--invalid");
    valid = false;
  } else if (mode === "register" && password.length < MIN_PASSWORD_LENGTH) {
    passwordError.textContent = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
    passwordInput.classList.add("input--invalid");
    valid = false;
  }
  return valid;
}

function setBusy(busy) {
  submitBtn.disabled = busy;
  tabs.forEach((tab) => { tab.disabled = busy; });
  if (busy) {
    submitBtn.textContent = "Please wait...";
  } else {
    submitBtn.textContent = mode === "login" ? "Login" : "Create account";
  }
}

async function handleSubmit(event) {
  event.preventDefault();
  clearMessages();

  const email = emailInput.value.trim();
  const password = passwordInput.value;
  if (!validate(email, password)) return;

  setBusy(true);
  const opts = {
    onSlow: () =>
      showStatus(
        "Waking up the server (free tier). This can take up to a minute...",
        "info"
      ),
  };

  try {
    if (mode === "login") {
      await login(email, password, opts);
    } else {
      await register(email, password, opts);
    }
    window.location.href = HOME_URL;
  } catch (err) {
    const message =
      err instanceof ApiError ? err.message : "Something went wrong. Please try again.";
    showStatus(message, "error");
    setBusy(false);
  }
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => setMode(tab.dataset.mode));
});
form.addEventListener("submit", handleSubmit);

// Already signed in: skip the form. An expired token is cleared by api.js on
// the first 401 and the user lands back here without a token, so no loop.
if (isLoggedIn()) window.location.replace(HOME_URL);
