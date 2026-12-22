import test from "node:test";
import assert from "node:assert/strict";
import { readingClips } from "../src/lib/reading-voice.ts";

const letter = (ch) => `/audio/membaca/huruf/${ch}.mp3`;
const wordClip = (name) => `/audio/membaca/kata/${name.toLowerCase()}.mp3`;

test("Nanas: tiap ketukan mengucapkan hurufnya; nama hanya di awal dan akhir", () => {
  assert.deepEqual(readingClips("Nanas", 0), [
    [wordClip("Nanas"), "Nanas"],
    [letter("N"), "N"],
  ]);
  assert.deepEqual(readingClips("Nanas", 1), [[letter("A"), "A"]]);
  // N kedua tidak mengulang nama kata
  assert.deepEqual(readingClips("Nanas", 2), [[letter("N"), "N"]]);
  assert.deepEqual(readingClips("Nanas", 3), [[letter("A"), "A"]]);
  assert.deepEqual(readingClips("Nanas", 4), [
    [letter("S"), "S"],
    [wordClip("Nanas"), "Nanas"],
    ["/audio/berhitung/hebat.mp3", "Hebat!"],
  ]);
});

test("Bola: nama kata mengikuti kata ronde, bukan nilai tetap", () => {
  assert.deepEqual(readingClips("Bola", 0), [
    [wordClip("Bola"), "Bola"],
    [letter("B"), "B"],
  ]);
  assert.deepEqual(readingClips("Bola", 1), [[letter("O"), "O"]]);
  assert.deepEqual(readingClips("Bola", 2), [[letter("L"), "L"]]);
  assert.deepEqual(readingClips("Bola", 3), [
    [letter("A"), "A"],
    [wordClip("Bola"), "Bola"],
    ["/audio/berhitung/hebat.mp3", "Hebat!"],
  ]);
});
