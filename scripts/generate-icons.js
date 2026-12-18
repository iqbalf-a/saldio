// Membuat ulang semua ikon Saldio dari satu lambang SVG (huruf S putih di atas biru).
// Jalankan: node scripts/generate-icons.js
const { chromium } = require('@playwright/test');
const path = require('path');
const R = path.join(__dirname, '..'); // akar repo
const BLUE = '#2F45C8';
const S = (color, sw = 11) => `<path d="M62.1 29 A14 14 0 1 0 50 50 A14 14 0 1 1 37.9 71" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/>`;
const mark = (scale, color = '#fff', sw) => `<g transform="translate(50 50) scale(${scale}) translate(-50 -50)">${S(color, sw)}</g>`;
const square = (scale, rx = 0, sw) => `<rect width="100" height="100" rx="${rx}" fill="${BLUE}"/>${mark(scale, '#fff', sw)}`;
const jobs = [
  // iOS / Expo: penuh, tanpa transparansi (sistem yang membulatkan sudut)
  ['assets/icon.png', 1024, square(0.72), false],
  // Android adaptive icon: latar + lambang di zona aman
  ['assets/android-icon-background.png', 512, `<rect width="100" height="100" fill="${BLUE}"/>`, false],
  ['assets/android-icon-foreground.png', 512, mark(0.48), true],
  ['assets/android-icon-monochrome.png', 512, mark(0.48), true],
  // Splash: lambang biru di latar putih bawaan
  ['assets/splash-icon.png', 1024, mark(0.72, BLUE), true],
  // Tab browser: sudut membulat, lambang sedikit lebih besar & tebal agar terbaca di 16–48px
  ['assets/favicon.png', 48, square(0.8, 22, 12), true],
  ['public/favicon-32.png', 32, square(0.8, 22, 12.5), true],
  // PWA / simpan ke layar utama
  ['public/icon-192.png', 192, square(0.72, 22), true],
  ['public/icon-512.png', 512, square(0.72, 22), true],
  ['public/icon-maskable-512.png', 512, square(0.66), false],
  ['public/apple-touch-icon.png', 180, square(0.72), false],
];
(async () => {
  // CHROME_PATH opsional bila browser Playwright belum di-install (npx playwright install chromium)
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}); const p = await b.newPage({ deviceScaleFactor: 1 });
  for (const [out, size, svg, transparent] of jobs) {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<html><body style="margin:0;background:transparent"><svg viewBox="0 0 100 100" width="${size}" height="${size}" style="display:block">${svg}</svg></body></html>`);
    await p.screenshot({ path: path.join(R, out), omitBackground: transparent, clip: { x: 0, y: 0, width: size, height: size } });
    console.log(out, size);
  }
  // SVG favicon (tajam di semua ukuran)
  require('fs').writeFileSync(path.join(R, 'public/favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${square(0.8, 22, 12)}</svg>\n`);
  await b.close();
})();
