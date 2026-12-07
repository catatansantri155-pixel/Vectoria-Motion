# Vectoria Motion Studio

Studio motion graphics berbasis web. V1 Foundation dengan React, TypeScript, Vite, SVG, dan Lucide. Pengembangan bertahap; tidak ada deployment produksi sebelum persetujuan pemilik.

## Menjalankan

Node.js 22+ dan npm diperlukan.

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
- Enam template SVG animasi berbasis waktu deterministik.
- Kontrol play/pause, scrub, warna, durasi, intensitas.
- Simpan dan buka ulang proyek melalui localStorage; unduh scene JSON.

## Arsitektur

- `apps/web`: UI dan SVG preview.
- `packages/motion-core`: schema, fungsi phase dan frame, penyimpanan.
- `tests`: unit test.

## Roadmap

1. Foundation (V1): landing, dashboard, motion dasar.
2. Motion core: schema dan timeline lengkap.
3. Visual generators.
4. Editor multi-layer.
5. Video renderer dan validasi file.
6. AI integration.
7. SVG dan seamless loop lanjutan.
8. Batch production.
9. Stock studio.
10. Security dan release hardening.

## Batasan

Belum ada render video, AI, import scene, authentication, lisensi, cloud, undo/redo, ataupun ekspor Adobe Stock. JSON adalah data proyek, bukan video. Data proyek hanya berada pada browser pengguna; menghapus data situs akan menghapus proyek. Render nantinya harus menggunakan model scene yang sama. Model lisensi komersial belum ditentukan.
