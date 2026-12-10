/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evaluates this callback. */
async (page) => {
  const base = 'http://localhost:3191/qa-payment-local';
  const orderId = '40000000-0000-4000-8000-000000000001';
  let checkoutCalls = 0;
  let verificationCalls = 0;
  let failScript = true;
  let callback = 'onClose';
  await page.route('https://app.sandbox.midtrans.com/snap/snap.js', route => {
    if (failScript) { failScript = false; return route.abort(); }
    return route.fulfill({ contentType: 'application/javascript', body: 'window.snap={pay:(token,callbacks)=>{window.__qaSnap=callbacks;}};' });
  });
  await page.route('**/api/payments/midtrans/checkout', route => {
    checkoutCalls++;
    const body = route.request().postDataJSON();
    if (Object.keys(body).join(',') !== 'orderId' || body.orderId !== orderId) throw new Error('Client sends unauthorized payment fields');
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ token: 'synthetic-token-not-provider' }) });
  });
  await page.route('**/api/payments/midtrans/status', route => {
    verificationCalls++;
    if (route.request().postDataJSON().orderId !== orderId) throw new Error('Wrong verification identity');
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ verified: true }) });
  });
  await page.goto(base);
  await page.getByRole('button', { name: 'Bayar sekarang', exact: true }).click();
  await page.getByText('Snap belum dapat dimuat. Periksa koneksi.', { exact: true }).waitFor();
  if (!await page.getByRole('button', { name: 'Bayar sekarang', exact: true }).isEnabled()) throw new Error('Script failure blocks retry');
  const results = [];
  for (callback of ['onSuccess', 'onPending', 'onError', 'onClose']) {
    if (callback !== 'onSuccess') await page.goto(base);
    await page.getByRole('button', { name: 'Bayar sekarang', exact: true }).click();
    await page.waitForFunction(() => Boolean(window.__qaSnap));
    await page.evaluate(name => window.__qaSnap[name](), callback);
    await page.waitForURL('**/orders/' + orderId + '?payment=verifying');
    results.push({ callback, serverVerificationRequested: true });
  }
  if (checkoutCalls !== 4 || verificationCalls !== 4) throw new Error('Unexpected callback/payment count');
  return { scriptFailureRecovery: true, results, checkoutCalls, verificationCalls, liveProviderCalls: 0 };
}
