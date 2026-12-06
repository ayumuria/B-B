# B&B GAME versi 15
Ekstrak seluruh folder BB-GAME sebelum membuka proyek di editor.

## Coba mode tamu
Dari folder BB-GAME jalankan `python3 -m http.server 8000 --directory dist` (Windows: ganti python3 dengan py). Buka http://localhost:8000 dan pilih Main sebagai tamu setelah prolog. Mode ini cocok untuk mencoba cerita dan tampilan di browser.

## Bangun game lengkap
Jalankan `python3 build.py` dari folder BB-GAME. Hasilnya ada di dist/server/index.js. File ini merupakan Worker yang melayani halaman game dan API. Kode tampilan dan materi ada di dist, aset di dist/art, dan logika server di api.mjs serta governance.mjs.

## Pindah hosting
Gunakan runtime yang mendukung Cloudflare Workers dan D1 atau sesuaikan backend untuk hosting tujuan. Hubungkan database D1 dengan nama binding DB. Untuk database baru, jalankan migrasi SQL di drizzle dari 0000 sampai 0004 secara berurutan, satu kali. Atur secret OWNER_KEY_DIGEST dengan nilai SHA-256 heksadesimal dari kunci panel yang dipilih untuk lingkungan tujuan. Atur kredensial super admin pada lingkungan baru sebelum membuka akses pemain.
File .openai/hosting.json mengacu pada situs asal. Saat membuat situs terpisah, gunakan identitas proyek tujuan.
Untuk memindahkan akun aktif, jawaban siswa dan chat, pindahkan cadangan database lama secara terpisah. Hindari menjalankan migrasi awal pada salinan database yang sudah memiliki skema lengkap. Progres lokal di browser terikat pada alamat situs dan perangkat asal.
