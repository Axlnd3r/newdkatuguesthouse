# New D'Katu Guest House

Landing page statis untuk New D'Katu Guest House, Salatiga.

- `index.html` — beranda (pembuka animasi, ruangan, highlight)
- `informasi.html` — lokasi, fasilitas, ulasan
- `kontak.html` — kontak & pemesanan
- `assets/` — CSS & JavaScript
- `img/` — foto

Netlify menerbitkan situs statis dari branch `main`. Untuk mencobanya di komputer, jalankan `python -m http.server` di folder repo dan buka `http://localhost:8000`.

## Edit situs

Buka [Pages CMS](https://app.pagescms.org/) dengan akun GitHub pengelola atau email yang diundang, pilih proyek **newdkatuguesthouse**, lalu buka salah satu menu berikut.

- **Highlight** untuk menambah foto, mengisi judul, dan mengubah urutan.
- **Galeri Ruangan** untuk membuka ruangan dan mengelola fotonya. Foto pertama menjadi sampul kartu.
- **Kontak** untuk memperbarui WhatsApp, email, dan tautan Airbnb. WhatsApp memakai kode negara, misalnya `+62` untuk Indonesia.

Klik **Save** setelah mengubah konten. Edit pada branch `main` memicu publikasi di Netlify. Saat hendak menghapus berkas dari **Foto Galeri**, lepaskan dulu foto tersebut dari daftar ruangan dan Highlight yang memakainya.

Konfigurasi editor ada di `.pages.yml`, data publik di `content/`, dan foto yang bisa dipilih di `img/galeri/`. Foto sampul muka dan gambar animasi ada di luar pustaka editor.
