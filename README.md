# BLOCKGEN Player Generator

Website Minecraft Player Utilities berbasis HTML, CSS, Bootstrap 5, dan Vanilla JavaScript.

## Fitur

- Username Generator (lokal, tanpa API)
- UUID v4 Generator (lokal, bukan UUID akun Minecraft)
- Minecraft Java UUID Lookup
- Skin Viewer dan download PNG
- Player Head Command Generator (Java Edition)
- Player Profile Lookup

## Menjalankan project

1. Ekstrak folder project.
2. Buka `index.html` di browser atau jalankan dengan Live Server.
3. Pastikan koneksi internet tersedia untuk Bootstrap CDN, Google Fonts, dan layanan profil/skin.

Disarankan menggunakan Live Server atau static hosting (GitHub Pages, Netlify, Cloudflare Pages).

## Struktur

```text
blockgen-player-generator/
├── index.html
├── assets/
│   ├── css/style.css
│   └── js/app.js
├── README.md
└── LICENSE
```

## API & layanan eksternal

- Minecraft API base URL: `https://mc-api.io`
- UUID lookup: `/uuid/{name}/{edition}`
- Profile lookup: `/profile/{name}/{edition}`
- Skin render: `/render/{type}/{name}/{edition}` or `/render/{type}/{uuid}`

Fitur lookup dan skin membutuhkan internet serta bergantung pada ketersediaan layanan eksternal. Jangan mengirim kredensial atau informasi sensitif melalui generator ini.

## Catatan kompatibilitas

- Username generator hanya membuat ide nama; tidak memeriksa ketersediaan username.
- UUID v4 generator menghasilkan identifier acak dan bukan identitas akun Minecraft.
- UUID/profile lookup mencari profil Minecraft Java publik.
- Skin viewer menggunakan UUID atau username Java.
- Player head command ditujukan untuk Java Edition. Command format dapat berubah antar versi; uji pada versi server yang digunakan.
- Website ini tidak berafiliasi dengan Mojang Studios atau Microsoft.

## Kustomisasi

Warna utama dapat diubah melalui CSS variables di bagian `:root` pada `assets/css/style.css`.


## API update — mc-api.io v4.14.0

UUID lookup, player profiles, and skin renders use `https://mc-api.io`.
Java and Bedrock are supported for endpoints that accept an edition parameter.
The API allows browser requests through CORS. Anonymous usage is rate-limited
to 60 requests per minute per IP. Handle HTTP 429 and retry later.

Do not put a private API key in public frontend JavaScript. The Player Head
command remains Java Edition-only because it generates a Java `/give` command.

Documentation: https://mc-api.io/docs
