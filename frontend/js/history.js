// Investigations list page.
import { requireAuth, goToLogin } from "./router.js";
import { logout } from "../services/authService.js";
import { getInvestigations } from "../services/historyService.js";
import { ApiError } from "./api.js";
import { formatDate, formatScore, riskLevel, severityClass } from "./utils.js";

const loadingBox = document.getElementById("loading");
const loadingText = document.getElementById("loading-text");
const errorBox = document.getElementById("error");
const emptyBox = document.getElementById("empty");
const tableWrap = document.getElementById("table-wrap");
const rowsBody = document.getElementById("rows");
const logoutBtn = document.getElementById("logout-btn");

function show(box) {
  [loadingBox, errorBox, emptyBox, tableWrap].forEach((el) =>
    el.classList.toggle("hidden", el !== box)
  );
}

function cell(text) {
  const td = document.createElement("td");
  td.textContent = text;
  return td;
}

function buildRow(item) {
  const tr = document.createElement("tr");
  tr.appendChild(cell(item.filename));
  tr.appendChild(cell(item.status));
  tr.appendChild(cell(String(item.total_transactions)));
  const riskTd = document.createElement("td");
  const level = riskLevel(item.risk_score);
  riskTd.textContent = `${formatScore(item.risk_score)} `;
  if (level) {
    const riskBadge = document.createElement("span");
    riskBadge.className = `badge ${severityClass(level)}`;
    riskBadge.textContent = level;
    riskTd.appendChild(riskBadge);
  }
  tr.appendChild(riskTd);
  tr.appendChild(cell(formatDate(item.created_at)));

  const actionTd = document.createElement("td");
  const link = document.createElement("a");
  link.href = `investigation.html?id=${encodeURIComponent(item.id)}`;
  link.textContent = "View";
  actionTd.appendChild(link);
  tr.appendChild(actionTd);
  return tr;
}

async function load() {
  show(loadingBox);
  loadingText.textContent = "Loading investigations...";
  try {
    const items = await getInvestigations({
      onSlow: () => {
        loadingText.textContent =
          "Waking up the server (free tier). This can take up to a minute...";
      },
    });
    if (items.length === 0) {
      show(emptyBox);
      return;
    }
    rowsBody.replaceChildren(...items.map(buildRow));
    show(tableWrap);
  } catch (err) {
    errorBox.textContent =
      err instanceof ApiError ? err.message : "Could not load investigations.";
    show(errorBox);
  }
}

logoutBtn.addEventListener("click", () => {
  logout();
  goToLogin();
});

if (requireAuth()) load();
