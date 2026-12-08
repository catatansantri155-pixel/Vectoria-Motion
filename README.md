# Vectoria Motion Studio

Studio motion graphics berbasis web dengan React, Vite, SVG, Chromium dan FFmpeg. Rilis lokal 1.0.1 mencakup Stock Studio dan administrasi lisensi lokal.

## Menjalankan

Node.js 22.12+ atau 24+ dan npm diperlukan.

```bash
npm ci
npx playwright install chromium
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
```

Buka URL lokal yang ditampilkan Vite. Video rendering memerlukan FFmpeg dan ffprobe pada PATH (atau set `FFMPEG_PATH` dan `FFPROBE_PATH`), serta Chromium yang dapat dijalankan. Linux mungkin memerlukan `npx playwright install --with-deps chromium`. Untuk hasil build, jalankan `npm run build` lalu `npm run preview`. Kedua mode memuat worker lokal; static hosting saja tidak dapat mengenkode video. Tidak memerlukan API key atau layanan berbayar.

## Fitur tersedia

- Landing page, dashboard, galeri, proyek, pengaturan, editor responsif.
- Delapan generator visual deterministik: Orbit, Wave, Gradient, Particle, Geometry, Rings, Pattern, dan Light.
- 24 preset dengan pencarian, kategori, pagination, live preview, dan parameter yang dapat diedit.
- Kontrol modular per generator, reset default, pilihan mode, warna tambahan, frekuensi, ukuran, rotasi, glow, trail, dan repetisi sesuai jenis generator.
- Komposisi hingga 12 layer generator: tambah, hapus, duplikat, hide, lock, reorder, multi-select dan grup seleksi.
- Transformasi layer, anchor, opacity, phase offset dan blend mode; color picker, HEX/RGB/HSL, palette, recent colors dan eyedropper pada browser yang mendukung.
- Keyframe transformasi dan warna, interpolasi linear/smooth/hold, pindah/duplikat/hapus, timeline zoom dan frame snapping.
- Canvas zoom, pan, fit, ukuran aktual, grid/safe guide dan layar penuh; undo/redo 50 langkah dan autosave lokal.
- Timeline berbasis frame: play/pause, scrub, lompat ke frame, dan frame stepping.
- Preset Full HD, 4K, vertikal dan persegi; 24/25/30/50/60 FPS, easing dan random seed.
- Simpan dan buka ulang proyek melalui localStorage; impor/ekspor scene JSON dengan migrasi V1/V2/V3 ke V4.
- Ekspor frame SVG pada dimensi proyek, berdasarkan evaluator yang sama dengan preview.
- Render video asli melalui frame deterministik, Chromium capture, FFmpeg encoding dan ffprobe validation. MP4/H.264, WebM/VP9 dan MOV/ProRes tergantung encoder lokal.
- Resolusi HD, Full HD, QHD, 4K UHD/DCI, vertical, square dan custom hingga 4096 px per sisi dengan batas 4096×2304 piksel; FPS 24/25/30/50/60, durasi 1–60 detik.
- Antrean lokal, progres frame, cancel, retry, thumbnail, download, metadata dan preset teknis Adobe Stock.
- Text-to-motion lokal, palet referensi raster, refinement, variasi dan integrasi OpenAI opsional. Lihat [panduan V6](docs/generation.md).
- SVG importer sederhana, path draw/morph, repeat/ping-pong, dan analisis batas loop. Lihat [panduan V7](docs/svg-loop.md).
- Batch variants, selective preview/render, similarity analysis, grouped queue and ZIP64 export. Lihat [panduan V8](docs/batch.md).
- Stock Creator Studio: generator metadata & saran keyword deterministik lokal, validasi metadata ala Adobe Stock, quality check gabungan (resolusi, durasi, loop, kemiripan, layer, metadata) dengan skor dan grade, serta asset tracker lokal dengan alur status draft → rendered → qc-passed → submitted → approved/rejected dan impor/ekspor JSON. Lihat [panduan V9](docs/stock.md).
- Administrasi lokal melalui login, penerbitan dan pencabutan lisensi, serta validasi entitlement pada worker ketika mode lisensi diaktifkan. Lihat [panduan rilis](docs/release.md).

## Arsitektur

- `apps/web`: UI dan SVG preview.
- `packages/motion-core`: schema V4, layer dan keyframe, frame clock, registry generator dan presets, validasi/migrasi, evaluator modular `renderFrame`, serialisasi SVG dari data frame yang sama, serta modul batch (V8), stock (V9), security dan license (V10).
- `tests`: unit test.
- `packages/rendering`: validasi preset dan konfigurasi output; `workers/video-renderer`: local queue, controlled browser, FFmpeg encoder, ffprobe validator dan HTTP API.
- `render-checks`: pengujian video sungguhan. Jalankan `npm run test:render` pada environment yang memiliki Chromium dan FFmpeg.

## Roadmap

1. Foundation (V1): landing, dashboard, motion dasar.
2. Motion core (V2): scene schema, deterministic playback, frame timeline, import/export.
3. Visual generators (V3): 8 generator, 24 preset, detail parameter, template gallery.
4. Editor multi-layer (V4): properties, keyframes, canvas, history, autosave.
5. Video renderer (V5): frame capture, FFmpeg, queue, export, validation dan quality presets.
6. AI integration (V6): structured generation, local fallback, reference palette and refinement.
7. SVG dan seamless loop (V7): validated shape import, path draw/morph and loop analysis.
8. Batch production (V8): variations, selective queue, similarity checks and ZIP.
9. Stock studio (V9): metadata, keyword, quality check dan asset tracker. ✅
10. Security dan release hardening (V10): sanitasi impor, header dan rate limit worker, lisensi lokal, serta dashboard admin.

Implementasi V1–V10 tersedia untuk penggunaan lokal. Persyaratan produksi komersial tercantum dalam panduan rilis.

## Batasan

AI opsional menggunakan API key operator. Stock Studio menyiapkan CSV, QC dan tracker tanpa pengiriman otomatis. Worker render memerlukan Chromium dan FFmpeg serta berjalan di localhost. Proyek dan katalog disimpan di browser, sedangkan lisensi dikelola di registri server. Deployment komersial membutuhkan infrastruktur dan peninjauan keamanan terpisah.
