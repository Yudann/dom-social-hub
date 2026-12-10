/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evaluates this callback. */
async (page) => {
  const base = "http://localhost:3191/qa-report-local";
  const results = [];
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(base);
    await page.getByRole('heading', { name: 'Laporan QA sintetis' }).waitFor();
    const revenue = page.getByText('Rp100.050', { exact: true }).first();
    if (!await revenue.isVisible()) throw new Error('Full summary missing');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    if (overflow) throw new Error('Page overflows at ' + width);
    const next = page.getByRole('link', { name: 'Berikutnya', exact: true });
    if (!(await next.getAttribute('href')).includes('scope=operational')) throw new Error('Scope lost on pagination');
    await next.click();
    await page.getByText('QA-REPORT-2', { exact: true }).waitFor();
    await page.getByRole('link', { name: 'Sebelumnya', exact: true }).waitFor();
    await page.getByRole('combobox', { name: 'Jenis data' }).selectOption('test');
    await page.getByRole('button', { name: 'Terapkan', exact: true }).click();
    await page.getByText('Transaksi uji', { exact: true }).waitFor();
    if (!(new URL(page.url())).searchParams.get('scope')?.includes('test')) throw new Error('Scope submit failed');
    await page.getByRole('link', { name: '7 hari', exact: true }).click();
    if (!(new URL(page.url())).searchParams.get('scope')?.includes('test')) throw new Error('Preset lost scope');
    results.push({ width, fullSummary: true, pagination: true, scope: true, overflow: false });
  }
  await page.screenshot({ path: 'output/playwright/report-scope-mobile-desktop.png', fullPage: true });
  return results;
}
