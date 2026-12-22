/**
 * Urutan klip suara untuk satu ketukan huruf benar di game Membaca.
 * `index` adalah posisi huruf yang baru diisi (berbasis nol).
 * Nama kata hanya diucapkan pada huruf pertama dan terakhir; huruf terakhir
 * menutup dengan nama kata lalu "Hebat!".
 */
export function readingClips(
  word: string,
  index: number
): [url: string, text: string][] {
  const ch = word.toUpperCase()[index];
  const wordClip: [url: string, text: string] = [
    `/audio/membaca/kata/${word.toLowerCase()}.mp3`,
    word,
  ];
  const clips: [url: string, text: string][] = [];
  if (index === 0) clips.push(wordClip);
  clips.push([`/audio/membaca/huruf/${encodeURIComponent(ch)}.mp3`, ch]);
  if (index === word.length - 1) {
    clips.push(wordClip, ["/audio/berhitung/hebat.mp3", "Hebat!"]);
  }
  return clips;
}
