// Graph tab: loads the transaction graph and renders it with vis-network.
// vis-network is loaded as a global (`vis`) by a CDN script tag.
import { getGraph } from "../services/graphService.js";
import { ApiError } from "./api.js";

const BIG_GRAPH_EDGES = 200; // above this, default to suspicious-only view

const loadingBox = document.getElementById("graph-loading");
const loadingText = document.getElementById("graph-loading-text");
const errorBox = document.getElementById("graph-error");
const bodyBox = document.getElementById("graph-body");
const canvas = document.getElementById("graph-canvas");
const emptyBox = document.getElementById("graph-empty");
const toggle = document.getElementById("graph-only-flagged");
const statsEl = document.getElementById("graph-stats");

let graphData = null;
let network = null;
let busy = false;

function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

// vis-network cannot read CSS variables, so resolve them to real colors here.
function buildPalette() {
  return {
    low: cssVar("--sev-low"),
    medium: cssVar("--sev-medium"),
    high: cssVar("--sev-high"),
    critical: cssVar("--sev-critical"),
    nodeFill: cssVar("--surface-alt"),
    nodeBorder: cssVar("--text-muted"),
    edge: cssVar("--border"),
    text: cssVar("--text"),
  };
}

function severityColor(palette, severity) {
  return palette[String(severity).toLowerCase()] ?? palette.high;
}

function subset(data, onlyFlagged) {
  if (!onlyFlagged) return data;
  const edges = data.edges.filter((e) => e.flagged);
  const ids = new Set();
  edges.forEach((e) => { ids.add(e.from); ids.add(e.to); });
  data.nodes.forEach((n) => { if (n.flagged) ids.add(n.id); });
  return { nodes: data.nodes.filter((n) => ids.has(n.id)), edges };
}

function styleNode(node, palette) {
  if (!node.flagged) {
    return {
      id: node.id,
      label: String(node.label),
      size: 12,
      color: { background: palette.nodeFill, border: palette.nodeBorder },
    };
  }
  const color = severityColor(palette, node.severity);
  return {
    id: node.id,
    label: String(node.label),
    size: 20,
    title: `Flagged (${node.severity})`,
    color: { background: color, border: color },
  };
}

function styleEdge(edge, palette) {
  const base = { id: edge.id, from: edge.from, to: edge.to };
  if (!edge.flagged) {
    return { ...base, width: 1, color: { color: palette.edge }, title: `Amount: ${edge.amount}` };
  }
  const color = severityColor(palette, edge.severity);
  return {
    ...base,
    width: 3,
    color: { color },
    title: `Amount: ${edge.amount} (flagged, ${edge.severity})`,
  };
}

function render() {
  const view = subset(graphData, toggle.checked);
  statsEl.textContent =
    `Showing ${view.nodes.length} of ${graphData.nodes.length} accounts, ` +
    `${view.edges.length} of ${graphData.edges.length} transactions`;

  if (network) {
    network.destroy();
    network = null;
  }
  const empty = view.nodes.length === 0;
  emptyBox.classList.toggle("hidden", !empty);
  canvas.classList.toggle("hidden", empty);
  if (empty) return;

  const palette = buildPalette();
  const data = {
    nodes: new window.vis.DataSet(view.nodes.map((n) => styleNode(n, palette))),
    edges: new window.vis.DataSet(view.edges.map((e) => styleEdge(e, palette))),
  };
  network = new window.vis.Network(canvas, data, {
    nodes: { shape: "dot", borderWidth: 2, font: { size: 12, color: palette.text } },
    edges: { arrows: { to: { enabled: true, scaleFactor: 0.6 } }, smooth: false },
    physics: { solver: "forceAtlas2Based", stabilization: { iterations: 150 } },
    interaction: { hover: true, tooltipDelay: 100 },
  });
  // Stop the layout from jittering once it has settled.
  network.once("stabilizationIterationsDone", () =>
    network.setOptions({ physics: false })
  );
}

// Returns true on success so the caller can mark the tab as loaded.
export async function loadGraphTab(investigationId) {
  if (busy) return false;
  if (!window.vis) {
    errorBox.textContent = "Graph library failed to load. Check your connection and reload.";
    errorBox.classList.remove("hidden");
    return false;
  }
  busy = true;
  errorBox.classList.add("hidden");
  bodyBox.classList.add("hidden");
  loadingBox.classList.remove("hidden");
  loadingText.textContent = "Loading graph...";

  try {
    graphData = await getGraph(investigationId, {
      onSlow: () => {
        loadingText.textContent = "Still working. Building the graph can take a while...";
      },
    });
    toggle.checked = graphData.edges.length > BIG_GRAPH_EDGES;
    // The body must be visible before vis-network measures the canvas.
    bodyBox.classList.remove("hidden");
    render();
    return true;
  } catch (err) {
    errorBox.textContent =
      err instanceof ApiError ? err.message : "Could not load the graph.";
    errorBox.classList.remove("hidden");
    return false;
  } finally {
    loadingBox.classList.add("hidden");
    busy = false;
  }
}

toggle.addEventListener("change", () => {
  if (graphData) render();
});
