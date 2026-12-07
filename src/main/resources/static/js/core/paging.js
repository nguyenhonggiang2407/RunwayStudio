import { esc } from "./ui.js";

// Shared control pattern from the pending Studio/admin pagination change (#21).
export function pageControls(result, attribute, label) {
  return `<nav class="pagination" aria-label="${esc(label)}"><button type="button" class="btn light small" data-${attribute}="${result.page - 1}" ${result.page === 0 ? "disabled" : ""}>← Trước</button><span aria-live="polite">${result.totalElements} kết quả · Trang ${result.totalPages ? result.page + 1 : 0}/${result.totalPages}</span><button type="button" class="btn light small" data-${attribute}="${result.page + 1}" ${result.page + 1 >= result.totalPages ? "disabled" : ""}>Tiếp →</button></nav>`;
}
