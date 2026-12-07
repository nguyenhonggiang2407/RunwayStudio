import { test, expect } from "@playwright/test";

async function send(request, url, data, method = "post") {
  const token = await (await request.get('/api/csrf')).json();
  return request[method](url, { data, headers: { [token.headerName]: token.token } });
}
test('customer and admin can reach a delivered order beyond the first sixty', async ({ page, browser }, info) => {
  test.skip(info.project.name !== 'desktop-1440', 'The 61-order data boundary is exercised once; return interactions cover all three widths.');
  test.setTimeout(180000);
  const admin = await browser.newContext({ baseURL: 'http://127.0.0.1:4187' });
  try {
    expect((await send(admin.request, '/api/login', { email: 'admin@runway.local', password: process.env.RUNWAY_E2E_ADMIN_PASSWORD })).ok()).toBe(true);
    const uid = crypto.randomUUID(), email = `paging-${uid}@example.test`;
    expect((await send(page.request, '/api/register', { name: 'Paging Fixture', email, password: 'Fixture@12345' })).ok()).toBe(true);
    expect((await send(page.request, '/api/login', { email, password: 'Fixture@12345' })).ok()).toBe(true);
    const productResponse = await send(admin.request, '/api/admin/products', {
      name: 'Paging Fixture', slug: `paging-${uid}`, category: 'Áo',
      image: '/media/owned/essential-tee.svg', description: 'Disposable pagination acceptance fixture.', active: true,
    });
    expect(productResponse.ok()).toBe(true);
    const product = await productResponse.json();
    const variantResponse = await send(admin.request, `/api/admin/products/${product.id}/variants`, { size: 'M', price: 100000, stock: 100 });
    expect(variantResponse.ok()).toBe(true);
    const variant = await variantResponse.json();
    let oldest;
    for (let i = 0; i < 61; i++) {
      expect((await send(page.request, '/cart/add.js', { id: variant.id, quantity: 1 })).ok()).toBe(true);
      const response = await send(page.request, '/api/checkout', {
        recipient: 'Paging Fixture', phone: '0900000001', address: '12 Fixture Road, Hanoi', requestId: crypto.randomUUID(),
      });
      expect(response.ok()).toBe(true);
      if (!oldest) oldest = (await response.json()).order.id;
    }
    for (const status of ['CONFIRMED', 'SHIPPED', 'DELIVERED'])
      expect((await send(admin.request, `/api/admin/orders/${oldest}/status`, { status }, 'put')).ok()).toBe(true);
    await page.goto('/orders');
    const controls = page.getByRole('navigation', { name: 'Trang đơn hàng của bạn', exact: true });
    await expect(controls).toContainText('61 kết quả');
    await expect(page.locator('.order-card')).toHaveCount(12);
    for (let i = 2; i <= 6; i++) {
      await controls.getByRole('button', { name: 'Tiếp →', exact: true }).click();
      await expect(controls).toContainText(`Trang ${i}/6`);
    }
    await expect(page.locator(`#order-${oldest}`)).toBeVisible();
    await expect(page.locator(`#order-${oldest} summary`)).toHaveText('Yêu cầu trả toàn bộ đơn hàng');
    await expect(controls.getByRole('button', { name: 'Tiếp →', exact: true })).toBeDisabled();
    const adminPage = await admin.newPage();
    await adminPage.goto('/admin');
    await adminPage.getByRole('button', { name: /^Đơn hàng \(/ }).click();
    const adminControls = adminPage.getByRole('navigation', { name: 'Trang đơn hàng quản trị', exact: true });
    for (let i = 2; i <= 6; i++) {
      await adminControls.getByRole('button', { name: 'Tiếp →', exact: true }).click();
      await expect(adminControls).toContainText(`Trang ${i}/`);
    }
    await expect(adminPage.locator(`#order-${oldest}`)).toBeVisible();
  } finally { await admin.close().catch(() => {}); }
});
