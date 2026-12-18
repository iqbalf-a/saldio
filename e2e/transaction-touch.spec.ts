import { devices, expect, test } from "@playwright/test";

test.use(devices["Pixel 7"]);

test("tekan lama menunggu pilihan menu, lalu hapus dapat dibatalkan", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Lihat Mode Tamu (data contoh)").tap();
  const transaction = page.getByText("Makan siang warteg", { exact: true });
  await transaction.scrollIntoViewIfNeeded();
  const point = await transaction.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return { x: rect.left + 10, y: rect.top + rect.height / 2 };
  });

  // Pertahankan sentuhan sampai menu muncul di bawah jari. tap() biasa
  // melepas jari terlalu cepat untuk memicu onLongPress.
  const session = await page.context().newCDPSession(page);
  const remove = page.getByText("Hapus", { exact: true });
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
  await expect(remove).toBeVisible();
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await session.detach();

  await remove.tap();
  await expect(page.getByText("Transaksi dihapus", { exact: true })).toBeVisible();
  await expect(transaction).toHaveCount(0);
  await page.getByText("Batalkan", { exact: true }).tap();
  await expect(transaction).toBeVisible();
});
