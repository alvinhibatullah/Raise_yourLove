# Raise Your Love

Animasi web monokrom bergaya **pixel art / Bayer dithering** layar penuh tentang tangan-tangan yang perlahan terbentuk dari bawah kegelapan untuk meraih sekuntum bunga pixel yang sudah melayang di atasnya — diiringi musik default (*soundtrack* piano) yang membuat cahaya bunga ikut berdenyut pelan.

> *"i cant raise your love"*  
> *"but, i never give up to love u"*

---

## Gambaran Saat Dijalankan di Web

Ketika halaman dibuka, layar browser langsung berubah menjadi kanvas hitam pekat penuh (`100% × 100%`) dengan taburan bintang dan debu pixel halus dari tepi kiri sampai tepi kanan:

![Preview Scene I - Raise Your Love](assets/preview-scene1.png)

### Alur Animasi
1. **Awal (`0%`) — Bunga menunggu di kegelapan**  
   Di bagian atas tengah layar, sekuntum bunga lotus pixel bergaya *4×4 ordered Bayer dithering* sudah melayang, bergoyang pelan, mekar-menguncup, memancarkan sinar titik vertikal lembut, dan menjatuhkan serbuk pixel kecil ke bawah.
2. **Mulai naik (`~1% – 45%`) — Tangan bawah perlahan terbentuk**  
   Butiran-butiran pixel mulai naik perlahan dari sisi bawah layar dan menyusun siluet tangan bagian bawah satu per satu. Saat progres melewati `22%`, teks puitis di sisi **kiri** perlahan muncul (*fade-in*):
   > `i cant raise your love`
3. **Menanjak (`~45% – 85%`) — Lengan & telapak menjulur ke atas**  
   Tangan di sekitar lengan ikut terbentuk, diikuti lengan utama yang naik perlahan ke tengah menuju bunga. Saat progres melewati `58%`, teks balasan di sisi **kanan** ikut muncul perlahan:
   > `but, i never give up to love u`
4. **Selesai & tetap hidup (`100%`) — Meraih tanpa benar-benar menyentuh**  
   Seluruh siluet tangan selesai tersusun (durasi dasar sekitar **17,5 detik** pada kecepatan `1.0×`, mengikuti intro piano lagu). Setelah penuh, layar tidak membeku: tangan utama bergerak naik-turun sangat halus seolah terus meraih bunga, partikel cahaya naik dari ujung jari, bintang tetap berkelip, dan bar kontrol di bawah otomatis meredup saat kursor diam.

![Tahapan Animasi 0 sampai 100 persen](assets/preview-progression.png)

### Pilihan Scene II
Selain **Scene I** (*telapak terbuka*), tersedia **Scene II** lewat tombol di bar bawah (atau tekan `2`). Pada layar lebar, tepi tangan samping otomatis memudar mengikuti pola titik Bayer agar menyatu mulus dengan latar hitam tanpa garis potongan kotak:

![Preview Scene II - Raise Your Love](assets/preview-scene2.png)

### Responsif di Layar Kecil / HP
Pada lebar layar `≤ 920px`, kedua teks kiri-kanan otomatis berpindah menjadi dua baris rapi di bagian bawah di atas bar kontrol supaya tidak menumpuk di atas siluet tangan maupun bunga.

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
| **Tint (`Mono`)** | — | Mengganti nuansa warna bunga (`Mono`, `Ivory`, `Rose`) |
| **Musik** | `M` | Menyalakan atau menjeda lagu default (`music.mp3`) |
| **Lagu** | — | Memilih sementara file audio lain dari perangkat (`.mp3`, `.wav`, `.ogg`, `.m4a`) |
| **Image** | — | Mengunggah gambar sendiri untuk diubah otomatis ke Bayer pixel art |
| **Fullscreen** | `F` | Masuk atau keluar dari mode layar penuh browser |

- **Interaksi pointer:** menggerakkan mouse sedikit memiringkan bunga dan arah debu cahaya; mengklik layar di mana saja memunculkan percikan pixel kecil.
- **Drag & drop:** seret langsung file lagu atau gambar ke jendela browser untuk memuatnya.
- **Catatan autoplay audio:** sebagian browser memblokir suara otomatis sebelum ada interaksi pengguna. Jika musik belum langsung berbunyi saat halaman dibuka, teks `♪ soundtrack — klik layar untuk putar` akan muncul di kiri atas; cukup klik layar atau tekan tombol apa saja dan lagu akan masuk dengan *fade-in* halus.

---

## Struktur Folder

```text
.
├── index.html          # Struktur halaman, kanvas ganda, teks samping, & bar kontrol
├── style.css           # Tampilan layar penuh, tipografi teks puitis, & efek glow
├── app.js              # Engine pixel dither, animasi bunga & tangan, audio-reactive
├── scenes-data.js      # Peta titik pixel terkompresi (base64) untuk Scene I & II
├── music.mp3           # Lagu default proyek (otomatis diputar berulang / loop)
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

### Mengganti Lagu Default
Ganti file `music.mp3` di folder utama dengan file audio Anda (gunakan nama file yang sama: `music.mp3`). Jika `music.mp3` dihapus, tombol audio otomatis beralih ke suara ambient bawaan berbasis Web Audio API.

### Deploy Cepat dengan GitHub Pages
1. Buka repository GitHub **`alvinhibatullah/Raise_yourLove`**.
2. Masuk ke **Settings → Pages**.
3. Pada bagian **Build and deployment**, pilih **Source: Deploy from a branch**, lalu pilih branch `main` dan folder `/ (root)`, kemudian klik **Save**.
4. Tunggu beberapa saat hingga tautan aktif di `https://alvinhibatullah.github.io/Raise_yourLove/`.
