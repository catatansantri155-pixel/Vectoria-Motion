# Vectoria Motion Studio

Studio motion graphics berbasis web. V3 Visual Generators dengan React, TypeScript, Vite, SVG, dan Lucide. Pengembangan bertahap; tidak ada deployment produksi sebelum persetujuan pemilik.

## Menjalankan

Node.js 22.12+ atau 24+ dan npm diperlukan.

```bash
npm ci
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
```

Buka URL lokal yang ditampilkan Vite. Tidak memerlukan API key atau layanan berbayar. Untuk hosting mendatang, konfigurasi fallback SPA diperlukan untuk route /app.

## Fitur tersedia

- Landing page, dashboard, galeri, proyek, pengaturan, editor responsif.
- Delapan generator visual deterministik: Orbit, Wave, Gradient, Particle, Geometry, Rings, Pattern, dan Light.
- 24 preset dengan pencarian, kategori, pagination, live preview, dan parameter yang dapat diedit.
- Kontrol modular per generator, reset default, pilihan mode, warna tambahan, frekuensi, ukuran, rotasi, glow, trail, dan repetisi sesuai jenis generator.
- Timeline berbasis frame: play/pause, scrub, lompat ke frame, dan frame stepping.
- Preset Full HD, 4K, vertikal dan persegi; 24/25/30/50/60 FPS, easing dan random seed.
- Simpan dan buka ulang proyek melalui localStorage; impor/ekspor scene JSON dengan migrasi V1/V2 ke V3.
- Ekspor frame SVG pada dimensi proyek, berdasarkan evaluator yang sama dengan preview.

## Arsitektur

- `apps/web`: UI dan SVG preview.
- `packages/motion-core`: schema V3, frame clock, registry generator dan presets, validasi/migrasi, evaluator modular `renderFrame`, dan serialisasi SVG dari data frame yang sama.
- `tests`: unit test.

## Roadmap

1. Foundation (V1): landing, dashboard, motion dasar.
2. Motion core (V2): scene schema, deterministic playback, frame timeline, import/export.
3. Visual generators (V3): 8 generator, 24 preset, detail parameter, template gallery.
4. Editor multi-layer.
5. Video renderer dan validasi file.
6. AI integration.
7. SVG dan seamless loop lanjutan.
8. Batch production.
9. Stock studio.
10. Security dan release hardening.

## Batasan

Belum ada render video, AI, authentication, lisensi, cloud, undo/redo, ataupun ekspor Adobe Stock. JSON adalah data proyek dan SVG adalah satu frame, bukan video. Preset 4K mengatur dimensi frame SVG, bukan encoding video. Data proyek hanya berada pada browser pengguna; menghapus data situs akan menghapus proyek. Migrasi V1/V2 mempertahankan parameter umum, dengan parameter visual baru dan algoritma yang diperbarui. Mode generator Typography, HUD, Infographic, dan Noise/Texture belum tersedia. Model lisensi komersial belum ditentukan.
