import { esc, money } from "../core/ui.js";

const labels = {
  REQUESTED: "Chờ xét duyệt",
  APPROVED: "Đã duyệt · chờ nhận hàng",
  REJECTED: "Không được chấp nhận",
  RECEIVED: "Đã nhận hàng · đã hoàn tồn",
  REFUND_SIMULATED: "Đã ghi nhận hoàn tiền mô phỏng",
};
const actions = {
  REQUESTED: [["APPROVE", "Duyệt trả hàng"], ["REJECT", "Từ chối yêu cầu"]],
  APPROVED: [["RECEIVE", "Xác nhận đã nhận đủ hàng"]],
  RECEIVED: [["SIMULATE_REFUND", "Ghi nhận hoàn tiền mô phỏng"]],
};
const date = (value) => new Date(value).toLocaleString("vi-VN");

export function returnPanel(detail, admin) {
  const order = detail.order;
  const r = detail.returnRequest;
  if (!r) {
    if (admin || order.status !== "DELIVERED") return "";
    return `<details class="return-request"><summary>Yêu cầu trả toàn bộ đơn hàng</summary><p class="small-text muted">Gửi lý do để cửa hàng xem xét. Giá trị hoàn dự kiến tính từ tiền hàng sau ưu đãi, không gồm phí vận chuyển. Chưa có tiền được chuyển.</p><form data-request-return="${order.id}" class="form-stack"><label for="return-reason-${order.id}">Lý do trả hàng<textarea id="return-reason-${order.id}" name="reason" required minlength="10" maxlength="500" rows="3" placeholder="Mô tả vấn đề và tình trạng sản phẩm (10–500 ký tự)"></textarea></label><button class="btn small" type="submit">Gửi yêu cầu trả hàng</button></form></details>`;
  }
  const next = actions[r.status] || [];
  return `<section class="return-case" aria-labelledby="return-title-${order.id}"><div class="return-case-head"><div><span class="eyebrow">AFTERCARE / TRẢ HÀNG</span><h4 id="return-title-${order.id}">${esc(labels[r.status] || r.status)}</h4></div><span class="return-mode">MÔ PHỎNG</span></div><p class="small-text return-reason"><b>Lý do:</b> ${esc(r.reason)}</p><div class="return-value"><span>Tiền hàng sau ưu đãi</span><strong>${money(r.refundAmount)}</strong></div><p class="small-text muted">Không gồm phí vận chuyển. Hoàn tiền chỉ được ghi nhận mô phỏng; hệ thống không chuyển tiền hoặc thu thập thông tin ngân hàng.</p><ol class="return-history" aria-label="Lịch sử trả hàng">${(r.events || []).map((event) => `<li><div><b>${esc(labels[event.status] || event.status)}</b><time datetime="${esc(event.createdAt)}">${date(event.createdAt)}</time></div>${event.note ? `<p>${esc(event.note)}</p>` : ""}</li>`).join("")}</ol>${admin && next.length ? `<form class="form-stack return-review" data-review-return="${order.id}"><div><label for="return-action-${order.id}">Bước xử lý</label><select id="return-action-${order.id}" name="action">${next.map(([value, label]) => `<option value="${value}">${label}</option>`).join("")}</select></div><label for="return-note-${order.id}">Ghi chú xử lý<textarea id="return-note-${order.id}" name="note" required minlength="3" maxlength="500" rows="2" placeholder="Ghi nhận kết quả kiểm tra (3–500 ký tự)"></textarea></label><p class="small-text muted">Chỉ xác nhận nhận hàng khi đã kiểm tra đủ toàn bộ sản phẩm. Bước này sẽ hoàn tồn kho.</p><button class="btn small" type="submit">Lưu bước xử lý</button></form>` : ""}</section>`;
}
