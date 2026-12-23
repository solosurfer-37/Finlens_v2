// Investigations list use-case.
import { api } from "../js/api.js";

export async function getInvestigations(opts) {
  const list = await api.get("/investigations/", opts);
  // Newest first, regardless of the order the backend returns.
  return [...list].sort(
    (a, b) => new Date(b.created_at) - new Date(a.created_at)
  );
}
