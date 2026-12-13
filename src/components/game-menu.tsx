"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { BookOpen, Calculator, Cat as CatIcon, Palette, Puzzle, RefreshCw, Type } from "lucide-react";
import { Browser } from "@capacitor/browser";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { CatArt } from "@/components/cat-sort-game";
import { ColoringSvg } from "@/components/coloring-svg";
import { COLORING_PAGES, suggestedFills } from "@/lib/coloring-pages";
import type { Cat } from "@/lib/cat-sort";
import { openSound } from "@/lib/sounds";
import APP_CONFIG from "@/data/app-config.json";

const LETTER_COLORS = [
  "#EF4444",
  "#F97316",
  "#EAB308",
  "#22C55E",
  "#0EA5E9",
  "#A855F7",
  "#EC4899",
];

const TITLE = "Game Alesha";

/** Pratinjau kartu Susun Kucing: dua kucing terlihat + satu masih misteri. */
const CAT_SORT_PREVIEW: Cat[] = [
  { color: "merah", revealed: true },
  { color: "biru", revealed: true },
  { color: "hijau", revealed: false },
];

export type MenuPick = "draw" | "count" | "letters" | "read" | "match" | "cat-sort";

/* ------------------------ pembaruan otomatis (GitHub) ------------------------ */

/** Plugin lokal Android (InstallApkPlugin.java) — buka pemasang APK. */
interface InstallApkPlugin {
  install(options: { uri: string }): Promise<void>;
}
const InstallApk = registerPlugin<InstallApkPlugin>("InstallApk");

type Version = [number, number, number];

interface RilisInfo {
  versi: string;
  /** `versi` yang sudah diurai — dipakai sekali saja saat membaca rilis */
  parts: Version;
  halaman: string;
  apkUrl: string | null;
}

type UpdState =
  | { status: "idle" }
  | { status: "cek" }
  | { status: "ok"; msg: string }
  | { status: "ada"; rilis: RilisInfo }
  | { status: "unduh"; pct: number }
  | { status: "pasang" }
  | { status: "gagal"; msg: string; halaman?: string; apkUrl?: string };

/** "1.2.0" > "1.1.9"? bandingkan per bagian angka */
function versionParts(v: string): Version | null {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(v.trim());
  return match
    ? [Number(match[1]), Number(match[2]), Number(match[3])]
    : null;
}

function isNewer(a: Version, b: Version) {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}

/**
 * Hanya tautan rilis HTTPS di domain GitHub yang boleh dibuka/diunduh.
 * Field ini datang dari respons API, bukan dari bundle.
 */
function trustedGithubUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return null;
    const host = url.hostname.toLowerCase();
    const allowed =
      host === "github.com" ||
      host.endsWith(".github.com") ||
      host === "githubusercontent.com" ||
      host.endsWith(".githubusercontent.com");
    return allowed ? url.toString() : null;
  } catch {
    return null;
  }
}

/** baca dokumen rilis GitHub tanpa mempercayai bentuk JSON-nya */
function readRelease(raw: unknown): RilisInfo | null {
  if (!raw || typeof raw !== "object" || !("tag_name" in raw)) return null;
  const tag = typeof raw.tag_name === "string" ? raw.tag_name : "";
  const versi = tag.replace(/^v/, "").trim();
  // tag yang tidak bisa dibandingkan harus dilaporkan, bukan dianggap "paling baru"
  const parts = versionParts(versi);
  if (!parts) return null;
  const halaman =
    "html_url" in raw ? trustedGithubUrl(raw.html_url) : null;
  let apkUrl: string | null = null;
  if ("assets" in raw && Array.isArray(raw.assets)) {
    for (const asset of raw.assets) {
      if (!asset || typeof asset !== "object" || !("name" in asset)) continue;
      if (typeof asset.name !== "string" || !asset.name.toLowerCase().endsWith(".apk")) {
        continue;
      }
      const candidate =
        "browser_download_url" in asset
          ? trustedGithubUrl(asset.browser_download_url)
          : null;
      if (candidate) {
        apkUrl = candidate;
        break;
      }
    }
  }
  return {
    versi,
    parts,
    halaman:
      halaman ?? `https://github.com/${APP_CONFIG.githubRepo}/releases/latest`,
    apkUrl,
  };
}

/** respons rilis yang bentuknya tidak bisa dipercaya */
class RilisTidakValid extends Error {}

async function ambilRilisTerbaru(): Promise<RilisInfo | null> {
  const repo = APP_CONFIG.githubRepo;
  if (!repo || repo === "USERNAME/REPO") return null;
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), RELEASE_TIMEOUT_MS);
  try {
    const r = await fetch(
      `https://api.github.com/repos/${repo}/releases/latest`,
      {
        headers: { Accept: "application/vnd.github+json" },
        cache: "no-store",
        signal: ctrl.signal,
      }
    );
    if (!r.ok) throw new Error(String(r.status));
    const rilis = readRelease(await r.json());
    if (!rilis) throw new RilisTidakValid("rilis tidak valid");
    return rilis;
  } finally {
    window.clearTimeout(timer);
  }
}


async function cekPembaruan(): Promise<UpdState> {
  try {
    const rilis = await ambilRilisTerbaru();
    if (rilis === null) {
      return {
        status: "gagal",
        msg: "Repo GitHub belum diatur di src/data/app-config.json",
      };
    }
    const current = versionParts(APP_CONFIG.version);
    if (!current) {
      return { status: "gagal", msg: "Versi aplikasi tidak valid" };
    }
    if (isNewer(rilis.parts, current)) {
      return { status: "ada", rilis };
    }
    return { status: "ok", msg: `Sudah versi terbaru (v${APP_CONFIG.version})` };
  } catch (error) {
    if (error instanceof RilisTidakValid) {
      return {
        status: "gagal",
        msg: "Rilis terbaru tidak dikenali — unduh manual dari halaman rilis:",
        halaman: `https://github.com/${APP_CONFIG.githubRepo}/releases/latest`,
      };
    }
    return { status: "gagal", msg: "Tidak bisa cek — perlu internet" };
  }
}

/** batas waktu pemeriksaan rilis — tombol tidak boleh macet di status "cek" */
const RELEASE_TIMEOUT_MS = 15_000;

const APK_DIR = "updates";
const APK_FILE = "pembaruan-gamealesha.apk";
const APK_PATH = `${APK_DIR}/${APK_FILE}`;

/** Main menu: pick a game. Styled like the coloring gallery for one coherent look. */
export function GameMenu({ onPick }: { onPick: (game: MenuPick) => void }) {
  const previewPage =
    COLORING_PAGES.find((p) => p.id === "ikan") ?? COLORING_PAGES[0];
  const [upd, setUpd] = useState<UpdState>({ status: "idle" });

  // cek rilis GitHub otomatis saat aplikasi dibuka (tanpa mengganggu offline)
  useEffect(() => {
    let alive = true;
    const t = window.setTimeout(async () => {
      if (!navigator.onLine) return;
      const next = await cekPembaruan();
      // jangan menimpa status unduh/pasang yang mungkin sudah dimulai
      if (alive) setUpd((cur) => (cur.status === "idle" ? next : cur));
    }, 1500);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, []);

  const busy =
    upd.status === "cek" || upd.status === "unduh" || upd.status === "pasang";

  const onCekUpdate = async () => {
    if (busy) return;
    setUpd({ status: "cek" });
    const next = await cekPembaruan();
    setUpd((cur) => (cur.status === "cek" ? next : cur));
  };

  /**
   * Pembaruan langsung dari dalam aplikasi: unduh APK dari GitHub Releases
   * (dengan progres) lalu buka pemasang Android. Di web, jatuh ke halaman
   * rilis di browser.
   */
  const perbaruiSekarang = async (rilis: RilisInfo) => {
    if (!Capacitor.isNativePlatform() || !rilis.apkUrl) {
      // di web: langsung tautan APK (terunduh oleh browser), atau halaman rilis
      await Browser.open({ url: rilis.apkUrl ?? rilis.halaman });
      return;
    }
    let progress: { remove: () => Promise<void> } | null = null;
    try {
      setUpd({ status: "unduh", pct: 0 });
      // Unduhan native lewat Filesystem (tidak kena CORS WebView) + progres.
      // FileTransfer adalah pengganti resmi, tetapi pada Android < 30 plugin
      // itu meminta izin storage bahkan untuk cache privat; Filesystem tetap
      // dipakai agar update jalan di Android 8–10 tanpa izin tambahan.
      progress = await Filesystem.addListener("progress", (p) => {
        if (p.contentLength <= 0) return;
        const pct = Math.min(99, Math.round((p.bytes / p.contentLength) * 100));
        setUpd((u) => (u.status === "unduh" ? { status: "unduh", pct } : u));
      });
      // downloadFile tidak membuat subfolder; siapkan cache/updates/ dulu
      await Filesystem.mkdir({
        path: APK_DIR,
        directory: Directory.Cache,
        recursive: true,
      }).catch(() => {
        /* folder sudah ada */
      });
      await Filesystem.downloadFile({
        url: rilis.apkUrl,
        path: APK_PATH,
        directory: Directory.Cache,
        progress: true,
        connectTimeout: 30_000,
        readTimeout: 60_000,
      });
      const { uri } = await Filesystem.getUri({
        path: APK_PATH,
        directory: Directory.Cache,
      });
      setUpd({ status: "pasang" });
      await InstallApk.install({ uri });
      // pemasang sistem terbuka; bila pengguna membatalkan, izinkan cek lagi
      setUpd({
        status: "ok",
        msg: "Pemasang dibuka — konfirmasi Install, atau cek lagi bila batal.",
      });
    } catch {
      // jaringan/perangkat menolak unduhan native — serahkan ke browser sistem
      if (rilis.apkUrl && navigator.onLine) {
        try {
          await Browser.open({ url: rilis.apkUrl });
          setUpd({
            status: "gagal",
            msg: "APK sedang diunduh di browser — setelah selesai, buka berkasnya untuk memasang:",
            apkUrl: rilis.apkUrl,
            halaman: rilis.halaman,
          });
          return;
        } catch {
          /* browser gagal dibuka — jatuh ke tautan manual di bawah */
        }
      }
      setUpd({
        status: "gagal",
        msg: "Unduhan gagal — periksa koneksi, atau unduh manual:",
        apkUrl: rilis.apkUrl,
        halaman: rilis.halaman,
      });
    } finally {
      if (progress) {
        try {
          await progress.remove();
        } catch {
          /* listener sudah lepas */
        }
      }
    }
  };

  const pick = (game: MenuPick) => {
    // jangan unmount menu di tengah unduhan/pemasangan APK
    if (upd.status === "unduh" || upd.status === "pasang") return;
    openSound();
    onPick(game);
  };

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-[#FFF6DE] font-sans text-[#41403c] select-none">
      {/* soft decorative blobs */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-16 -top-16 h-56 w-56 rounded-full bg-[#FFE3EC]" />
        <div className="absolute -right-14 top-10 h-44 w-44 rounded-full bg-[#DFF3FF]" />
        <div className="absolute -left-10 bottom-24 h-40 w-40 rounded-full bg-[#E8F8D8]" />
        <div className="absolute -right-16 bottom-40 h-52 w-52 rounded-full bg-[#FFF0C2]" />
      </div>

      <header className="relative px-4 pt-8 text-center sm:pt-10">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          {[...TITLE].map((ch, i) =>
            ch === " " ? (
              <span key={i}> </span>
            ) : (
              <span key={i} style={{ color: LETTER_COLORS[i % LETTER_COLORS.length] }}>
                {ch}
              </span>
            )
          )}
        </h1>
        <p className="mt-2 text-base font-semibold text-[#9a8757] sm:text-lg">
          Mau main apa hari ini?
        </p>
      </header>

      <main className="relative mx-auto flex w-full max-w-3xl flex-1 min-h-0 flex-col overflow-y-auto px-4 pb-10 pt-6">
        {/* my-auto: memusatkan saat muat, otomatis 0 saat meluber agar rata
            atas dan seluruh isi dapat digulir (justify-center akan memotong
            bagian atas konten yang tak terjangkau oleh scrollTop) */}
        <div className="my-auto flex w-full flex-col">
        <div className="grid grid-cols-2 gap-4">
          {/* Menggambar (existing coloring & free-draw game) */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.04, rotate: -1 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => pick("draw")}
            aria-label="Menggambar dan mewarnai"
            className="flex flex-col rounded-3xl border-4 border-white bg-gradient-to-br from-amber-300 via-orange-300 to-pink-300 p-3 shadow-[0_8px_0_rgba(180,120,0,0.18)]"
          >
            <div className="grid aspect-square place-items-center rounded-2xl bg-white/35 p-3">
              <ColoringSvg
                page={previewPage}
                fills={suggestedFills(previewPage)}
                strokeWidth={5}
                className="h-full w-full drop-shadow-sm"
              />
            </div>
            <div className="mt-3 flex items-center justify-center gap-1.5">
              <Palette className="h-5 w-5 text-white" strokeWidth={2.4} />
              <p className="text-lg font-extrabold text-white drop-shadow-md">
                Menggambar
              </p>
            </div>
            <p className="text-center text-xs font-semibold text-white/95">
              Mewarnai &amp; gambar bebas
            </p>
          </motion.button>

          {/* Berhitung (new counting game) */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.04, rotate: 1 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => pick("count")}
            aria-label="Berhitung"
            className="flex flex-col rounded-3xl border-4 border-white bg-gradient-to-br from-sky-300 via-indigo-300 to-purple-300 p-3 shadow-[0_8px_0_rgba(80,80,200,0.18)]"
          >
            <div className="grid aspect-square place-items-center rounded-2xl bg-white/35 p-3">
              <div className="flex -rotate-6 flex-col items-center gap-1.5">
                {[
                  { n: 1, c: "#EF4444", e: "🍎" },
                  { n: 2, c: "#FACC15", e: "⭐" },
                  { n: 3, c: "#3B82F6", e: "🎈" },
                ].map((row, i) => (
                  <motion.div
                    key={row.n}
                    animate={{ y: [0, -4, 0] }}
                    transition={{
                      repeat: Infinity,
                      duration: 1.6 + i * 0.3,
                      ease: "easeInOut",
                    }}
                    className="flex items-center gap-2"
                  >
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-white/90 text-xl font-extrabold shadow-sm" style={{ color: row.c }}>
                      {row.n}
                    </span>
                    <span className="text-2xl">{row.e}</span>
                  </motion.div>
                ))}
              </div>
            </div>
            <div className="mt-3 flex items-center justify-center gap-1.5">
              <Calculator className="h-5 w-5 text-white" strokeWidth={2.4} />
              <p className="text-lg font-extrabold text-white drop-shadow-md">
                Berhitung
              </p>
            </div>
            <p className="text-center text-xs font-semibold text-white/95">
              Hitung 1 sampai 10
            </p>
          </motion.button>

          {/* Belajar Huruf */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.04, rotate: -1 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => pick("letters")}
            aria-label="Belajar huruf"
            className="flex flex-col rounded-3xl border-4 border-white bg-gradient-to-br from-lime-300 via-emerald-300 to-teal-300 p-3 shadow-[0_8px_0_rgba(20,150,110,0.18)]"
          >
            <div className="grid aspect-square place-items-center rounded-2xl bg-white/35">
              <div className="flex flex-col items-center leading-none">
                <span className="text-4xl font-extrabold sm:text-5xl">
                  <span style={{ color: "#EF4444" }}>A</span>
                  <span className="text-[0.8em]" style={{ color: "#3B82F6" }}>
                    a
                  </span>
                </span>
                <span className="mt-2 text-2xl sm:text-3xl">🍎</span>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-center gap-1.5">
              <BookOpen className="h-5 w-5 text-white" strokeWidth={2.4} />
              <p className="text-lg font-extrabold text-white drop-shadow-md">
                Belajar Huruf
              </p>
            </div>
            <p className="text-center text-xs font-semibold text-white/95">
              Kenalan dengan A sampai Z
            </p>
          </motion.button>

          {/* Membaca Kata */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.04, rotate: 1 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => pick("read")}
            aria-label="Membaca kata"
            className="flex flex-col rounded-3xl border-4 border-white bg-gradient-to-br from-fuchsia-300 via-pink-300 to-rose-300 p-3 shadow-[0_8px_0_rgba(219,39,119,0.18)]"
          >
            <div className="grid aspect-square place-items-center rounded-2xl bg-white/35 p-3">
              <div className="flex flex-col items-center gap-1.5">
                <div className="flex flex-wrap justify-center gap-1">
                  {["A", "P", "E", "L"].map((ch, i) => (
                    <span
                      key={i}
                      className="grid h-5 w-5 place-items-center rounded-md bg-white/90 text-[11px] font-extrabold shadow-sm sm:h-8 sm:w-8 sm:rounded-lg sm:text-base"
                      style={{ color: LETTER_COLORS[i % LETTER_COLORS.length] }}
                    >
                      {ch}
                    </span>
                  ))}
                </div>
                <span className="text-3xl">🍎</span>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-center gap-1.5">
              <Type className="h-5 w-5 text-white" strokeWidth={2.4} />
              <p className="text-lg font-extrabold text-white drop-shadow-md">
                Membaca
              </p>
            </div>
            <p className="text-center text-xs font-semibold text-white/95">
              Susun huruf jadi kata
            </p>
          </motion.button>

          {/* Menyamakan Gambar (drag gambar ke pasangannya) */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.04, rotate: -1 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => pick("match")}
            aria-label="Menyamakan gambar"
            className="flex flex-col rounded-3xl border-4 border-white bg-gradient-to-br from-teal-300 via-cyan-300 to-sky-300 p-3 shadow-[0_8px_0_rgba(13,148,136,0.18)]"
          >
            <div className="relative grid aspect-square place-items-center rounded-2xl bg-white/35 p-3">
              <div className="absolute left-1.5 top-2 grid h-14 w-14 -rotate-6 place-items-center rounded-2xl bg-white/90 text-3xl shadow-sm">
                🐟
              </div>
              <div className="absolute -right-0.5 bottom-1.5 grid h-14 w-14 rotate-6 place-items-center rounded-2xl bg-white/90 text-3xl shadow-sm">
                🐟
                <span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-emerald-400 text-[10px] font-extrabold text-white ring-2 ring-white">
                  ✓
                </span>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-center gap-1.5">
              <Puzzle className="h-5 w-5 text-white" strokeWidth={2.4} />
              <p className="text-lg font-extrabold text-white drop-shadow-md">
                Menyamakan
              </p>
            </div>
            <p className="text-center text-xs font-semibold text-white/95">
              Jodohkan gambar yang sama
            </p>
          </motion.button>

          {/* Susun Kucing (pindahkan kucing sesuai warna) */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.04, rotate: 1 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => pick("cat-sort")}
            aria-label="Susun Kucing"
            className="flex flex-col rounded-3xl border-4 border-white bg-gradient-to-br from-violet-300 via-purple-300 to-fuchsia-300 p-3 shadow-[0_8px_0_rgba(109,40,217,0.18)]"
          >
            <div className="grid aspect-square place-items-center rounded-2xl bg-white/35 p-3">
              <div className="flex h-full w-full items-end justify-center gap-1 rounded-xl bg-[#4C1D95]/15 p-1.5 ring-1 ring-white/50">
                {CAT_SORT_PREVIEW.map((cat) => (
                  <div key={cat.color} className="h-[85%] w-1/3">
                    <CatArt cat={cat} />
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-3 flex items-center justify-center gap-1.5">
              <CatIcon className="h-5 w-5 text-white" strokeWidth={2.4} />
              <p className="text-lg font-extrabold text-white drop-shadow-md">
                Susun Kucing
              </p>
            </div>
            <p className="text-center text-xs font-semibold text-white/95">
              Kumpulkan kucing sewarna
            </p>
          </motion.button>
        </div>

        {/* cek pembaruan via GitHub Releases (opsional, hanya saat online) */}
        <div className="mt-6 flex flex-col items-center gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={onCekUpdate}
            disabled={busy}
            aria-label="Cek pembaruan"
            className="flex items-center gap-2 rounded-full bg-white/80 px-5 py-2 text-sm font-bold text-[#9a8757] shadow-sm ring-1 ring-amber-100 transition-colors hover:bg-white disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${upd.status === "cek" ? "animate-spin" : ""}`}
            />
            Cek pembaruan
            <span className="font-semibold opacity-70">v{APP_CONFIG.version}</span>
          </motion.button>

          {upd.status === "ada" && (
            <div className="flex flex-col items-center gap-2">
              <motion.p
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-sm font-bold text-[#E8590C]"
              >
                ✨ Versi {upd.rilis.versi} tersedia!
              </motion.p>
              <motion.button
                type="button"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => void perbaruiSekarang(upd.rilis)}
                className="rounded-full bg-[#38BDF8] px-6 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_rgba(2,132,199,0.9)]"
              >
                ⬇ Perbarui sekarang
              </motion.button>
            </div>
          )}
          {upd.status === "unduh" && (
            <div className="flex w-56 flex-col items-center gap-1.5">
              <p className="text-sm font-bold text-[#9a8757]">
                Mengunduh… {upd.pct}%
              </p>
              <div className="h-3 w-full overflow-hidden rounded-full bg-amber-100 ring-1 ring-amber-200">
                <motion.div
                  className="h-full rounded-full bg-[#38BDF8]"
                  animate={{ width: `${upd.pct}%` }}
                  transition={{ duration: 0.25 }}
                />
              </div>
            </div>
          )}
          {upd.status === "pasang" && (
            <p className="max-w-xs text-center text-sm font-bold text-[#E8590C]">
              Membuka pemasang… tekan <b>Install</b> di layar HP ya! 👇
            </p>
          )}
          {upd.status === "ok" && (
            <p className="text-sm font-semibold text-[#9a8757]">✓ {upd.msg}</p>
          )}
          {upd.status === "gagal" && (
            <div className="flex flex-col items-center gap-1">
              <p className="max-w-xs text-center text-sm font-semibold text-[#c2843c]">
                {upd.msg}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {upd.apkUrl && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => void Browser.open({ url: upd.apkUrl! })}
                    className="rounded-full bg-[#38BDF8] px-4 py-1.5 text-sm font-extrabold text-white shadow-[0_3px_0_rgba(2,132,199,0.9)] active:translate-y-0.5"
                  >
                    ⬇ Unduh APK
                  </motion.button>
                )}
                {upd.halaman && (
                  <button
                    type="button"
                    onClick={() => void Browser.open({ url: upd.halaman! })}
                    className="text-sm font-bold text-[#0284c7] underline"
                  >
                    halaman rilis
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
        </div>
      </main>
    </div>
  );
}
