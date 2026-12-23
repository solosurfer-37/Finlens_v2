// Upload page: pick a CSV, send it, then open the investigation.
import { requireAuth, goToLogin } from "./router.js";
import { logout } from "../services/authService.js";
import { uploadCsv } from "../services/uploadService.js";
import { ApiError } from "./api.js";

const DETAIL_URL = new URL("../pages/investigation.html", import.meta.url).href;

const form = document.getElementById("upload-form");
const dropZone = document.getElementById("drop-zone");
const fileInput = document.getElementById("file-input");
const fileNameEl = document.getElementById("file-name");
const errorBox = document.getElementById("error");
const uploadBtn = document.getElementById("upload-btn");
const processingBox = document.getElementById("processing");
const processingText = document.getElementById("processing-text");
const logoutBtn = document.getElementById("logout-btn");

let selectedFile = null;

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

function clearError() {
  errorBox.textContent = "";
  errorBox.classList.add("hidden");
}

function selectFile(file) {
  clearError();
  if (!file) return;
  if (!file.name.toLowerCase().endsWith(".csv")) {
    selectedFile = null;
    fileNameEl.textContent = "";
    uploadBtn.disabled = true;
    showError("Only .csv files are supported.");
    return;
  }
  selectedFile = file;
  fileNameEl.textContent = file.name;
  uploadBtn.disabled = false;
}

function setProcessing(active) {
  form.classList.toggle("hidden", active);
  processingBox.classList.toggle("hidden", !active);
}

async function handleSubmit(event) {
  event.preventDefault();
  if (!selectedFile) return;
  clearError();

  processingText.textContent = "Uploading and analysing transactions...";
  setProcessing(true);

  try {
    const result = await uploadCsv(selectedFile, {
      onSlow: () => {
        processingText.textContent =
          "Still working. The free-tier server may be waking up, this can take up to a minute...";
      },
    });
    window.location.href = `${DETAIL_URL}?id=${encodeURIComponent(result.investigation_id)}`;
  } catch (err) {
    setProcessing(false);
    showError(
      err instanceof ApiError ? err.message : "Upload failed. Please try again."
    );
  }
}

// Drag and drop. preventDefault stops the browser from opening the file.
["dragenter", "dragover"].forEach((name) =>
  dropZone.addEventListener(name, (event) => {
    event.preventDefault();
    dropZone.classList.add("file-drop--active");
  })
);
["dragleave", "drop"].forEach((name) =>
  dropZone.addEventListener(name, () =>
    dropZone.classList.remove("file-drop--active")
  )
);
dropZone.addEventListener("drop", (event) => {
  event.preventDefault();
  const file = event.dataTransfer.files[0];
  if (file) {
    fileInput.files = event.dataTransfer.files;
    selectFile(file);
  }
});

fileInput.addEventListener("change", () => selectFile(fileInput.files[0]));
form.addEventListener("submit", handleSubmit);
logoutBtn.addEventListener("click", () => {
  logout();
  goToLogin();
});

requireAuth();
