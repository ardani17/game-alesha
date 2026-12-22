# Changelog

Semua perubahan penting pada Game Alesha. Format mengikuti
[Keep a Changelog](https://keepachangelog.com/id/1.1.0/) dan versi mengikuti
[Semantic Versioning](https://semver.org/lang/id/).

## [1.0.12] - 2026-12-22

### Diubah

- **Membaca**: tiap ketukan huruf benar hanya melafalkan hurufnya, kecuali
  huruf pertama dan terakhir yang juga menyebut nama kata — untuk "Nanas"
  menjadi "Nanas, N", "A", "N", "A", lalu "S, Nanas, Hebat!". Nama kata
  tidak lagi berbunyi otomatis saat ronde dibuka; kartu gambar tetap
  memutarnya saat disentuh bila antrean suara sedang kosong.
- Klip suara per ketukan diantrekan berurutan sehingga ketukan cepat dan
  ketukan kartu saat mengeja tidak saling memotong. Ronde tetap maju
  otomatis paling cepat 4600 ms sejak ketukan terakhir dan setelah antrean
  selesai, menyisakan 750 ms untuk fanfare "Hebat!" yang kini berbunyi
  sesudah pujian.

### Diperbaiki

- Fallback Web Speech API kini ditunggu sampai selesai sebelum klip
  berikutnya diputar; bila klip huruf gagal diputar, huruf tetap diucapkan
  lewat Web Speech (bila tersedia) lalu penutup kata tetap berjalan.
- Mute, "Lagi", dan kembali ke menu menghentikan antrean suara dan timer
  ronde lama secara bersih; mengaktifkan suara kembali tidak melanjutkan
  antrean lama.

## [1.0.11] - 2026-12-14

### Diperbaiki

- Pembaruan di Android kembali mengunduh APK **di dalam aplikasi** lewat
  Filesystem native (tidak terhalang CORS) dengan bilah progres; tautan
  browser hanya menjadi cadangan. Hanya URL rilis HTTPS di domain GitHub
  yang dipakai (pengalihan unduhan ditangani GitHub, dan pemasang Android
  tetap memverifikasi tanda tangan APK), pemeriksaan rilis berhenti setelah
  15 detik, dan tag yang tidak bisa dibandingkan dilaporkan sebagai rilis
  tidak valid — bukan "sudah versi terbaru" atau masalah koneksi.
- APK baru menghapus service worker dan cache WebView yang didaftarkan build
  lama (data gambar di localStorage tetap), sehingga tidak menyajikan aset
  versi lama.
- Status mute kini konsisten antar game (dimulai dari status global), suara
  lafal ikut berhenti saat mute/keluar, dan "Hebat!" tidak lagi berbunyi di
  ronde berikutnya setelah menekan "Lagi".
- Gestur mewarnai memakai pointer capture sehingga goresan tidak macet saat
  jari keluar dari kertas; hasil undo tidak lagi tertimpa pemuatan gambar
  yang terlambat, dan warna dari penyimpanan v1 dimigrasikan ke mesin krayon.
- Menyamakan: pasangan salah kini hanya bergoyang lembut (bunyi undo pada
  jawaban salah dihapus), sesuai janji "tanpa hukuman".
- Membaca: huruf yang salah juga tidak lagi membunyikan nada gagal,
  konsisten dengan "tanpa hukuman" di Menyamakan.
- Berhitung dan Menyamakan memakai satu sumber data benda
  (`src/data/benda.json`), menghapus duplikasi nama/emoji/audio.
- Tanpa `ANDROID_KEYSTORE_BASE64`, rilis gagal alih-alih menerbitkan APK
  debug bertanda tangan berbeda. Job build berjalan read-only, keystore
  hanya dipakai job `sign`, dan APK diverifikasi dengan `apksigner` sebelum
  dipublikasikan.

### Diubah

- Workflow rilis hanya berjalan dari tag `v*` (tanpa dispatch ref bebas),
  memeriksa tag berada di riwayat `main`, dan memakai environment `release`.
  Aktifkan Required reviewers pada environment itu di GitHub agar job signing
  menunggu persetujuan.
- README, SECURITY.md, manifest PWA, dan data TTS diselaraskan dengan fitur
  saat ini (6 game, berhitung 1–10, 87 klip suara).
- Pratinjau lokal memakai `npm start` (`serve`) karena `next start` tidak
  mendukung `output: "export"`; `npm run typecheck` dan `npm test` ikut
  dijalankan sebelum rilis.

## [1.0.10] - 2026-12-13

### Diubah

- Suara kucing di **Susun Kucing** kini rekaman kucing sungguhan
  (`public/audio/kucing/meow-3.mp3`, CC0 dari OpenGameArt), bukan nada
  sintetis. Rekaman dipotong, dibersihkan (highpass 120 Hz + denoise
  ringan), dinormalisasi ke −18 LUFS, dan diberi variasi nada 0.94–1.06
  supaya tidak terdengar berulang. Asal-usul dan lisensi dicatat di
  `public/audio/kucing/CREDITS.md`.
- Meow diunduh saat game dibuka agar ketukan pertama tidak menunggu. Bila
  berkas gagal dimuat, aplikasi kembali ke meow sintetis, dan mematikan suara
  tetap menghentikan meow yang sedang berbunyi.

## [1.0.9] - 2026-12-13

### Ditambahkan

- **Berhitung** sekarang sampai **10**. Ronde pertama tetap naik satu per
  ronde (1→10), lalu jumlah benda diacak antara 2 dan 10. Lafalan baru
  "enam" sampai "sepuluh" (`public/audio/angka/6.mp3`–`10.mp3`) dibuat dengan
  suara yang sama seperti angka 1–5.
- Kartu menu Berhitung berbunyi **Hitung 1 sampai 10**; deskripsi aplikasi
  dan manifest PWA ikut menyebut berhitung 1–10.

### Diubah

- Ronde dengan 6–10 benda memakai tombol lebih kecil dan jarak lebih rapat,
  serta papan yang bisa digulir dan mulai dari atas, supaya semua benda tetap
  terlihat dan bisa disentuh di layar kecil seperti 320×568. Ronde 1–5 tidak
  berubah.

## [1.0.8] - 2026-12-13

### Ditambahkan

- Suara **meong** pendek setiap kali kucing dipilih di **Susun Kucing**,
  menggantikan bunyi klik: nada naik lalu turun lewat saringan vokal, dibuat
  langsung oleh Web Audio tanpa berkas audio baru. Membatalkan pilihan dan
  memindahkan kucing tetap memakai bunyi klik dan "pop", dan memilih kucing
  tetap berfungsi saat suara aplikasi dimatikan.

## [1.0.7] - 2026-12-13

### Diperbaiki

- Perpindahan kucing di **Susun Kucing** sekarang terlihat: kucing bergeser
  dari rak asal ke rak tujuan selama 280 ms dan mendarat tepat di atas kucing
  tujuan sebelum papan diperbarui. Suara "pop" berbunyi saat kucing
  berangkat, sedangkan sorakan tetap menunggu kucing terakhir mendarat.
- Ketukan tambahan saat kucing masih bergerak diabaikan; **Ulangi** dan
  **Menu** saat kucing terbang membatalkan gerakan sehingga langkah lama tidak
  pernah diterapkan ke papan baru.
- Animasi mengikuti `prefers-reduced-motion`: bila gerak dikurangi atau
  browser tidak mendukung animasi, kucing langsung berpindah tanpa gerakan.

## [1.0.6] - 2026-12-13

### Ditambahkan

- Game **Susun Kucing** — pindahkan kucing teratas antar rak sampai tiap rak
  berisi tiga kucing sewarna atau kosong. Tiga level dengan jumlah rak
  bertambah (4, 5, 6), kucing di bawah tumpukan tersembunyi sebagai tanda
  tanya dan tersingkap saat menjadi teratas. Ketuk rak lalu ketuk rak tujuan;
  bunyi ceria saat berhasil, getar suara saat langkah ditolak, confetti saat
  level selesai. Kartu pratinjau ditambahkan ke menu utama.

## [1.0.5] - 2026-12-13

### Diperbarui

- Next.js 16.5.1, React/React DOM 19.3.1, framer-motion 15, recharts 3,
  react-resizable-panels 4, react-day-picker 10, lucide-react 1.91.
- Serwist 9.6.0, Capacitor 9 (core/android/cli 9.2.0, browser 9.0.2,
  filesystem 9.0.0), serta seluruh paket Radix UI ke rilis stabil terbaru.
- Android: compileSdk/targetSdk 37, AGP 9.5.3, Gradle 9.9.4, google-services
  4.6.0, AndroidX/Activity/Fragment/WebKit/SplashScreen ke versi stabil
  terbaru, referensi modul Cordova dihapus (runtime Cordova kini opsional).
- Alur rilis: Node.js 26.15.0, `actions/checkout` v7.0.1,
  `actions/setup-node` v7.2.0, `actions/setup-java` v6.3.0 dan
  `softprops/action-gh-release` v3.0.6 dipin ke SHA commit tag stabil.
- `scripts/generate_tts.py` memakai `edge-tts==7.4.2`.

### Diperbaiki

- 22 alert Dependabot (semuanya dependensi pengembangan): `glob` 14.0.9,
  `minimatch` 11.0.13, `cross-spawn` 7.1.2, `tar` 8.1.8 —
  `npm audit --include=dev` bersih.
- Service worker ditulis ke `out/sw.js` dan worker lama di `public/`
  dikecualikan dari precache, sehingga setiap build memakai worker untuk aset
  build itu sendiri.
- Wrapper UI disesuaikan dengan API baru: recharts 3
  (`TooltipContentProps`), react-resizable-panels 4
  (`Group`/`Panel`/`Separator`), react-day-picker 10 (`month_grid`).

### Berubah

- **minSdk 24 → 26**: Android 7.0/7.1 tidak lagi didukung; aplikasi berjalan
  pada Android 8.0 ke atas.
- `MainActivity` mengaktifkan edge-to-edge sesuai template Capacitor 9;
  plugin lokal `InstallApkPlugin` tetap terdaftar.

### Diketahui

- TypeScript tetap 5.9.3 dan ESLint tetap 9.39.5: `eslint-config-next` masih
  mensyaratkan TypeScript `<6.1.0`, dan plugin ESLint bawaan preset Next belum
  mendukung ESLint 10.

## [1.0.4] - 2026-11-07

### Diperbaiki

- Menu bisa digulir sehingga kartu teratas tidak terpotong di layar kecil.
- Ubin APEL di kartu Membaca tidak lagi meluap keluar kartu.
- Pembaruan aplikasi: tombol `Perbarui sekarang` membuka tautan APK langsung di
  browser karena GitHub membatasi CORS untuk unduhan otomatis.

## [1.0.2] - 2026-11-07

### Ditambahkan

- Game **Yuk Menyamakan!** — 4–5 pasangan gambar per ronde, progress titik
  warna-warni, dan confetti saat semua pasangan ketemu; pasangan benar
  berbunyi ceria dan menyebut nama benda, pasangan salah bergoyang lembut.

### Diubah

- Mode mewarnai krayon pada layar Menggambar: warna dilukis di kanvas, garis
  tepi gambar tetap tajam di atasnya.

## [1.0.1] - 2026-11-07

### Diperbaiki

- Rilis perbaikan setelah versi awal.

## [1.0.0] - 2026-11-07

### Ditambahkan

- Rilis awal: Menggambar, Berhitung, Belajar Huruf, dan Membaca, lengkap
  dengan audio offline, manifest PWA, serta APK Android.
