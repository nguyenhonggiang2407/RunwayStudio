import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";

// Keep this catalog namespace separate from order-pagination fixtures.
const prefix = "Catalog Paging Fixture";
const password = "PagingFixture@12345";
let adminApi;
let publicOutfit;
let firstFixture, lastFixture;
async function send(api, path, data) {
  const token = await (await api.get("/api/csrf")).json();
  const response = await api.post(path, {
    data, headers: { [token.headerName]: token.token },
  });
  expect(response.ok(), `${path}: ${await response.text()}`).toBe(true);
  return response.json();
}

test.beforeAll(async ({ playwright, baseURL }) => {
  test.setTimeout(120000);
  // These fixtures must never be created against a hosted demo or user database.
  expect(new URL(baseURL).hostname).toBe("127.0.0.1");
  adminApi = await playwright.request.newContext({ baseURL });
  await send(adminApi, "/api/login", { email: "admin@runway.local", password: process.env.RUNWAY_E2E_ADMIN_PASSWORD });
  const first = await (await adminApi.get(`/api/admin/catalog?size=60&q=${encodeURIComponent(prefix)}`)).json();
  const products = [...first.items];
  if (first.totalPages > 1)
    products.push(...(await (await adminApi.get(`/api/admin/catalog?size=60&page=1&q=${encodeURIComponent(prefix)}`)).json()).items);
  for (let i = products.length + 1; i <= 65; i++) {
    const number = String(i).padStart(3, "0");
    const product = await send(adminApi, "/api/admin/products", {
      name: `${prefix} ${number}`, slug: `catalog-paging-fixture-${number}`, category: "Áo",
      description: "Isolated browser fixture", image: "/media/owned/essential-tee.svg", active: true,
    });
    const variant = await send(adminApi, `/api/admin/products/${product.id}/variants`, {
      size: "M", price: 100000, stock: 1000,
    });
    products.push({ ...product, variants: [variant] });
  }
  const sortedFirst = await (await adminApi.get(`/api/admin/catalog?size=60&q=${encodeURIComponent(prefix)}`)).json();
  const sortedLast = await (await adminApi.get(`/api/admin/catalog?size=60&page=1&q=${encodeURIComponent(prefix)}`)).json();
  firstFixture = sortedFirst.items[0]; lastFixture = sortedLast.items.at(-1);
  const last = lastFixture;
  const baseline = await (await adminApi.get("/api/catalog?size=12")).json();
  const bottom = baseline.items.find((p) => p.category === "Quần");
  const shoes = baseline.items.find((p) => p.category === "Giày");
  publicOutfit = await send(adminApi, "/api/admin/outfits", {
    name: "Pagination public fixture", items: [
      { slot: "TOP", productId: last.id, variantId: last.variants[0].id },
      { slot: "BOTTOM", productId: bottom.id, variantId: bottom.variants[0].id },
      { slot: "SHOES", productId: shoes.id, variantId: shoes.variants[0].id },
    ],
  });
  await send(adminApi, `/api/admin/outfits/${publicOutfit.id}/publish`, {});
  const stats = await (await adminApi.get("/api/admin/dashboard")).json();
  if (stats.orders < 65) {
    const buyer = await playwright.request.newContext({ baseURL });
    await send(buyer, "/api/register", { name: "Pagination Fixture", email: "paging-fixture@example.test", password });
    await send(buyer, "/api/login", { email: "paging-fixture@example.test", password });
    for (let i = stats.orders; i < 65; i++) {
      await send(buyer, "/api/cart/items", { variantId: products[0].variants[0].id, quantity: 1 });
      await send(buyer, "/api/checkout", {
        requestId: randomUUID(), recipient: "Pagination Fixture", phone: "0900000000",
        address: "Isolated test address, Hanoi", note: "Disposable local test order",
      });
    }
    await buyer.dispose();
  }
});
test.afterAll(async () => { await adminApi?.dispose(); });

async function loginAdmin(page) {
  await page.goto("/account");
  const form = page.locator("#login-form");
  await form.getByLabel("Email", { exact: true }).fill("admin@runway.local");
  await form.getByLabel("Mật khẩu", { exact: true }).fill(process.env.RUNWAY_E2E_ADMIN_PASSWORD);
  await form.getByRole("button", { name: "Đăng nhập ↗", exact: true }).click();
  await expect(page.getByRole("heading", { name: /Xin chào/ })).toBeVisible();
}
async function noOverflow(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
}

test("Studio reaches product 65 and preserves selections across pages and empty searches", async ({ page }) => {
  await page.goto("/studio");
  await page.locator("#studio-product-search").fill(prefix);
  await page.getByRole("button", { name: "Tìm sản phẩm", exact: true }).click();
  const pages = page.getByRole("navigation", { name: "Trang danh mục Studio" });
  await expect(pages).toContainText("65 kết quả · Trang 1/6");
  const top = page.locator("#product-TOP");
  await top.selectOption({ label: firstFixture.name });
  const first = await top.inputValue();
  await page.getByLabel("Tên bộ phối", { exact: true }).fill("Keep my draft");
  for (let n = 2; n <= 6; n++) {
    await pages.getByRole("button", { name: "Tiếp →", exact: true }).click();
    await expect(pages).toContainText(`Trang ${n}/6`);
  }
  await expect(top).toHaveValue(first);
  await expect(page.getByLabel("Tên bộ phối", { exact: true })).toHaveValue("Keep my draft");
  await top.selectOption({ label: lastFixture.name });
  const last = await top.inputValue();
  await pages.getByRole("button", { name: "← Trước", exact: true }).click();
  await expect(pages).toContainText("Trang 5/6");
  await expect(top).toHaveValue(last);
  await page.locator("#studio-product-search").fill("no-such-fixture-product");
  await page.getByRole("button", { name: "Tìm sản phẩm", exact: true }).click();
  await expect(pages).toContainText("0 kết quả · Trang 0/0");
  await expect(top).toHaveValue(last);
  await expect(page.locator(".board-grid")).toContainText(lastFixture.name);
  // A shared outfit may contain a product absent from the first catalog page.
  await page.goto(`/studio?outfit=${publicOutfit.id}`);
  await expect(top).toHaveValue(last);
  await page.getByRole("navigation", { name: "Trang danh mục Studio" })
    .getByRole("button", { name: "Tiếp →", exact: true }).click();
  await expect(page.locator("#studio-catalog-status")).toContainText("Trang 2/");
  await expect(top).toHaveValue(last);
  await noOverflow(page);
});

test("Admin product search resets page and reaches records beyond the old 60 cap", async ({ page }) => {
  await loginAdmin(page); await page.goto("/admin");
  const form = page.locator("#admin-catalog-search");
  await form.getByLabel("Tìm sản phẩm quản trị").fill(prefix);
  await form.getByRole("button", { name: "Tìm kiếm", exact: true }).click();
  const pages = page.getByRole("navigation", { name: "Trang sản phẩm quản trị" });
  await expect(pages).toContainText("65 kết quả · Trang 1/6");
  for (let n = 2; n <= 6; n++) {
    await pages.getByRole("button", { name: "Tiếp →", exact: true }).click();
    await expect(pages).toContainText(`Trang ${n}/6`);
  }
  await expect(page.locator(".admin-product summary").filter({ hasText: lastFixture.name })).toBeVisible();
  await form.getByLabel("Tìm sản phẩm quản trị").fill(firstFixture.name);
  await form.getByRole("button", { name: "Tìm kiếm", exact: true }).click();
  await expect(pages).toContainText("1 kết quả · Trang 1/1");
  await expect(pages.getByRole("button", { name: "Tiếp →", exact: true })).toBeDisabled();
  await noOverflow(page);
});

test("Admin can navigate to orders after the first 60 records", async ({ page }) => {
  const first = await (await adminApi.get("/api/admin/order-page?size=12&page=0")).json();
  expect(first.totalElements).toBeGreaterThanOrEqual(65);
  const lastPage = await (await adminApi.get(`/api/admin/order-page?size=12&page=${first.totalPages - 1}`)).json();
  const reference = "RW-" + String(lastPage.items.at(-1).order.id).padStart(5, "0");
  await loginAdmin(page); await page.goto("/admin");
  await page.getByRole("button", { name: /^Đơn hàng \(/ }).click();
  const pages = page.getByRole("navigation", { name: "Trang đơn hàng quản trị" });
  for (let n = 2; n <= first.totalPages; n++) {
    await pages.getByRole("button", { name: "Tiếp →", exact: true }).click();
    await expect(pages).toContainText(`Trang ${n}/${first.totalPages}`);
  }
  await expect(page.getByRole("heading", { name: reference, exact: true })).toBeVisible();
  await expect(pages.getByRole("button", { name: "Tiếp →", exact: true })).toBeDisabled();
  await noOverflow(page);
});

test("A delayed old Studio page cannot replace a newer search or draft edit", async ({ page }) => {
  await page.goto("/studio");
  await page.locator("#studio-product-search").fill(prefix);
  await page.getByRole("button", { name: "Tìm sản phẩm", exact: true }).click();
  const pages = page.getByRole("navigation", { name: "Trang danh mục Studio" });
  await expect(pages).toContainText("65 kết quả");
  let release, entered;
  const gate = new Promise((resolve) => { release = resolve; });
  const intercepted = new Promise((resolve) => { entered = resolve; });
  await page.route("**/api/catalog?**", async (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get("page") === "1" && url.searchParams.get("q") === prefix) {
      const response = await route.fetch();
      entered(); await gate; await route.fulfill({ response });
    } else await route.continue();
  });
  const oldResponse = page.waitForResponse((r) => {
    const url = new URL(r.url());
    return url.pathname === "/api/catalog" && url.searchParams.get("page") === "1" && url.searchParams.get("q") === prefix;
  });
  try {
    await pages.getByRole("button", { name: "Tiếp →", exact: true }).click();
    await intercepted;
    await page.getByLabel("Tên bộ phối", { exact: true }).fill("Edited while loading");
    await page.locator("#studio-product-search").fill(firstFixture.name);
    await page.getByRole("button", { name: "Tìm sản phẩm", exact: true }).click();
    await expect(pages).toContainText("1 kết quả · Trang 1/1");
    release(); await oldResponse;
    await expect(pages).toContainText("1 kết quả · Trang 1/1");
    await expect(page.getByLabel("Tên bộ phối", { exact: true })).toHaveValue("Edited while loading");
  } finally { release(); }
});
