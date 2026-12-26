// Investigation detail page: summary, evidence table and tab switching.
import { requireAuth, goToLogin } from "./router.js";
import { logout } from "../services/authService.js";
import { getInvestigation, getEvidence } from "../services/investigationService.js";
import { loadReportTab } from "./report.js";
import { loadGraphTab } from "./graph.js";
import { ApiError } from "./api.js";
import { formatDate, formatScore, riskLevel, severityClass } from "./utils.js";

const SEVERITY_ORDER = { critical: 4, high: 3, medium: 2, low: 1 };

const loadingBox = document.getElementById("loading");
const loadingText = document.getElementById("loading-text");
const errorBox = document.getElementById("error");
const contentBox = document.getElementById("content");
const evidenceEmpty = document.getElementById("evidence-empty");
const evidenceWrap = document.getElementById("evidence-table-wrap");
const evidenceRows = document.getElementById("evidence-rows");
const tabButtons = document.querySelectorAll(".tab");
const logoutBtn = document.getElementById("logout-btn");
const panels = {
  evidence: document.getElementById("panel-evidence"),
  report: document.getElementById("panel-report"),
  graph: document.getElementById("panel-graph"),
};

const investigationId = Number(
  new URLSearchParams(window.location.search).get("id")
);
const loadedTabs = new Set();

function setHidden(el, hidden) {
  el.classList.toggle("hidden", hidden);
}

function showFatal(message) {
  errorBox.textContent = message;
  setHidden(errorBox, false);
  setHidden(loadingBox, true);
  setHidden(contentBox, true);
}

function renderSummary(inv) {
  document.title = `FinLens - ${inv.filename}`;
  document.getElementById("title").textContent = inv.filename;
  document.getElementById("stat-status").textContent = inv.status;
  document.getElementById("stat-transactions").textContent = String(inv.total_transactions);
  const riskEl = document.getElementById("stat-risk");
  const level = riskLevel(inv.risk_score);
  riskEl.textContent = `${formatScore(inv.risk_score)} / 100 `;
  if (level) {
    const riskBadge = document.createElement("span");
    riskBadge.className = `badge ${severityClass(level)}`;
    riskBadge.textContent = level;
    riskEl.appendChild(riskBadge);
  }
  document.getElementById("stat-created").textContent = formatDate(inv.created_at);
}

function cell(text, className) {
  const td = document.createElement("td");
  td.textContent = text;
  if (className) td.className = className;
  return td;
}

function buildEvidenceRow(item) {
  const tr = document.createElement("tr");
  tr.appendChild(cell(item.detector_name.replaceAll("_", " ")));

  const severityTd = document.createElement("td");
  const badge = document.createElement("span");
  badge.className = `badge ${severityClass(item.severity)}`;
  badge.textContent = item.severity;
  severityTd.appendChild(badge);
  tr.appendChild(severityTd);

  tr.appendChild(cell(item.description, "cell-wrap"));
  tr.appendChild(cell(formatScore(item.risk_score_contribution)));
  tr.appendChild(cell(String(item.related_account_ids.length)));
  tr.appendChild(cell(String(item.related_transaction_ids.length)));
  return tr;
}

function rank(severity) {
  return SEVERITY_ORDER[String(severity).toLowerCase()] ?? 0;
}

function renderEvidence(items) {
  if (items.length === 0) {
    setHidden(evidenceEmpty, false);
    setHidden(evidenceWrap, true);
    return;
  }
  // Highest severity first, then biggest score contribution.
  const sorted = [...items].sort(
    (a, b) =>
      rank(b.severity) - rank(a.severity) ||
      Number(b.risk_score_contribution) - Number(a.risk_score_contribution)
  );
  evidenceRows.replaceChildren(...sorted.map(buildEvidenceRow));
  setHidden(evidenceEmpty, true);
  setHidden(evidenceWrap, false);
}

async function loadMain() {
  loadingText.textContent = "Loading investigation...";
  setHidden(loadingBox, false);
  const opts = {
    onSlow: () => {
      loadingText.textContent =
        "Waking up the server (free tier). This can take up to a minute...";
    },
  };
  try {
    // Parallel: neither request depends on the other.
    const [investigation, evidence] = await Promise.all([
      getInvestigation(investigationId, opts),
      getEvidence(investigationId),
    ]);
    renderSummary(investigation);
    renderEvidence(evidence);
    setHidden(loadingBox, true);
    setHidden(contentBox, false);
  } catch (err) {
    showFatal(
      err instanceof ApiError ? err.message : "Could not load this investigation."
    );
  }
}

async function selectTab(name) {
  tabButtons.forEach((btn) =>
    btn.setAttribute("aria-selected", String(btn.dataset.tab === name))
  );
  Object.entries(panels).forEach(([key, panel]) => setHidden(panel, key !== name));

  if (name === "graph" && !loadedTabs.has("graph")) {
    const ok = await loadGraphTab(investigationId);
    if (ok) loadedTabs.add("graph");
  }
  // Lazy: the report is only fetched the first time its tab opens.
  if (name === "report" && !loadedTabs.has("report")) {
    const ok = await loadReportTab(investigationId);
    if (ok) loadedTabs.add("report");
  }
}

tabButtons.forEach((btn) =>
  btn.addEventListener("click", () => selectTab(btn.dataset.tab))
);
logoutBtn.addEventListener("click", () => {
  logout();
  goToLogin();
});

if (!Number.isInteger(investigationId) || investigationId <= 0) {
  showFatal("Invalid investigation id.");
} else if (requireAuth()) {
  loadMain();
}
