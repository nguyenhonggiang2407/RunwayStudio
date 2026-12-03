import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
const fixturePassword = randomUUID();
async function send(request, url, data, method = "post") {
  const t = await (await request.get("/api/csrf")).json();
  return request[method](url, { data, headers: { [t.headerName]: t.token } });
}
async function login(page, request, admin = false) {
  const email = admin
    ? "admin@runway.local"
    : `e2e-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`;
  if (!admin)
    expect(
      (
        await send(request, "/api/register", {
          name: "E2E Fixture",
          email,
          password: fixturePassword,
        })
      ).status(),
    ).toBe(200);
  await page.goto("/account");
  const f = page.locator("#login-form");
  await f.getByLabel("Email", { exact: true }).fill(email);
  await f
    .getByLabel("Mật khẩu", { exact: true })
    .fill(admin ? process.env.RUNWAY_E2E_ADMIN_PASSWORD : fixturePassword);
  await f.getByRole("button", { name: "Đăng nhập ↗", exact: true }).click();
  await expect(page.getByRole("heading", { name: /Xin chào/ })).toBeVisible();
}
async function noOverflow(page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
}
async function shot(page, name, info) {
  await mkdir("docs/screenshots", { recursive: true });
  await page.evaluate(() => scrollTo({ top: 0, left: 0, behavior: "instant" }));
  await page.evaluate(async () => {
    const visibleImages = [...document.images].filter((image) => {
      const rect = image.getBoundingClientRect();
      return rect.bottom > 0 && rect.top < innerHeight;
    });
    await Promise.all(visibleImages.map((image) => image.decode()));
  });
  await page.screenshot({
    path: `docs/screenshots/${name}-${info.project.name}.png`,
    fullPage: false,
  });
}
let errors = [];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
});
test.afterEach(() => expect(errors).toEqual([]));
test("licensed editorial is local, disclosed and links to the real catalog", async ({ page }) => {
  if (page.viewportSize()?.width === 360) {
    await page.setViewportSize({ width: 320, height: 700 });
  }
  await page.goto("/");
  const image = page.locator(".editorial-image img");
  await expect(image).toHaveAttribute("srcset", /city-editorial-600\.webp 600w/);
  await expect.poll(() => image.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
  expect((await page.request.get(await image.getAttribute("src"))).status()).toBe(200);
  await expect(page.locator(".editorial-disclosure")).toContainText("không phải sản phẩm");
  const shop = page.getByRole("link", { name: "Xem cửa hàng" });
  if (page.viewportSize()?.width <= 420) {
    const navigation = page.getByRole("navigation", { name: "Điều hướng chính" });
    await expect(navigation.getByRole("link", { name: "Fit Finder" })).toBeInViewport();
    const layout = await navigation.evaluate((nav) => ({
      overflowing: nav.scrollWidth > nav.clientWidth + 1,
      rows: new Set([...nav.querySelectorAll("a")].map((link) => link.offsetTop)).size,
    }));
    expect(layout).toEqual({ overflowing: false, rows: 1 });
    await expect(shop).toBeInViewport();
    await expect(image).toBeInViewport({ ratio: 0.8 });
  }
  await noOverflow(page);
  await shop.click();
  await expect(page.locator("#product-grid .product-card").first()).toBeVisible();
});
test("everyday photo cards credit real sources and open the relevant catalog filters", async ({ page }) => {
  await page.goto("/");
  const edit = page.getByRole("region", { name: "Mặc gì, mang gì?" });
  const images = edit.getByRole("img");
  await expect(images).toHaveCount(2);
  for (const image of await images.all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
    expect(new URL(await image.evaluate((img) => img.currentSrc)).pathname).toMatch(
      /^\/media\/licensed\/(wardrobe-rail|everyday-tote)-(480|960)\.webp$/,
    );
  }
  await expect(edit.getByRole("link", { name: "Alena Darmel / Pexels" })).toHaveAttribute("href", /8989864\/$/);
  await expect(edit.getByRole("link", { name: "Vie Studio / Pexels" })).toHaveAttribute("href", /8148587\/$/);
  await noOverflow(page);
  await edit.getByRole("link", { name: "Xem áo khoác" }).click();
  await expect(page.getByRole("combobox", { name: "Danh mục" })).toHaveValue("Áo khoác");
  await expect(page.locator("#product-grid .product-card .category")).toHaveText(["Áo khoác", "Áo khoác", "Áo khoác"]);
  await page.goto("/");
  await edit.getByRole("link", { name: "Xem phụ kiện" }).click();
  await expect(page.getByRole("combobox", { name: "Danh mục" })).toHaveValue("Phụ kiện");
  await expect(page.locator("#product-grid .product-card .category")).toHaveText(["Phụ kiện"]);
});
test("original photography and six selectable runway looks", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".runway-person")).toHaveCount(6);
  await expect(page.locator("#look-products .look-product")).toHaveCount(3);
  await expect(page.locator("#look-caption")).toHaveText("01 / The City Edit");
  await expect(
    page.locator('.runway-person[data-position="0"] img'),
  ).toHaveAttribute("src", /\/media\/original\//);
  await expect
    .poll(() =>
      page
        .locator('.runway-person[data-position="0"] img')
        .evaluate((image) => image.complete && image.naturalWidth > 0),
    )
    .toBe(true);
  await page
    .getByRole("button", { name: "Bộ phối tiếp theo", exact: true })
    .click();
  await expect(page.locator("#look-caption")).toHaveText("02 / Off Duty");
  await expect(
    page.locator("#look-products .look-product").first(),
  ).toHaveAttribute("href", "/product/tatum-5-orbit");
  await expect(
    page.locator('.look-pagination button[aria-pressed="true"]'),
  ).toContainText("Off Duty");
  await page
    .getByRole("button", { name: "Bộ phối trước", exact: true })
    .click();
  await expect(page.locator("#look-caption")).toHaveText("01 / The City Edit");
  await noOverflow(page);
});
test("guest catalog, variant, cart and authentication boundary", async ({
  page,
}, info) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "YOUR STYLE. YOUR STUDIO." }),
  ).toBeVisible();
  await noOverflow(page);
  await shot(page, "home", info);
  await page
    .getByRole("link", { name: "Cửa hàng", exact: true })
    .first()
    .click();
  await page.getByRole("searchbox", { name: "Tìm sản phẩm" }).fill("Straight");
  await page.getByRole("button", { name: "Tìm kiếm", exact: true }).click();
  await expect(page.locator("#product-grid .product-card")).toHaveCount(1);
  await page.locator("#product-grid").getByRole("link").first().click();
  await page.getByRole("button", { name: "M", exact: true }).click();
  await page.getByRole("button", { name: /Thêm vào giỏ hàng/ }).click();
  await expect(page.locator("#cart-count")).toHaveText("1");
  await page.getByRole("link", { name: /^Giỏ / }).click();
  await expect(page.locator(".cart-line")).toHaveCount(1);
  await expect(page.locator(".cart-line")).toContainText("M");
  await page.getByRole("link", { name: /Tiến hành đặt hàng/ }).click();
  await expect(
    page.getByRole("heading", { name: "Đăng nhập để đặt hàng." }),
  ).toBeVisible();
  await noOverflow(page);
});
test("save reload outfit, add-all, voucher checkout and timeline", async ({
  page,
  request,
}, info) => {
  await login(page, request);
  await page.goto("/studio");
  // Target the seeded look; other tests can publish additional curated fixtures.
  await page
    .locator('[data-load-outfit="1"][data-own="false"]')
    .click();
  await expect(page.locator(".board-top")).toContainText("03 OBJECTS");
  await page.locator("#variant-TOP").selectOption({ label: "M · 4.975.000 ₫" });
  await page
    .getByLabel("Tên bộ phối", { exact: true })
    .fill("E2E everyday edit");
  await page.getByRole("button", { name: "Lưu bộ phối", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "E2E everyday edit", exact: true }),
  ).toBeVisible();
  await noOverflow(page);
  await shot(page, "outfit", info);
  await page.reload();
  await page
    .getByRole("button", { name: "Mở bộ phối ↗", exact: true })
    .click();
  await expect(page.locator("#variant-TOP option:checked")).toContainText("M");
  await page
    .getByRole("button", { name: "Thêm cả bộ vào giỏ ↗", exact: true })
    .click();
  await expect(page.locator("#cart-count")).toHaveText("3");
  await page.goto("/cart");
  await expect(page.locator(".cart-line")).toHaveCount(3);
  await page.getByRole("link", { name: /Tiến hành đặt hàng/ }).click();
  await page.getByLabel("Số điện thoại", { exact: true }).fill("0912345678");
  await page
    .getByLabel("Địa chỉ nhận hàng", { exact: true })
    .fill("12 Test Street, Hanoi");
  await page.locator("[name=voucherCode]").fill("STUDIO10");
  await page
    .getByRole("button", { name: "Kiểm tra ưu đãi", exact: true })
    .click();
  await expect(page.locator("#quote-result")).toContainText("150.000");
  await page.getByRole("button", { name: /Xác nhận đặt hàng/ }).click();
  await expect(
    page.getByRole("heading", { name: "Đặt hàng thành công." }),
  ).toBeVisible();
  await page.getByRole("link", { name: /Theo dõi đơn hàng/ }).click();
  await expect(page.locator(".order-card")).toHaveCount(1);
  await expect(page.locator(".order-timeline")).toContainText("Chờ xác nhận");
  await noOverflow(page);
});
test("scene hotspot to cart and explained shoe size", async ({
  page,
}, info) => {
  await page.goto("/scenes/city");
  await page
    .getByRole("button", { name: "Xem Daily Sweat", exact: true })
    .click();
  const d = page.getByRole("dialog");
  await expect(d).toBeVisible();
  await expect(d.getByRole("heading")).toHaveText("Daily Sweat");
  await d.getByRole("button", { name: "Thêm vào giỏ ↗", exact: true }).click();
  await expect(d).not.toBeVisible();
  await expect(page.locator("#cart-count")).toHaveText("1");
  await noOverflow(page);
  await shot(page, "scene", info);
  await page.getByRole("link", { name: "Fit Finder", exact: true }).click();
  await page.locator("#fit-category").selectOption("Giày");
  await page
    .getByLabel("Chiều dài bàn chân (cm)", { exact: true })
    .fill("25.5");
  await page
    .getByRole("button", { name: "Đối chiếu bảng size ↗", exact: true })
    .click();
  await expect(page.locator("#fit-result h2")).toHaveText("41");
  await expect(page.locator("#fit-result")).toContainText(
    "Số đo không được lưu",
  );
  await noOverflow(page);
});
test("admin draft editor, keyboard coordinate and publish flow", async ({
  page,
  request,
}, info) => {
  await login(page, request, true);
  await page.goto("/admin?view=scenes");
  await expect(
    page.getByRole("heading", { name: "Scenes & hotspots." }),
  ).toBeVisible();
  const slug = "e2e-scene-" + Date.now();
  await page.getByLabel("Tiêu đề", { exact: true }).fill("E2E scene");
  await page.getByLabel("Slug", { exact: true }).fill(slug);
  await page
    .getByRole("button", { name: "+ Thêm hotspot", exact: true })
    .click();
  await page.locator("[name=x-0]").fill("23");
  await page.locator("[name=y-0]").fill("60");
  await page.locator("[name=label-0]").fill("Scene test object");
  await page.locator('[data-edit-hotspot="0"]').press("ArrowRight");
  await expect(page.locator("[name=x-0]")).toHaveValue("24.0");
  await page.getByRole("button", { name: "Lưu scene", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Xuất bản scene", exact: true }),
  ).toBeVisible();
  expect((await request.get("/api/scenes/" + slug)).status()).toBe(404);
  await noOverflow(page);
  await shot(page, "admin-scene", info);
  await page
    .getByRole("button", { name: "Xuất bản scene", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Chuyển về bản nháp", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Mở scene công khai ↗", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "E2E scene", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Xem Scene test object", exact: true }),
  ).toBeVisible();
  await noOverflow(page);
});
