// Aturan permainan "Susun Kucing": pindahkan kucing teratas antar rak sampai
// setiap rak kosong atau berisi tiga kucing sewarna.

export type CatColor = "merah" | "biru" | "hijau" | "kuning";

export interface Cat {
  color: CatColor;
  /** Kucing baru terlihat setelah menjadi teratas di raknya. */
  revealed: boolean;
}

/** Tiap rak: indeks 0 = dasar, elemen terakhir = kucing teratas. */
export type Board = Cat[][];

export const SHELF_CAPACITY = 3;

/**
 * Isi rak dari bawah ke atas. Setiap rak sudah berisi kucing saat level
 * dimulai; tidak ada rak kosong awal.
 */
const LEVEL_SHELVES: readonly (readonly (readonly CatColor[])[])[] = [
  [["merah", "biru"], ["biru", "merah"], ["biru"], ["merah"]],
  [["merah", "biru"], ["biru", "hijau"], ["hijau", "hijau", "merah"], ["merah"], ["biru"]],
  [["merah", "biru"], ["biru", "hijau"], ["hijau", "kuning", "kuning"], ["kuning", "merah", "merah"], ["biru"], ["hijau"]],
];

export const LEVEL_COUNT = LEVEL_SHELVES.length;

/** Papan awal level 1–3: semua rak terisi, hanya kucing teratas tiap rak yang tersingkap. */
export function startLevel(level: number): Board {
  return LEVEL_SHELVES[level - 1].map((colors) =>
    colors.map((color, i) => ({
      color,
      revealed: i === colors.length - 1,
    }))
  );
}

/**
 * Pindahkan kucing teratas `from` ke atas `to`.
 * Langkah tidak sah mengembalikan papan yang sama tanpa perubahan.
 */
export function moveCat(board: Board, from: number, to: number): Board {
  if (from === to) return board;

  const source = board[from];
  const cat = source[source.length - 1];
  if (!cat) return board;

  const target = board[to];
  if (target.length >= SHELF_CAPACITY) return board;
  const targetTop = target[target.length - 1];
  if (targetTop && targetTop.color !== cat.color) return board;

  const next = board.map((shelf) => [...shelf]);
  const nextSource = next[from];
  nextSource.pop();
  // kucing yang bergerak selalu terlihat; kucing yang pernah terlihat
  // tidak pernah ditutup kembali
  next[to].push({ color: cat.color, revealed: true });

  const newTop = nextSource[nextSource.length - 1];
  if (newTop && !newTop.revealed) {
    nextSource[nextSource.length - 1] = { ...newTop, revealed: true };
  }
  return next;
}

/** Menang bila setiap rak kosong atau penuh tiga kucing satu warna. */
export function isWon(board: Board): boolean {
  return board.every((shelf) => {
    if (shelf.length === 0) return true;
    if (shelf.length !== SHELF_CAPACITY) return false;
    return shelf.every((cat) => cat.color === shelf[0].color);
  });
}
