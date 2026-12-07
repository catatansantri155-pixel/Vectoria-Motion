# V4 Professional Editor

Editor menggunakan scene schema V4. Komposisi menyimpan ukuran, FPS, durasi, background dan urutan layer. Layer memiliki generator, parameter visual, warna, intensity, seed, easing, phase offset, transform, opacity, anchor, blend mode, visibility, lock dan keyframes.

## Editing

- Maksimal 12 layer. Urutan paling bawah digambar terlebih dulu; tombol panah mengubah urutan. Klik nama/layer canvas untuk memilih, atau centang beberapa layer untuk grup, hapus dan duplikat.
- Layer terkunci mencegah perubahan properti, hapus, duplikat, reorder dan keyframe, tetapi dapat disembunyikan atau dibuka kunci.
- Transform posisi berbasis persentase komposisi, skala X/Y, rotasi dalam derajat, anchor dan opacity.
- Gunakan HEX, RGB, HSL, native color picker, palette dan recent colors. Eyedropper muncul hanya jika API browser tersedia.
- Canvas zoom/pan, fit, ukuran aktual dalam CSS px, grid, safe area dan layar penuh adalah kontrol tampilan saja; guide tidak ikut diekspor.

## Animation and history

- Maksimal 48 keyframe per layer. Tambah keyframe pada playhead; setelah ada keyframe, edit transform dan warna menyimpan keyframe di frame aktif. Linear, smooth dan hold adalah easing antar keyframe.
- Keyframe dapat dipindahkan, diduplikasi, dihapus dan dinavigasikan melalui marker/nomor frame. Perubahan FPS atau durasi me-retime frame, dengan collision terakhir menang.
- Undo/redo menyimpan 50 langkah di sesi editor. Setelah perubahan, autosave terjadi setelah 650 ms; navigasi keluar editor dan pagehide melakukan flush perubahan. Proyek tetap dapat disimpan manual.
- Proyek tersimpan dibuka di `/app/editor/<project-id>`; reload memulihkan versi terakhir yang tersimpan.

## Rendering

Renderer mengevaluasi setiap layer pada frame deterministik, kemudian menggabungkan primitive SVG dengan grup transformasi, opacity, blend dan gradient ID unik. Preview dan SVG menggunakan frame data yang sama. Hidden layer tidak dievaluasi.

## Known limitations

History tidak persisten setelah reload; localStorage memiliki batas kapasitas perangkat. Grup adalah selection group (bukan nested transform), tidak ada arbitrary vector path editor, shadow/blur filter atau custom Bézier easing. File video tersedia melalui worker V5. Keyframe pada awal/akhir berbeda dapat menimbulkan cut saat loop, sesuai komposisi yang dipilih.
