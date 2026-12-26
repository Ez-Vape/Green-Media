# Green Media Kasir

Aplikasi kasir berbasis web untuk toko fotocopy, print, dan foto. Bisa dipasang di HP.

## Fitur
- **Kasir:** fotocopy dan print (A4/F4; 1 sisi, bolak-balik, campur HP + warna), pas foto, cetak foto, ketik ulang
- Harga grosir dan paket dihitung otomatis
- Uang dibayar, kembalian, DP, dan tombol pembulatan Rp 500
- Nota SVG, PNG, JPG, WebP, atau PDF, bisa dikirim lewat WhatsApp
- **Pricelist:** pencarian dan bagikan sebagai gambar
- **Pengaturan:** data toko, ubah harga, cadangkan dan pulihkan harga

- Hitung harga print dari file PDF atau gambar (bisa offline, memakai PDF.js berlisensi Apache-2.0)

## Berkas
`index.html`, `sw.js`, `manifest.json`, `icon-192.png`, `icon-512.png`, `README.md`

Semua berada di folder utama repository.

## Online lewat GitHub Pages
1. Buat repository **public**.
2. **Add file > Upload files**, unggah semua berkas, lalu **Commit changes**.
3. **Settings > Pages > Deploy from a branch**, pilih `main` dan `/ (root)`, lalu **Save**.
4. Tunggu beberapa menit, lalu buka `https://USERNAME.github.io/NAMA-REPOSITORY/`.

## Pasang di HP
Buka alamatnya di Chrome, ketuk menu, lalu **Instal aplikasi** atau **Tambahkan ke layar utama**.

## Pembulatan
Hanya berlaku jika tombol ditekan. Sisa di atas kelipatan Rp 500: Rp 50-200 dibulatkan turun, Rp 250-450 naik. Total di bawah Rp 500 tidak dibulatkan.

## Catatan
- Harga dan data toko yang diubah tersimpan di browser perangkat itu saja. Cadangkan harga secara berkala.
- Repository public berarti nomor telepon dan alamat toko di dalam berkas bisa dilihat orang lain.
