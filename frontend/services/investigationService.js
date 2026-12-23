// Single investigation use-cases (detail + evidence).
import { api } from "../js/api.js";

const base = (id) => `/investigations/${encodeURIComponent(id)}`;

export function getInvestigation(id, opts) {
  return api.get(base(id), opts);
}

export function getEvidence(id, opts) {
  return api.get(`${base(id)}/evidence`, opts);
}
