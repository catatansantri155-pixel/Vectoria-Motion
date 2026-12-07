# V5 Video Rendering

## Setup lokal

1. Instal Node 22.12+ atau 24+, FFmpeg dan ffprobe. Pastikan perintah `ffmpeg -version` dan `ffprobe -version` berhasil.
2. Jalankan `npm ci` dan `npx playwright install chromium`. Linux dapat memerlukan `npx playwright install --with-deps chromium`.
3. Gunakan `npm run dev` atau setelah build `npm run preview`. Akses URL loopback yang ditampilkan. Vite memuat render API lokal.
4. Buka editor, pilih **Render video**, sesuaikan output, lalu mulai render. Jika encoder tidak tersedia, format ditandai tidak tersedia.

Variabel opsional: `FFMPEG_PATH`, `FFPROBE_PATH`, `CHROMIUM_PATH`. Tidak menggunakan layanan berbayar atau upload aset eksternal.

## Pipeline

Snapshot scene → validasi → retime ke durasi/FPS output → evaluator SVG per frame pada `i/fps` → Chromium viewport native dengan DPR 1 → PNG stream → FFmpeg encode → ffprobe hitung seluruh frame → thumbnail → download.

Tidak merekam layar atau melakukan upscale video. Dimensi PNG diteliti sebelum setiap frame dikirim ke encoder. FFmpeg menerima data melalui pipe dengan backpressure, tidak menyimpan seluruh sequence dalam RAM/disk. Output memakai SDR Rec.709, rasio piksel 1:1 dan tanpa audio. Codec MP4 H.264 dan WebM VP9 menggunakan yuv420p; MOV ProRes menggunakan yuv422p10le. Kualitas otomatis mengatur CRF/encoder preset (ProRes profile); target bitrate custom tersedia untuk MP4/WebM, tidak menjamin bitrate aktual konstan.

## Queue

Satu job aktif, maksimal empat job menunggu. Status queued/preparing/rendering/encoding/validating/completed/failed/cancelled. Progress capture dihitung dari jumlah frame nyata. Encode dapat berlangsung bersamaan dengan capture; status encoding mencakup finalisasi file. Cancel menghentikan browser/encoder, retry membuat snapshot job baru dari pengaturan asli.

Output hanya disediakan jika codec, dimensi, FPS, frame count, durasi, pixel format, container, integritas stream dan ukuran lolos ffprobe. Hasil sementara dipertahankan untuk maksimal 6 job selesai terakhir atau 1 jam setelah dibuat (dibersihkan saat operasi queue); unduh segera. Batas 30 menit per job dan ukuran file 3,9 GB. Queue tidak persisten.

## Preset Adobe Stock

Referensi resmi (diperiksa 7 Desember 2026): https://helpx.adobe.com/stock/contributor/submit-your-content/submit-videos/technical-requirements-for-video-submissions.html

Preset Full HD/4K mempertahankan orientasi landscape, portrait atau square dan menggunakan MP4 H.264 dengan durasi minimal 5 detik, maksimal 60 detik. Checklist mengevaluasi resolusi yang terdaftar, format/codec, FPS, durasi dan ukuran hasil. Ini bukan jaminan diterima. Periksa hak komersial, kualitas visual, kebijakan AI dan metadata sebelum upload. Aplikasi tidak mengirim konten ke Adobe Stock.

## Verification

Jalankan `npm run test:render` untuk native Full HD 1920×1080 H.264 5 detik, native UHD 3840×2160 H.264 1 detik, WebM VP9 dan MOV ProRes. Test memeriksa hasil nyata, bukan mock file. GitHub Actions juga menjalankan browser test submit → render → validate → download pada desktop dan mobile.

## Limitasi keamanan / produksi

Render API hanya untuk localhost (validasi IP, host, same-origin). Hanya menerima schema scene dan enum yang tervalidasi, tidak menerima HTML/JS mentah; browser capture memblokir network request. Tidak ada authentication, multi-user isolation, quota per-account, object storage atau distributed worker. Jangan expose API ke internet. Hosting statis hanya menjalankan editor; video render memerlukan runtime lokal/server yang sesuai.
