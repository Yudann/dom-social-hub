/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evaluates this callback. */
async (page) => {
  const origin = new URL(page.url()).origin;
  const widths = [390, 1440];
  const results = [];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(origin + '/menu');
    await page.getByRole('textbox', { name: 'Cari menu', exact: true }).fill('Lemon Tea');
    await page.getByRole('button', { name: 'Hapus pencarian', exact: true }).waitFor();
    if (!await page.getByText('Lemon Tea', { exact: true }).count()) throw new Error('Search lost known catalogue item');
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw new Error('Menu overflows at ' + width);
    results.push({ width, search: true, pageOverflow: false });
  }
  const add = page.getByRole('button', { name: 'Tambah Lemon Tea', exact: true });
  let cart = 'skipped: item unavailable';
  if (await add.count()) {
    await add.click();
    await page.goto(origin + '/cart');
    await page.getByText('Lemon Tea', { exact: true }).waitFor();
    await page.reload();
    await page.getByText('Lemon Tea', { exact: true }).waitFor();
    cart = 'persisted after refresh';
  }
  await page.goto(origin + '/menu?table=999999');
  const text = await page.locator('body').innerText();
  if (!/meja/i.test(text) || !/tidak valid|tidak ditemukan|tidak tersedia/i.test(text)) throw new Error('Invalid table not explained');
  await page.goto(origin + '/admin/reconciliation');
  await page.waitForURL('**/login?error=session');
  return { results, cart, invalidTable: true, privateRouteGuard: true, liveOrdersCreated: 0 };
}
