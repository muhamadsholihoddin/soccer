# STEM Pitch Lab — Panduan Deploy ke Vercel

Proyek ini adalah aplikasi pembelajaran interaktif berbasis STEM (**Sains, Teknologi, Rekayasa, dan Matematika**) yang memadukan simulasi kinematika & biomekanika sepak bola dengan game **Turbo Pitch Chase**.

## Struktur Penting untuk Vercel

- `vercel.json`: Sudah dikonfigurasi untuk framework **Vite**, output folder `dist`, perintah build `npm run build`, serta header `X-Frame-Options: SAMEORIGIN` agar game di `/assets/aistudio/...html` dapat berjalan normal di dalam `<iframe>`.
- `public/assets/aistudio/turbo_pitch_chase_game_kejaran_mobil_sport_teknik_sepak_bola_d0fe703b.html`: File game statis yang otomatis disalin ke `dist/assets/aistudio/` saat build.

## Cara Upload / Deploy ke Vercel

### Opsi 1: Melalui GitHub (Paling Mudah & Otomatis)
1. Unduh seluruh folder proyek ini (atau push ke repositori GitHub Anda).
2. Buka [vercel.com/new](https://vercel.com/new) dan pilih repositori GitHub proyek ini.
3. Pastikan pengaturan berikut terdeteksi otomatis dari `vercel.json`:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Klik **Deploy** (tidak perlu mengisi Environment Variable apa pun karena aplikasi berjalan 100% di sisi klien).

### Opsi 2: Melalui Vercel CLI (Langsung dari Komputer)
1. Jalankan di terminal folder proyek:
   ```bash
   npm install
   npm run build
   npx vercel --prod
   ```
2. Ikuti instruksi login Vercel di terminal hingga tautan `.vercel.app` aktif.
