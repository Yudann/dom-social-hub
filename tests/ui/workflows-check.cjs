/* eslint-disable @typescript-eslint/no-unused-expressions -- evaluated by Playwright CLI. */
async (page) => {
  const config = JSON.parse("DOM_SYNTHETIC_CONFIG_PLACEHOLDER");
  if (
    config.kind !== "synthetic-local-only" ||
    config.app_url !== "http://localhost:3197"
  )
    throw new Error("Unsafe browser target");
  const checks = [];
  const errors = [];
  let recoveryTest = false;
  let uploads = 0;
  const inserts = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    window.confirm = () => true;
  });
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (!["localhost", "127.0.0.1"].includes(url.hostname))
      return route.abort();
    if (url.port === "55431") {
      if (
        recoveryTest &&
        url.pathname.startsWith("/storage/v1/object/") &&
        route.request().method() === "POST"
      ) {
        uploads++;
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            Key: url.pathname.split("/object/")[1],
            Id: "80000000-0000-4000-8000-000000000001",
          }),
          headers: { "access-control-allow-origin": config.app_url },
        });
      }
      if (
        recoveryTest &&
        url.pathname === "/rest/v1/products" &&
        route.request().method() === "POST"
      ) {
        inserts.push(route.request().postDataJSON().id);
        if (inserts.length === 1)
          return route.fulfill({
            status: 503,
            contentType: "application/json",
            body: JSON.stringify({
              message: "Synthetic database unavailable",
              code: "QA503",
            }),
            headers: { "access-control-allow-origin": config.app_url },
          });
      }
      const headers = {
        "access-control-allow-origin": config.app_url,
        "access-control-allow-headers": "*",
        "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS",
      };
      if (route.request().method() === "OPTIONS")
        return route.fulfill({ status: 204, headers });
      const response = await route.fetch();
      return route.fulfill({
        response,
        headers: { ...response.headers(), ...headers },
      });
    }
    return route.continue();
  });
  const equal = config.browser_cookie.indexOf("=");
  await page.context().addCookies([
    {
      name: config.browser_cookie.slice(0, equal),
      value: config.browser_cookie.slice(equal + 1),
      domain: "localhost",
      path: "/",
      sameSite: "Lax",
    },
  ]);
  await page.goto(config.app_url + "/admin/products");
  await page
    .getByRole("combobox", { name: "Status menu", exact: true })
    .waitFor();
  const row = page.getByRole("row").filter({ hasText: "HTTP synthetic food" });
  await row.getByRole("button", { name: "Nonaktifkan", exact: true }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Nonaktifkan", exact: true })
    .click();
  await row.waitFor({ state: "hidden" });
  await page
    .getByRole("combobox", { name: "Status menu", exact: true })
    .selectOption("inactive");
  await row.getByRole("button", { name: "Aktifkan", exact: true }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Aktifkan", exact: true })
    .click();
  await row.waitFor({ state: "hidden" });
  checks.push("product deactivate/find inactive/reactivate");
  await page.goto(config.app_url + "/admin/payments");
  await page
    .getByLabel("Nama bank", { exact: true })
    .fill("Browser Synthetic Bank " + config.table_number);
  await page
    .getByLabel("Nama pemilik rekening", { exact: true })
    .fill("Browser QA");
  await page.getByLabel("Nomor rekening", { exact: true }).fill("000456");
  await page
    .getByRole("button", { name: "Simpan perubahan", exact: true })
    .click();
  await page
    .getByText("Semua pengaturan pembayaran tersimpan.", { exact: true })
    .waitFor();
  await page.reload();
  if (
    (await page.getByLabel("Nama bank", { exact: true }).inputValue()) !==
    "Browser Synthetic Bank " + config.table_number
  )
    throw new Error("Settings not persisted");
  checks.push("manual payment detail universal save/reload");
  await page.goto(config.app_url + "/admin/tables");
  await page
    .getByLabel("Nomor meja", { exact: true })
    .fill(String(config.table_number));
  await page.getByRole("button", { name: "Tambah meja", exact: true }).click();
  await page.getByText("Meja berhasil ditambahkan.", { exact: true }).waitFor();
  if (
    (await page.getByLabel("Nomor meja", { exact: true }).inputValue()) !== ""
  )
    throw new Error("Async form did not reset");
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async () => {
          throw new Error("Synthetic clipboard denied");
        },
      },
    }),
  );
  await page
    .getByRole("button", { name: "Salin link", exact: true })
    .first()
    .click();
  await page
    .getByText("Tautan belum dapat disalin.", { exact: false })
    .waitFor();
  await page.evaluate(() => {
    window.__qaCanvasDataURL = HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.toDataURL = () => {
      throw new Error("Synthetic QR failure");
    };
  });
  await page
    .getByRole("button", { name: "Tampilkan QR", exact: true })
    .first()
    .click();
  await page.getByText("QR belum dapat dibuat.", { exact: false }).waitFor();
  await page.evaluate(() => {
    HTMLCanvasElement.prototype.toDataURL = window.__qaCanvasDataURL;
  });
  await page
    .getByRole("button", { name: "Tampilkan QR", exact: true })
    .first()
    .click();
  await page.getByRole("dialog").getByRole("img").waitFor();
  await page.getByRole("button", { name: "Tutup", exact: true }).click();
  checks.push("table async save/reset; clipboard denial; QR preview");
  await page.goto(config.app_url + "/account/settings");
  await page.getByRole("link", { name: /Privasi pesanan/ }).click();
  await page.waitForURL("**/account/privacy");
  checks.push("privacy navigation");
  for (const target of [
    "/admin/users",
    "/admin/stocks?page=2",
    "/admin/reconciliation?state=all",
    "/admin/order-decisions",
    "/admin/orders?page=2",
  ]) {
    await page.goto(config.app_url + target);
    await page.locator("main").first().waitFor();
    if (new URL(page.url()).pathname === "/login")
      throw new Error("Fixture access unexpectedly lost");
  }
  checks.push("paginated staff/stock/orders/reconciliation pages render");
  await page.goto(
    config.app_url + "/admin/order-decisions?order=" + config.case_order,
  );
  for (const action of [
    "classify_test",
    "reopen",
    "resolve",
    "classify_operational",
  ]) {
    await page.getByText("Catat keputusan pengelola", { exact: true }).click();
    const form = page
      .locator("form")
      .filter({ has: page.locator('select[name="action"]') });
    await form.locator('select[name="action"]').selectOption(action);
    await form
      .locator('textarea[name="reason"]')
      .fill("Synthetic browser decision verification " + action);
    await form
      .locator('input[name="reference"]')
      .fill("BROWSER-SYNTHETIC-REFERENCE");
    await form
      .getByRole("button", { name: "Simpan keputusan", exact: true })
      .click();
    await form.getByText("Keputusan tercatat.", { exact: false }).waitFor();
    await page.reload();
  }
  checks.push("decision classify/reopen/resolve/restore and persisted history");
  await page.goto(config.app_url + "/admin/products");
  await page
    .getByRole("button", { name: "+ Add Product", exact: true })
    .click();
  const productForm = page.getByRole("dialog");
  const productName = "Synthetic upload retry " + config.table_number;
  await productForm
    .getByPlaceholder("Product name", { exact: true })
    .fill(productName);
  await productForm
    .locator('select[name="category_id"]')
    .selectOption(config.category);
  await productForm.getByPlaceholder("Price", { exact: true }).fill("10000");
  await productForm
    .locator('input[name="image"]')
    .setInputFiles("tests/ui/product-upload.png");
  recoveryTest = true;
  await productForm
    .getByRole("button", { name: "Save Product", exact: true })
    .click();
  await productForm
    .getByRole("alert")
    .filter({ hasText: "Produk belum terkonfirmasi" })
    .waitFor();
  await productForm
    .getByRole("button", { name: "Save Product", exact: true })
    .click();
  await productForm.waitFor({ state: "hidden" });
  if (uploads !== 1 || inserts.length !== 2 || inserts[0] !== inserts[1])
    throw new Error("Upload/creation retry was duplicated");
  recoveryTest = false;
  checks.push(
    "upload success plus DB failure/retry: one upload, same create UUID",
  );
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const target of [
      "/admin/payments",
      "/admin/stocks",
      "/admin/tables",
      "/admin/order-decisions",
      "/account/privacy",
    ]) {
      await page.goto(config.app_url + target);
      if (
        await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 2,
        )
      )
        throw new Error(
          "Horizontal viewport overflow: " + target + " width " + width,
        );
    }
  }
  checks.push(
    "390px/1440px payment, stock, table, decisions and privacy layout",
  );
  const results = {
    success: true,
    page_errors: errors,
    checks,
    source: "retained isolated production build",
    production_access: false,
  };
  if (errors.length)
    throw new Error("Browser page errors: " + errors.join(";"));
  return results;
};
