/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evaluates this callback. */
async (page) => {
  const base = 'http://localhost:3191/qa-operations-local';
  let patches = 0;
  await page.route('**/api/orders/*/status', route => {
    patches++;
    if (route.request().postDataJSON().status !== 'processing') throw new Error('Invalid next status');
    return route.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ message: 'Konflik QA sintetis' }) });
  });
  await page.route('**/api/payments/midtrans/status', route => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  const results = [];
  for (const station of ['kitchen', 'bar']) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(base + '?station=' + station);
    await page.getByText('QA-MIXED', { exact: true }).waitFor();
    const expected = station === 'kitchen' ? 'Makanan snapshot QA' : 'Minuman snapshot QA · Besar';
    await page.getByText(expected, { exact: true }).waitFor();
    const hidden = station === 'kitchen' ? 'Minuman snapshot QA · Besar' : 'Makanan snapshot QA';
    if (await page.getByText(hidden, { exact: true }).count()) throw new Error('Other station leaked into card');
    for (const number of ['QA-UNPAID', 'QA-COMPLETED', 'QA-CANCELLED']) if (await page.getByText(number, { exact: true }).count()) throw new Error('Nonqueue order visible');
    await page.getByText('Pager 77', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Mulai diproses', exact: true }).click();
    await page.getByRole('alert').filter({ hasText: 'Konflik QA sintetis' }).waitFor();
    if (!await page.getByRole('button', { name: 'Mulai diproses', exact: true }).isEnabled()) throw new Error('Action stuck after failure');
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw new Error('Board overflow');
    results.push({ station, paidOnly: true, stationSnapshot: true, errorRecovery: true });
  }
  await page.goto(base + '?receipt=1');
  await page.getByText('Transaksi uji / sandbox. Nominal simulasi bukan penerimaan uang nyata.', { exact: true }).waitFor();
  await page.getByText('Rp3.000', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Periksa status provider', exact: true }).click();
  await page.getByRole('status').filter({ hasText: 'Status belum dapat dipastikan' }).waitFor();
  if (!await page.getByRole('button', { name: 'Periksa status provider', exact: true }).isEnabled()) throw new Error('Verification stuck after outage');
  return { results, rejectedPatches: patches, cashReceipt: true, reviewFailureRecovery: true };
}
