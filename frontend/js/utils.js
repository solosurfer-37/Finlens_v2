// Small shared helpers.
export function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const KNOWN_SEVERITIES = ["low", "medium", "high", "critical"];

// Whitelist, so a backend string can never inject an arbitrary CSS class.
export function severityClass(severity) {
  const key = String(severity).toLowerCase();
  return KNOWN_SEVERITIES.includes(key) ? `badge--${key}` : "";
}

// Scores may arrive as numbers or Decimal strings.
export function formatScore(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(1) : "-";
}
