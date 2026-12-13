// @ts-check
import { serwist } from "@serwist/next/config";

/**
 * Konfigurasi Serwist (configurator mode).
 * Service worker dibangun SETELAH `next build` selesai, sehingga semua rute
 * yang di-prerender otomatis masuk precache. Kompatibel dengan Turbopack.
 * Docs: https://serwist.pages.dev/docs/next/config
 */
export default serwist({
  swSrc: "src/app/sw.ts",
  // Worker ditulis ke `out/` supaya selalu bagian dari ekspor statis yang
  // sedang dibangun (bukan aset `public/` yang bisa tertinggal dari build lama).
  swDest: "out/sw.js",
  // Checkout lama masih punya worker di `public/`; jangan ikut di-precache.
  globIgnores: ["public/sw.js", "public/sw.js.map"],
});
