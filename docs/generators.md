# V3 Visual Generators

Semua generator menggunakan satu registry parameter, scene schema V3, dan evaluator murni dengan waktu eksplisit. Preview dan SVG snapshot menggunakan primitive dan gradient yang sama. Siklus motion dibatasi bilangan bulat untuk menyinkronkan periode.

| Generator | Kontrol utama |
| --- | --- |
| Orbit | jumlah, radius, elips, ukuran, putaran, arah, sudut awal |
| Wave | jumlah, frekuensi, amplitudo, ketebalan, siklus, arah, dua warna |
| Gradient | aurora, mesh, linear, radial, tiga warna, gerak, spread, siklus |
| Particles | jumlah, ukuran, sebaran, siklus, orbit/drift/burst, trail, glow |
| Geometry | rectangle/circle/triangle/hexagon, jumlah, skala, ketebalan, putaran, pulse, sudut |
| Rings | jumlah, radius, ketebalan, siklus, expand/contract |
| Pattern | dots/grid/stripes/hexagon, jarak, ukuran, ketebalan, siklus, arah |
| Light | glow/streak/pulse, jumlah, ukuran, sebaran, siklus, dua warna |

Terdapat 3 preset per generator, 24 total. Template library menampilkan 8 preset per halaman; filter kategori dan pencarian mengurangi jumlah preview aktif. Setiap preset membuat proyek baru independen. Parameter yang tidak berlaku pada suatu tipe tidak ditampilkan (ketebalan dots).

## Batasan

Glow merupakan radial gradient, bukan simulasi bloom fisik. Mesh adalah gabungan radial gradient. Wave menggunakan kurva Bézier, bukan raster. Video rendering, layered composition, custom CSS/SVG import, HUD, typography, infographic dan procedural noise dikerjakan pada tahap berikutnya. Migrasi V1/V2 menambahkan parameter default V3; tampilan proyek lama dapat berbeda karena algoritma visual telah ditingkatkan.
