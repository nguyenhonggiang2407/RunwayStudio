import { test, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";

test.use({ video: "on" });
async function send(request, url, data, method = "post") {
  const token = await (await request.get("/api/csrf")).json();
  return request[method](url, { data, headers: { [token.headerName]: token.token } });
}
async function signIn(request, admin = false) {
  const email = admin ? "admin@runway.local" : `returns-${crypto.randomUUID()}@example.test`;
  if (!admin) expect((await send(request, "/api/register", {
    name: "Aftercare Fixture", email, password: "Fixture@12345",
  })).ok()).toBe(true);
  expect((await send(request, "/api/login", { email, password: admin ? process.env.RUNWAY_E2E_ADMIN_PASSWORD : "Fixture@12345" })).ok()).toBe(true);
}

test("delivered order to customer return, physical receipt and simulated credit", async ({ page, browser }, info) => {
  test.setTimeout(120000); // Two authenticated browsers plus the complete post-delivery lifecycle.
  const adminContext = await browser.newContext({ baseURL: "http://127.0.0.1:4187", viewport: info.project.use.viewport });
  try {
    await signIn(page.request);
    await signIn(adminContext.request, true);
    const catalog = await (await page.request.get("/api/products")).json();
    const variant = catalog.flatMap(p => p.variants).find(v => v.stock >= 2);
    const stockBefore = variant.stock;
    expect((await send(page.request, "/cart/add.js", { id: variant.id, quantity: 2 })).ok()).toBe(true);
    const placedResponse = await send(page.request, "/api/checkout", {
      recipient: "Aftercare Fixture", phone: "0900000001", address: "12 Fixture Road, Hanoi",
      requestId: crypto.randomUUID(),
    });
    expect(placedResponse.ok()).toBe(true);
    const placed = await placedResponse.json(), id = placed.order.id;
    for (const status of ["CONFIRMED", "SHIPPED", "DELIVERED"])
      expect((await send(adminContext.request, `/api/admin/orders/${id}/status`, { status }, "put")).ok()).toBe(true);
    await page.goto("/orders");
    const card = page.locator(`#order-${id}`);
    await card.getByText("Yêu cầu trả toàn bộ đơn hàng", { exact: true }).click();
    const reason = 'Sản phẩm không vừa. <img src=x onerror="alert(1)">';
    await card.getByLabel("Lý do trả hàng", { exact: true }).fill(reason);
    await card.getByRole("button", { name: "Gửi yêu cầu trả hàng", exact: true }).click();
    await expect(card.locator(".return-case h4")).toHaveText("Chờ xét duyệt");
    await expect(card.locator(".return-reason")).toContainText(reason);
    await expect(card.locator(".return-case img")).toHaveCount(0);
    await expect(card).toBeFocused();
    await mkdir("docs/screenshots", { recursive: true });
    await card.screenshot({ path: `docs/screenshots/return-request-${info.project.name}.png` });

    const adminPage = await adminContext.newPage();
    await adminPage.goto("/admin");
    await adminPage.getByRole("button", { name: /^Đơn hàng \(/ }).click();
    const review = adminPage.locator(`#order-${id}`);
    for (const [action, note, expected] of [
      ["APPROVE", "Đồng ý nhận lại toàn bộ hàng", "Đã duyệt · chờ nhận hàng"],
      ["RECEIVE", "Đã kiểm tra đủ hàng, chưa qua sử dụng", "Đã nhận hàng · đã hoàn tồn"],
      ["SIMULATE_REFUND", "Ghi nhận khoản hoàn trong sổ mô phỏng", "Đã ghi nhận hoàn tiền mô phỏng"],
    ]) {
      await review.getByLabel("Bước xử lý", { exact: true }).selectOption(action);
      await review.getByLabel("Ghi chú xử lý", { exact: true }).fill(note);
      if (action === "RECEIVE") adminPage.once("dialog", dialog => dialog.accept());
      await review.getByRole("button", { name: "Lưu bước xử lý", exact: true }).click();
      await expect(review.locator(".return-case h4")).toHaveText(expected);
    }
    const actual = await (await page.request.get(`/api/orders/${id}/return`)).json();
    expect(actual.status).toBe("REFUND_SIMULATED");
    expect(actual.refundAmount).toBe(placed.order.subtotal - placed.order.discount);
    expect(actual.events).toHaveLength(4);
    const orders = await (await page.request.get('/api/me/orders')).json();
    expect(orders.items.find(detail => detail.order.id === id).order.total).toBe(placed.order.total);
    expect((await send(adminContext.request, `/api/admin/orders/${id}/return`, {
      action: "RECEIVE", note: "Đã kiểm tra đủ hàng, chưa qua sử dụng",
    }, "put")).ok()).toBe(true);
    const after = await (await page.request.get("/api/products")).json();
    expect(after.flatMap(p => p.variants).find(v => v.id === variant.id).stock).toBe(stockBefore);
    await page.reload();
    await expect(card.locator(".return-case h4")).toHaveText("Đã ghi nhận hoàn tiền mô phỏng");
    await expect(card.locator(".return-history li")).toHaveCount(4);
    await expect(card.getByText("hệ thống không chuyển tiền", { exact: false })).toBeVisible();
    await card.screenshot({ path: `docs/screenshots/return-complete-${info.project.name}.png` });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    expect(await adminPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  } finally { await adminContext.close().catch(() => {}); }
});
