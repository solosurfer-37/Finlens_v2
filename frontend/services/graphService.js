// Graph use-case.
import { api } from "../js/api.js";

export function getGraph(investigationId, opts) {
  return api.get(
    `/investigations/${encodeURIComponent(investigationId)}/graph`,
    opts
  );
}
