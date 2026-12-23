// AI report use-case.
import { api } from "../js/api.js";

export function getReport(investigationId, opts) {
  return api.get(
    `/investigations/${encodeURIComponent(investigationId)}/report`,
    opts
  );
}
