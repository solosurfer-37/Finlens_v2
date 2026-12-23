// Report tab: loads and renders the AI report. Called lazily by investigation.js.
import { getReport } from "../services/reportService.js";
import { ApiError } from "./api.js";
import { formatDate, formatScore, severityClass } from "./utils.js";

const loadingBox = document.getElementById("report-loading");
const loadingText = document.getElementById("report-loading-text");
const errorBox = document.getElementById("report-error");
const bodyBox = document.getElementById("report-body");
const textEl = document.getElementById("report-text");
const breakdownEl = document.getElementById("report-breakdown");
const evidenceCountEl = document.getElementById("report-evidence-count");
const scoreEl = document.getElementById("report-score");
const generatedEl = document.getElementById("report-generated");

let busy = false;

function render(report) {
  textEl.textContent = report.summary_text;

  const badges = Object.entries(report.severity_breakdown ?? {}).map(
    ([severity, count]) => {
      const span = document.createElement("span");
      span.className = `badge ${severityClass(severity)}`;
      span.textContent = `${severity}: ${count}`;
      return span;
    }
  );
  breakdownEl.replaceChildren(...badges);

  evidenceCountEl.textContent = `Evidence items: ${report.total_evidence_count}`;
  scoreEl.textContent = `Risk score at generation: ${formatScore(report.risk_score_snapshot)}`;
  generatedEl.textContent = `Generated: ${formatDate(report.generated_at)}`;
}

// Returns true on success so the caller can mark the tab as loaded.
export async function loadReportTab(investigationId) {
  if (busy) return false;
  busy = true;
  errorBox.classList.add("hidden");
  bodyBox.classList.add("hidden");
  loadingBox.classList.remove("hidden");
  loadingText.textContent = "Generating AI report...";

  try {
    const report = await getReport(investigationId, {
      onSlow: () => {
        loadingText.textContent =
          "Still working. The AI report can take a while...";
      },
    });
    render(report);
    bodyBox.classList.remove("hidden");
    return true;
  } catch (err) {
    errorBox.textContent =
      err instanceof ApiError ? err.message : "Could not load the report.";
    errorBox.classList.remove("hidden");
    return false;
  } finally {
    loadingBox.classList.add("hidden");
    busy = false;
  }
}
