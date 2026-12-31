# Kejutan tahun baru

Halaman statis, dibuka lewat GitHub Pages. Foto dan surat ada di `isi.js` dalam keadaan terkunci (AES-GCM, kuncinya dari PIN).

Mengubah foto atau surat:

1. `node kunci.mjs buka <PIN>` membuat folder `isi/` berisi foto dan `isi.json` (teks surat dan keterangan foto).
2. Ubah isinya.
3. `node kunci.mjs kunci <PIN>` membuat ulang `isi.js`.

Folder `isi/` jangan diunggah, sudah ada di `.gitignore`. Mengganti lagu: timpa `lagu.mp3`.
