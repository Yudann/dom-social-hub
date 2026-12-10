/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evaluates this function expression. */
async (page) => {
  const assert = (ok, message) => {
    if (!ok) throw new Error(message);
  };
  await page.setViewportSize({ width: 390, height: 844 });
  const main = page.locator("main");
  await page.getByRole("searchbox", { name: "Cari menu" }).fill("  aRaBiKa  ");
  await page
    .getByRole("status")
    .filter({ hasText: "Menampilkan 1 dari 2" })
    .waitFor();
  assert(
    (await main.getByRole("cell", { name: "Kopi QA", exact: true }).count()) ===
      1,
    "Search missing coffee",
  );
  await page.getByRole("combobox", { name: "Kategori" }).selectOption("food");
  await page
    .getByText("Tidak ada menu yang sesuai.", { exact: false })
    .waitFor();
  await page.getByRole("button", { name: "Reset filter" }).click();
  await page
    .getByRole("status")
    .filter({ hasText: "Menampilkan 2 dari 2" })
    .waitFor();
  await page.getByRole("combobox", { name: "Kategori" }).selectOption("food");
  assert(
    (await main.getByRole("cell", { name: "Roti QA", exact: true }).count()) ===
      1,
    "Category missing food",
  );
  assert(
    (await main.getByRole("cell", { name: "Kopi QA", exact: true }).count()) ===
      0,
    "Category leaks coffee",
  );
  await page.getByRole("button", { name: "Reset filter" }).click();
  let fail = false;
  let writes = 0;
  let variant = {
    id: "30000000-0000-4000-8000-000000000003",
    name: "Besar",
    price_adjustment: 5000,
    active: true,
  };
  await page.route("https://*.supabase.co/**", async (route) => {
    const req = route.request();
    if (
      req.url().includes("/rest/v1/product_variants") &&
      req.method() === "PATCH"
    ) {
      writes++;
      if (fail)
        return route.fulfill({
          status: 403,
          contentType: "application/json",
          body: JSON.stringify({ message: "denied" }),
        });
      variant = { ...variant, ...req.postDataJSON() };
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(variant),
      });
    }
    return route.abort();
  });
  await page.getByRole("button", { name: "Ubah varian Besar" }).click();
  await page
    .getByRole("textbox", { name: "Nama varian", exact: true })
    .first()
    .fill("Ukuran besar");
  await page
    .getByRole("spinbutton", { name: "Tambahan harga (Rp)", exact: true })
    .fill("7000");
  await page.getByRole("button", { name: "Simpan varian" }).click();
  await page.getByText("Varian disimpan.", { exact: false }).waitFor();
  assert(
    writes === 1 && variant.price_adjustment === 7000,
    "Save must issue one update",
  );
  await page.getByRole("button", { name: "Ubah varian Ukuran besar" }).click();
  await page
    .getByRole("textbox", { name: "Nama varian", exact: true })
    .first()
    .fill("Dibatalkan");
  await page.getByRole("button", { name: "Batal", exact: true }).click();
  assert(writes === 1, "Cancel must not write");
  fail = true;
  await page.getByRole("button", { name: "Nonaktifkan", exact: true }).click();
  await page.getByText("Varian gagal diperbarui.", { exact: false }).waitFor();
  assert(
    await page
      .getByRole("button", { name: "Nonaktifkan", exact: true })
      .isEnabled(),
    "Error leaves UI busy",
  );
  fail = false;
  await page.getByRole("button", { name: "Nonaktifkan", exact: true }).click();
  await page.getByText("Varian dinonaktifkan.", { exact: true }).waitFor();
  assert(!variant.active, "Toggle failed");
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
    "Mobile page overflows",
  );
  await page.screenshot({
    path: "output/playwright/catalog-variant-mobile.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  assert(
    await page.getByRole("searchbox", { name: "Cari menu" }).isVisible(),
    "Desktop controls missing",
  );
  console.log(
    "PASS UI fixture: search/category/empty/reset; variant save/cancel/failure recovery/toggle; mobile overflow and desktop controls. Mock provider, no live staff proof.",
  );
}
