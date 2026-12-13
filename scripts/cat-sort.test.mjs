import test from "node:test";
import assert from "node:assert/strict";
import { isWon, moveCat, startLevel, SHELF_CAPACITY } from "../src/lib/cat-sort.ts";

const cat = (color, revealed = true) => ({ color, revealed });

/** @param {number} level @returns {string[][]} warna tiap rak dari bawah ke atas */
const colors = (board) => board.map((shelf) => shelf.map((c) => c.color));

const totalCats = (board) => board.reduce((n, shelf) => n + shelf.length, 0);

/** Jalankan urutan langkah 1-based; setiap langkah harus diterima. */
function play(board, steps) {
  let current = board;
  steps.forEach(([from, to], i) => {
    const next = moveCat(current, from - 1, to - 1);
    assert.notEqual(next, current, `langkah ${i + 1}: ${from}→${to} ditolak`);
    const source = next[from - 1];
    if (source.length > 0) {
      assert.equal(source[source.length - 1].revealed, true, `langkah ${i + 1}: puncak asal belum tersingkap`);
    }
    current = next;
  });
  return current;
}

test("papan awal 1–3: hanya kucing teratas yang tersingkap", () => {
  for (const level of [1, 2, 3]) {
    const board = startLevel(level);
    assert.equal(board.length, [4, 5, 6][level - 1], `level ${level}: jumlah rak`);
    assert.equal(board.flat().length, SHELF_CAPACITY * [2, 3, 4][level - 1]);
    for (const shelf of board) {
      assert.ok(shelf.length >= 1 && shelf.length <= SHELF_CAPACITY, `level ${level}: rak terisi`);
      shelf.forEach((c, i) => {
        assert.equal(c.revealed, i === shelf.length - 1, `level ${level}: tersingkap hanya puncak`);
      });
    }
    assert.equal(isWon(board), false);
  }
});

test("langkah tidak sah mengembalikan papan lama tanpa mengubahnya", () => {
  const board = [
    [cat("merah"), cat("merah"), cat("merah")],
    [cat("biru")],
    [cat("hijau"), cat("hijau")],
    [],
  ];
  const snapshot = JSON.stringify(board);

  assert.equal(moveCat(board, 1, 0), board, "tujuan penuh");
  assert.equal(moveCat(board, 2, 1), board, "warna tujuan tidak cocok walau masih ada ruang");
  assert.equal(moveCat(board, 3, 0), board, "sumber kosong");
  assert.equal(moveCat(board, 1, 1), board, "rak asal sama dengan tujuan");
  assert.equal(JSON.stringify(board), snapshot, "papan masukan utuh");
});

test("satu langkah sah: satu kucing pindah, puncak baru tersingkap, masukan utuh", () => {
  const board = startLevel(1);
  const before = JSON.stringify(board);
  const next = moveCat(board, 0, 2);

  assert.notEqual(next, board);
  assert.deepEqual(colors(next), [
    ["merah"],
    ["biru", "merah"],
    ["biru", "biru"],
    ["merah"],
  ]);
  assert.equal(totalCats(next), totalCats(board), "tidak ada kucing hilang");
  assert.equal(next[0][next[0].length - 1].revealed, true, "puncak baru asal tersingkap");
  assert.equal(next[2][1].revealed, true, "kucing yang dipindah terlihat");
  assert.equal(next[2][1].color, "biru", "kucing pindahan berwarna biru");
  assert.equal(JSON.stringify(board), before, "papan masukan tidak berubah");
});

test("kucing yang sudah terlihat tetap terlihat walau tertimbun lalu tersingkap lagi", () => {
  const board = [
    [cat("merah"), cat("biru")],
    [cat("biru")],
    [],
  ];
  const stacked = moveCat(board, 1, 0);
  assert.notEqual(stacked, board);
  assert.deepEqual(colors(stacked), [["merah", "biru", "biru"], [], []]);
  assert.equal(stacked[0][0].revealed, true, "kucing di bawah tidak ditutup kembali");

  const emptied = moveCat(moveCat(stacked, 0, 2), 0, 2);
  assert.deepEqual(colors(emptied), [["merah"], [], ["biru", "biru"]]);
  assert.equal(emptied[0][0].revealed, true, "kucing yang pernah terlihat tetap terbuka");
});

test("level 1 selesai: 1→3, 2→4, 1→4, 2→3", () => {
  const steps = [
    [1, 3],
    [2, 4],
    [1, 4],
    [2, 3],
  ];
  let board = startLevel(1);
  steps.slice(0, -1).forEach(([from, to]) => {
    board = play(board, [[from, to]]);
    assert.equal(isWon(board), false, `menang terlalu awal setelah ${from}→${to}`);
  });
  board = play(board, [steps[steps.length - 1]]);
  assert.deepEqual(colors(board), [[], [], ["biru", "biru", "biru"], ["merah", "merah", "merah"]]);
  assert.equal(isWon(board), true);
});

test("level 2 selesai: 1→5, 3→1, 4→1, 2→3, 5→2 ×2", () => {
  const steps = [
    [1, 5],
    [3, 1],
    [4, 1],
    [2, 3],
    [5, 2],
    [5, 2],
  ];
  let board = startLevel(2);
  for (const step of steps.slice(0, -1)) {
    board = play(board, [step]);
    assert.equal(isWon(board), false, `menang terlalu awal setelah ${step[0]}→${step[1]}`);
  }
  board = play(board, [steps[steps.length - 1]]);
  assert.deepEqual(colors(board), [
    ["merah", "merah", "merah"],
    ["biru", "biru", "biru"],
    ["hijau", "hijau", "hijau"],
    [],
    [],
  ]);
  assert.equal(isWon(board), true);
});

test("level 3 selesai: 1→5, 4→1 ×2, 3→4 ×2, 2→3, 6→3, 5→2 ×2", () => {
  const steps = [
    [1, 5],
    [4, 1],
    [4, 1],
    [3, 4],
    [3, 4],
    [2, 3],
    [6, 3],
    [5, 2],
    [5, 2],
  ];
  let board = startLevel(3);
  for (const step of steps.slice(0, -1)) {
    board = play(board, [step]);
    assert.equal(isWon(board), false, `menang terlalu awal setelah ${step[0]}→${step[1]}`);
  }
  board = play(board, [steps[steps.length - 1]]);
  assert.deepEqual(colors(board), [
    ["merah", "merah", "merah"],
    ["biru", "biru", "biru"],
    ["hijau", "hijau", "hijau"],
    ["kuning", "kuning", "kuning"],
    [],
    [],
  ]);
  assert.equal(isWon(board), true);
});
