# Raise Your Love

Animasi web layar penuh bergaya **pixel art / 4×4 ordered Bayer dithering** tentang tangan-tangan monokrom yang perlahan terbentuk dari bawah kegelapan lalu saling tarik-tarikan meraih sekuntum **bunga pixel merah crimson** yang bercahaya di atasnya — lengkap dengan teks puitis di sisi kiri, subtitle lirik karaoke sinkron di sisi kanan, efek kursor meteor & ledakan kembang api pixel, serta *soundtrack* default (`music.mp3`) yang reaktif terhadap cahaya bunga dan intensitas gerakan.

> *"i cant raise your love"*  
> *"but, i never give up to love u"*

### Fitur Utama
- **Animasi bangun perlahan (`0% → 100%`):** pixel tangan naik dan menyusun diri dari bawah ke atas dalam durasi dasar **15 detik** (selaras dengan intro piano `0:00 – 0:14`).
- **Loop tarik-tarikan tangan:** setelah terbentuk, tiap tangan bergerak kontinu dalam siklus **6,2 detik** — tangan utama menjulur mendekati tangkai bunga lalu ditarik turun oleh cengkeraman di pergelangannya, sementara tangan kanan, kiri, dan bawah bergantian menerjang naik (lebih intens saat *chorus*).
- **Bunga pixel merah crimson (default):** dirender secara prosedural dengan *Bayer dithering* yang menyatu dengan tekstur tangan, berdenyut lembut mengikuti energi audio (opsi tema lain: `Mono` dan `Ivory`).
- **Teks puitis & karaoke lirik real-time:** kedua baris pesan tampil bertumpuk di sisi **kiri**, sedangkan **64 baris lirik** `music.mp3` berjalan sinkron di sisi **kanan** dengan sapuan menyala per kata dan baris sebelumnya otomatis pudar menghilang.
- **Kursor meteor & kembang api besar:** tahan klik kiri dan geser untuk menarik garis meteor penuh percikan api pixel; lepas klik kiri untuk memicu ledakan kembang api pixel besar lengkap dengan dua cincin titik dan letupan akhir (*crackle*).
- **Full-window mulus & kustomisasi cepat:** mendukung **2 scene** bawaan, mode layar penuh (`F`), ganti lagu atau unggah gambar sendiri (tombol bar bawah maupun *drag-and-drop*).

---

## Gambaran Saat Dijalankan di Web

Ketika halaman dibuka, layar browser langsung berubah menjadi kanvas hitam pekat penuh (`100% × 100%`) dengan taburan bintang dan debu pixel halus dari tepi kiri sampai tepi kanan:

![Preview Scene I - Raise Your Love](assets/preview-scene1.png)

### Alur Animasi
1. **Awal (`0%`) — Bunga merah menunggu di kegelapan**  
   Di bagian atas tengah layar, sekuntum bunga lotus pixel berwarna **merah crimson** bergaya *4×4 ordered Bayer dithering* sudah melayang dengan aura cahaya merah lembut, tangkai hijau-abu redup, bergoyang pelan, mekar-menguncup, memancarkan sinar titik vertikal, dan menjatuhkan serbuk pixel kecil ke bawah.
2. **Mulai naik (`~1% – 55%`) — Tangan bawah perlahan terbentuk**  
   Butiran-butiran pixel mulai naik perlahan dari sisi bawah layar dan menyusun siluet tangan bagian bawah satu per satu. Saat progres melewati `22%`, baris pertama teks puitis di sisi **kiri** perlahan muncul (*fade-in*):
   > `i cant raise your love`
3. **Menanjak (`~55% – 99%`) — Lengan & telapak menjulur ke atas**  
   Tangan di sekitar lengan ikut terbentuk, diikuti lengan utama yang naik perlahan ke tengah menuju bunga. Saat progres melewati `56%`, baris kedua langsung menyusul di bawahnya pada sisi **kiri**:
   > `but, i never give up to love u`
4. **Selesai & karaoke lirik berjalan (`100%` / `0:15+`)**  
   Seluruh siluet tangan selesai tersusun (durasi dasar **15 detik** pada kecepatan `1.0×`, pas dengan intro piano `0:00 – 0:14`). Saat vokal `music.mp3` masuk di sisi **kanan**, subtitle lirik muncul sinkron secara real-time ala karaoke — setiap kata menyala terang perlahan dari kiri ke kanan mengikuti nyanyian, dan baris sebelumnya otomatis memudar menghilang. Sementara itu, semua tangan terus bergerak dalam **loop tarik-tarikan tanpa henti** — tangan utama menjulur tinggi mendekati bunga lalu ditarik turun lagi oleh cengkeraman tangan di pergelangannya, sementara tangan kanan, kiri, dan bawah bergantian menerjang naik (makin intens saat energi lagu meningkat).

![Tahapan Animasi 0 sampai 100 persen](assets/preview-progression.png)

### Pilihan Scene II
Selain **Scene I** (*telapak terbuka*), tersedia **Scene II** lewat tombol di bar bawah (atau tekan `2`). Pada layar lebar, tepi tangan samping otomatis memudar mengikuti pola titik Bayer agar menyatu mulus dengan latar hitam tanpa garis potongan kotak:

![Preview Scene II - Raise Your Love](assets/preview-scene2.png)

### Responsif di Layar Kecil / HP
Pada lebar layar `≤ 920px`, subtitle karaoke aktif dan kedua baris teks puitis di kiri otomatis tersusun rapi di bagian bawah di atas bar kontrol supaya tidak menumpuk di atas siluet tangan maupun bunga.

---

## Kontrol & Pintasan Keyboard

Arahkan kursor ke bawah layar (atau ketuk layar) untuk menampilkan bar kontrol secara jelas:

| Kontrol | Tombol Keyboard | Fungsi |
| :--- | :---: | :--- |
| **Scene I / Scene II** | `1` / `2` | Berpindah antara dua siluet tangan pixel |
| **Play / Pause** | `Spasi` | Menjeda atau melanjutkan animasi |
| **Replay** | `R` | Mengulang animasi tangan & kemunculan teks dari awal (`0%`) |
| **Loop** | `L` | Melarutkan tangan ke atas lalu memutar ulang secara otomatis |
| **Speed (`1.0×`)** | — | Mengganti kecepatan animasi (`0.65×`, `1.0×`, `1.75×`) |
| **Tint (`Red`)** | — | Mengganti nuansa warna bunga, aura, serbuk, & meteor (`Red`, `Mono`, `Ivory`) |
| **Musik** | `M` | Menyalakan atau menjeda lagu default (`music.mp3`) |
| **Lagu** | — | Memilih sementara file audio lain dari perangkat (`.mp3`, `.wav`, `.ogg`, `.m4a`) |
| **Image** | — | Mengunggah gambar sendiri untuk diubah otomatis ke Bayer pixel art |
| **Fullscreen** | `F` | Masuk atau keluar dari mode layar penuh browser |

- **Interaksi pointer & meteor kembang api:** menggerakkan mouse sedikit memiringkan bunga dan arah debu cahaya; **tahan klik kiri lalu geser** untuk menciptakan garis meteor berekor dengan percikan api pixel, dan **lepas klik kiri** untuk meledakkannya menjadi kembang api pixel besar lengkap dengan cincin titik dan kilatan akhir (*crackle*).
- **Drag & drop:** seret langsung file lagu atau gambar ke jendela browser untuk memuatnya.
- **Catatan autoplay audio:** sebagian browser memblokir suara otomatis sebelum ada interaksi pengguna. Jika musik belum langsung berbunyi saat halaman dibuka, teks `♪ soundtrack — klik layar untuk putar` akan muncul di kiri atas; cukup klik layar atau tekan tombol apa saja dan lagu akan masuk dengan *fade-in* halus.

---

## Struktur Folder

```text
.
├── index.html          # Struktur halaman, kanvas ganda, teks kiri, panel lirik, & kontrol
├── style.css           # Layar penuh, tipografi teks puitis, transisi karaoke, & efek glow
├── app.js              # Engine Bayer dither, loop tarik-tarikan tangan, lirik, audio, & meteor FX
├── scenes-data.js      # Peta titik pixel terkompresi (base64) untuk Scene I & II
├── music.mp3           # Lagu default proyek (otomatis diputar berulang / loop + fade-in)
├── assets/             # Gambar preview untuk dokumentasi README
│   ├── preview-scene1.png
│   ├── preview-scene2.png
│   └── preview-progression.png
└── README.md
```

---

## Cara Menjalankan di Lokal

Proyek ini dibuat dengan HTML, CSS, dan JavaScript murni tanpa dependensi atau proses build.

1. **Double-click langsung:** buka file `index.html` dengan browser modern (Chrome, Edge, Firefox).
2. **VS Code Live Server:** klik kanan `index.html` → **Open with Live Server**.
3. **Server lokal Python:**
   ```bash
   python -m http.server 8000
   ```
   Lalu buka `http://localhost:8000` di browser.

### Mengganti Lagu Default & Menyesuaikan Timing Lirik
- Ganti file `music.mp3` di folder utama dengan file audio Anda (gunakan nama file yang sama: `music.mp3`). Jika `music.mp3` dihapus, tombol audio otomatis beralih ke suara ambient bawaan berbasis Web Audio API.
- Jika lagu diputar lewat speaker/Bluetooth dan lirik terasa sedikit terlalu cepat atau lambat, ubah konstanta `LYRICS_OFFSET` (dalam detik) di bagian atas `app.js`. Subtitle lirik otomatis disembunyikan apabila Anda mengunggah sementara lagu lain lewat tombol **Lagu** / *drag-and-drop*.

### Deploy Cepat dengan GitHub Pages
1. Buka repository GitHub **`alvinhibatullah/Raise_yourLove`**.
2. Masuk ke **Settings → Pages**.
3. Pada bagian **Build and deployment**, pilih **Source: Deploy from a branch**, lalu pilih branch `main` dan folder `/ (root)`, kemudian klik **Save**.
4. Tunggu beberapa saat hingga tautan aktif di `https://alvinhibatullah.github.io/Raise_yourLove/`.
