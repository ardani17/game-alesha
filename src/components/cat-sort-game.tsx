"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Volume2, VolumeX } from "lucide-react";
import { Confetti } from "@/components/confetti";
import { useMuted } from "@/hooks/use-muted";
import {
  clickSound,
  meowSound,
  popSound,
  preloadMeow,
  tadaSound,
  undoSound,
} from "@/lib/sounds";
import {
  LEVEL_COUNT,
  SHELF_CAPACITY,
  isWon,
  moveCat,
  startLevel,
  type Board,
  type Cat,
  type CatColor,
} from "@/lib/cat-sort";

/* --------------------------------- tampilan -------------------------------- */

interface Palette {
  body: string;
  dark: string;
}

const PALETTE: Record<CatColor, Palette> = {
  merah: { body: "#F87171", dark: "#B91C1C" },
  biru: { body: "#60A5FA", dark: "#1D4ED8" },
  hijau: { body: "#4ADE80", dark: "#15803D" },
  kuning: { body: "#FACC15", dark: "#B45309" },
};

/** Siluet netral: tidak membocorkan warna kucing yang masih misteri. */
const HIDDEN: Palette = { body: "#D8D2EC", dark: "#6B5B95" };

const COLOR_NAMES: Record<CatColor, string> = {
  merah: "merah",
  biru: "biru",
  hijau: "hijau",
  kuning: "kuning",
};

/** Tanda dada pembeda warna (bulat, garis, segitiga, bintang). */
function ChestMark({ color }: { color: CatColor }) {
  const common = { fill: "#FFFFFF", stroke: "#3B0764", strokeWidth: 1.6 };
  if (color === "merah") return <circle cx="50" cy="74" r="6" {...common} />;
  if (color === "biru")
    return <rect x="42" y="71" width="16" height="6" rx="3" {...common} />;
  if (color === "hijau")
    return <path d="M50 66 58 80 42 80Z" {...common} />;
  return (
    <path
      d="M50 66 52.2 71.8 58.5 72 53.5 75.9 55.2 82 50 78.4 44.8 82 46.5 75.9 41.5 72 47.8 71.8Z"
      {...common}
    />
  );
}

/** Kucing duduk orisinal: telinga, mata, ekor, plus tanda dada. */
export function CatArt({ cat }: { cat: Cat }) {
  const palette = cat.revealed ? PALETTE[cat.color] : HIDDEN;
  return (
    <svg viewBox="0 0 100 104" className="h-full w-full" aria-hidden="true" focusable="false">
      {/* ekor di belakang badan */}
      <path
        d="M71 92c14-1 20-12 13-23-4-7-12-8-15-2"
        fill="none"
        stroke={palette.dark}
        strokeWidth="9"
        strokeLinecap="round"
      />
      {/* badan */}
      <ellipse cx="50" cy="76" rx="26" ry="23" fill={palette.body} />
      {/* kepala */}
      <circle cx="50" cy="42" r="23" fill={palette.body} />
      {/* telinga */}
      <path d="M31 26 30 9 45 17Z" fill={palette.body} />
      <path d="M69 26 70 9 55 17Z" fill={palette.body} />
      <path d="M34 22 34 14 40 18Z" fill={palette.dark} opacity="0.45" />
      <path d="M66 22 66 14 60 18Z" fill={palette.dark} opacity="0.45" />

      {cat.revealed ? (
        <>
          {/* mata */}
          <ellipse cx="41" cy="41" rx="4.2" ry="5.2" fill="#241B3A" />
          <ellipse cx="59" cy="41" rx="4.2" ry="5.2" fill="#241B3A" />
          <circle cx="42.6" cy="39.4" r="1.5" fill="#FFFFFF" />
          <circle cx="60.6" cy="39.4" r="1.5" fill="#FFFFFF" />
          {/* hidung + mulut */}
          <path d="M47 49 53 49 50 53Z" fill="#241B3A" />
          <path d="M50 53v3" stroke="#241B3A" strokeWidth="1.8" strokeLinecap="round" />
          <ChestMark color={cat.color} />
        </>
      ) : (
        <text
          x="50"
          y="66"
          textAnchor="middle"
          fontSize="36"
          fontWeight="800"
          fill="#4C1D95"
        >
          ?
        </text>
      )}
    </svg>
  );
}

/* ---------------------------------- papan ---------------------------------- */

/** Label rak: isi terlihat dari atas ke bawah; warna tersembunyi tidak disebut. */
function shelfLabel(index: number, shelf: Cat[]): string {
  if (shelf.length === 0) return `Rak ${index + 1}, kosong`;
  const topDown = [...shelf]
    .reverse()
    .map((cat) => (cat.revealed ? COLOR_NAMES[cat.color] : "misteri"));
  return `Rak ${index + 1}, dari atas ${topDown.join(", ")}`;
}

export function CatSortGame({ onExit }: { onExit: () => void }) {
  const [level, setLevel] = useState(1);
  const [board, setBoard] = useState<Board>(() => startLevel(1));
  const [selected, setSelected] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const { muted, toggle: toggleMute } = useMuted();

  /** Pembungkus grid rak: sumber dan tujuan diukur dari sini. */
  const gridRef = useRef<HTMLDivElement>(null);
  /** Animasi perpindahan yang sedang berjalan; kosong berarti papan bebas diketuk. */
  const flightRef = useRef<Animation | null>(null);
  /** Langkah yang menunggu kucing mendarat. */
  const landRef = useRef<(() => void) | null>(null);
  /** Rak yang dinaikkan selama kucing terbang di depan rak lain. */
  const raisedRef = useRef<HTMLElement | null>(null);

  const won = isWon(board);
  const lastLevel = level === LEVEL_COUNT;

  const lowerShelf = useCallback(() => {
    const shelf = raisedRef.current;
    raisedRef.current = null;
    if (!shelf) return;
    shelf.style.position = "";
    shelf.style.zIndex = "";
  }, []);

  /** Bersihkan penerbangan yang berjalan (dipakai saat mendarat/abort). */
  const endFlight = useCallback(() => {
    landRef.current = null;
    const animation = flightRef.current;
    flightRef.current = null;
    if (animation) {
      animation.onfinish = null;
      animation.cancel();
    }
    lowerShelf();
  }, [lowerShelf]);

  // Ulangi/Menu saat kucing terbang tidak boleh mendarat di papan baru.
  useEffect(() => endFlight, [endFlight]);

  // Meow rekaman diunduh sekali di awal agar ketukan pertama langsung bunyi.
  useEffect(() => {
    preloadMeow();
  }, []);

  const reset = (nextLevel: number) => {
    endFlight();
    setLevel(nextLevel);
    setBoard(startLevel(nextLevel));
    setSelected(null);
    setMessage("");
  };

  const tapShelf = (index: number) => {
    if (won || flightRef.current) return;
    const shelf = board[index];

    if (selected === null) {
      // rak kosong tanpa seleksi bukan pilihan apa pun
      if (shelf.length === 0) return;
      meowSound();
      setSelected(index);
      setMessage("");
      return;
    }

    if (selected === index) {
      clickSound();
      setSelected(null);
      setMessage("");
      return;
    }

    if (shelf.length >= SHELF_CAPACITY) {
      undoSound();
      setMessage("Rak penuh.");
      return;
    }

    const from = selected;
    const next = moveCat(board, from, index);
    if (next === board) {
      undoSound();
      setMessage("Pilih rak kosong atau warna yang sama.");
      return;
    }

    popSound();

    const land = (): void => {
      if (landRef.current !== land) return;
      endFlight();
      setBoard(next);
      setSelected(null);
      setMessage("");
      if (isWon(next)) tadaSound();
    };

    const grid = gridRef.current;
    const sourceEl =
      grid?.querySelector<HTMLElement>(`[data-slot="${from}-${board[from].length - 1}"]`) ?? null;
    const targetEl =
      grid?.querySelector<HTMLElement>(`[data-slot="${index}-${board[index].length}"]`) ?? null;
    const sourceRect = sourceEl?.getBoundingClientRect() ?? null;
    const targetRect = targetEl?.getBoundingClientRect() ?? null;
    const reduceMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Tanpa ukuran, tanpa API animasi, atau saat gerak dikurangi: langsung mendarat.
    if (
      !sourceEl ||
      !targetEl ||
      !sourceRect ||
      !targetRect ||
      sourceRect.width === 0 ||
      sourceRect.height === 0 ||
      targetRect.width === 0 ||
      targetRect.height === 0 ||
      typeof sourceEl.animate !== "function" ||
      reduceMotion
    ) {
      landRef.current = land;
      land();
      return;
    }

    const shelfEl = sourceEl.closest<HTMLElement>("button");
    if (shelfEl) {
      raisedRef.current = shelfEl;
      shelfEl.style.position = "relative";
      shelfEl.style.zIndex = "1";
    }

    const dx =
      targetRect.left + targetRect.width / 2 - (sourceRect.left + sourceRect.width / 2);
    const dy = targetRect.top + targetRect.height / 2 - (sourceRect.top + sourceRect.height / 2);
    const animation = sourceEl.animate(
      [
        { transform: "translate(0px, 0px)" },
        { transform: `translate(${dx}px, ${dy}px)` },
      ],
      { duration: 280, easing: "ease-in-out", fill: "forwards" }
    );

    flightRef.current = animation;
    landRef.current = land;
    animation.onfinish = land;
  };

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-[#2E1065] font-sans text-white select-none">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-16 -top-16 h-56 w-56 rounded-full bg-[#6D28D9]/40" />
        <div className="absolute -right-14 top-16 h-44 w-44 rounded-full bg-[#C026D3]/25" />
        <div className="absolute -left-10 bottom-10 h-40 w-40 rounded-full bg-[#7C3AED]/30" />
      </div>

      <header className="relative flex items-center gap-2 px-4 pt-5 sm:pt-6">
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            clickSound();
            onExit();
          }}
          className="shrink-0 rounded-full bg-white/15 px-4 py-2 text-sm font-extrabold text-white ring-1 ring-white/30 transition-colors hover:bg-white/25"
        >
          Menu
        </motion.button>

        <div className="min-w-0 flex-1 text-center">
          <h1 className="truncate text-2xl font-extrabold tracking-tight sm:text-3xl">
            Susun Kucing
          </h1>
          <p className="mt-0.5 text-xs font-bold text-[#DDD6FE] sm:text-sm">Level {level}</p>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            clickSound();
            reset(level);
          }}
          className="shrink-0 rounded-full bg-white/15 px-4 py-2 text-sm font-extrabold text-white ring-1 ring-white/30 transition-colors hover:bg-white/25"
        >
          Ulangi
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={toggleMute}
          aria-label={muted ? "Nyalakan suara" : "Matikan suara"}
          title={muted ? "Nyalakan suara" : "Matikan suara"}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/15 text-white ring-1 ring-white/30 transition-colors hover:bg-white/25"
        >
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </motion.button>
      </header>

      <p className="relative mx-auto mt-2 max-w-md px-4 text-center text-xs font-semibold text-[#DDD6FE] sm:text-sm">
        Ketuk satu rak, lalu ketuk rak kosong atau kucing dengan warna yang sama.
      </p>

      <p
        role="status"
        aria-live="polite"
        className="relative mx-auto min-h-5 px-4 text-center text-sm font-extrabold text-[#FDE68A]"
      >
        {message}
      </p>

      <main className="relative flex min-h-0 w-full flex-1 flex-col overflow-y-auto px-3 pb-8 sm:px-4">
        <div className="my-auto flex w-full flex-col">
          <div
            ref={gridRef}
            className="mx-auto grid w-full max-w-md grid-cols-3 gap-2 sm:gap-3"
          >
            {board.map((shelf, index) => {
              const isSelected = selected === index;
              return (
                <motion.button
                  key={index}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => tapShelf(index)}
                  disabled={won}
                  aria-pressed={isSelected}
                  aria-label={shelfLabel(index, shelf)}
                  className={`flex touch-manipulation flex-col rounded-2xl bg-white/10 p-1.5 pb-1 ring-2 transition-colors disabled:opacity-70 sm:p-2 ${
                    isSelected
                      ? "ring-4 ring-[#FDE047]"
                      : "ring-white/25 hover:bg-white/15"
                  } ${index === board.length - 1 && board.length % 3 === 1 ? "col-start-2" : ""}`}
                >
                  {/* baki: tiga slot vertikal, terisi dari bawah */}
                  <div className="flex h-[8.25rem] flex-col-reverse gap-0.5 rounded-xl bg-[#1E0A46]/40 px-1.5 py-1 ring-1 ring-white/20 sm:h-[9.5rem]">
                    {Array.from({ length: SHELF_CAPACITY }, (_, slot) => {
                      const cat = shelf[slot];
                      return (
                        <div
                          key={slot}
                          data-slot={`${index}-${slot}`}
                          className="flex min-h-0 flex-1 items-center justify-center"
                        >
                          {cat && <CatArt cat={cat} />}
                        </div>
                      );
                    })}
                  </div>
                  <span className="mt-1 text-center text-[10px] font-bold text-[#DDD6FE] sm:text-xs">
                    Rak {index + 1}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </main>

      {won && (
        <>
          <Confetti />
          <motion.div
            initial={{ scale: 0.4, opacity: 0, y: 30 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 22 }}
            className="fixed inset-x-0 bottom-8 z-[61] mx-auto w-fit rounded-[2rem] border-4 border-[#FDE047] bg-white px-8 py-6 text-center shadow-2xl"
          >
            <p className="text-xl font-extrabold text-[#6D28D9]">
              Semua kucing sudah berkumpul!
            </p>
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                clickSound();
                reset(lastLevel ? 1 : level + 1);
              }}
              className="mt-4 rounded-full bg-[#7C3AED] px-6 py-2.5 text-lg font-extrabold text-white shadow-[0_5px_0_rgba(76,29,149,0.9)] active:translate-y-0.5"
            >
              {lastLevel ? "Main lagi" : "Level berikutnya"}
            </motion.button>
          </motion.div>
        </>
      )}
    </div>
  );
}
