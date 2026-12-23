// Upload use-case.
import { api } from "../js/api.js";

export async function uploadCsv(file, opts) {
  const formData = new FormData();
  formData.append("file", file); // field name expected by the backend
  return api.upload("/upload/", formData, opts);
}
