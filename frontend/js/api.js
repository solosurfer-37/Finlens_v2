// Single entry point for all backend calls.
import { API_BASE_URL, REQUEST_TIMEOUT_MS } from "./config.js";
import { getToken, clearToken } from "./state.js";

const SLOW_AFTER_MS = 4000;
// Resolved relative to this file, so it works on any host or sub-path.
const LOGIN_URL = new URL("../index.html", import.meta.url).href;

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

// FastAPI errors: { detail: "text" } or { detail: [{ msg: "..." }] } for 422.
function extractMessage(body, fallback) {
  if (!body || body.detail === undefined) return fallback;
  if (typeof body.detail === "string") return body.detail;
  if (Array.isArray(body.detail)) {
    return body.detail.map((d) => d.msg).join("; ");
  }
  return fallback;
}

async function request(path, { method = "GET", json, formData, onSlow } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let body;
  if (json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(json);
  } else if (formData) {
    body = formData; // browser sets multipart boundary itself
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const slowId = onSlow ? setTimeout(onSlow, SLOW_AFTER_MS) : null;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body,
      signal: controller.signal,
    });
  } catch (err) {
    if (err.name === "AbortError") {
      throw new ApiError("The server took too long to respond. Please try again.");
    }
    if (!navigator.onLine) {
      throw new ApiError("You appear to be offline. Check your internet connection.");
    }
    throw new ApiError(
      "Could not reach the server. It may be waking up (free tier), so wait a minute and try again."
    );
  } finally {
    clearTimeout(timeoutId);
    if (slowId) clearTimeout(slowId);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    // empty or non-JSON body
  }

  if (!response.ok) {
    // 401 with a token means the session expired. Without a token it is
    // just a failed login, so we let the page show the message.
    if (response.status === 401 && token) {
      clearToken();
      window.location.href = LOGIN_URL;
    }
    throw new ApiError(
      extractMessage(data, `Request failed (${response.status})`),
      response.status
    );
  }
  return data;
}

export const api = {
  get: (path, opts) => request(path, { ...opts, method: "GET" }),
  post: (path, json, opts) => request(path, { ...opts, method: "POST", json }),
  upload: (path, formData, opts) =>
    request(path, { ...opts, method: "POST", formData }),
};
