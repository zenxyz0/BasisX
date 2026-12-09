# BasisX v1.0.0

Konverter basis bilangan ringan dan offline. Mendukung biner (2), oktal (8), desimal (10), heksadesimal (16), serta basis kustom 2–36.

## Fitur
- Konversi langsung antara basis bilangan yang didukung.
- Bilangan negatif dan bilangan besar menggunakan JavaScript BigInt.
- Validasi digit sesuai basis yang dipilih.
- Riwayat konversi untuk melihat hasil sebelumnya.
- Tukar basis input dan output dengan cepat.
- Salin hasil konversi maupun seluruh hasil yang tersedia.
- Tema terang dan gelap.
- Panduan digit yang valid untuk setiap basis.
- Contoh angka untuk mencoba konversi tanpa mengetik.
- Langkah konversi yang menampilkan proses perhitungan sesuai basis tujuan.
- Antarmuka bergaya Liquid Glass.
- Berjalan secara lokal tanpa CDN atau koneksi internet.

## Menjalankan versi web
Buka `www/index.html` melalui server lokal statis. Tidak ada proses build frontend.

## Menjalankan pengujian
Memerlukan Node.js 20 atau lebih baru.

```bash
npm install
npm test
```

## Build APK Android
Memerlukan Node.js 20+, Java 21, Android SDK, dan Android Build Tools.

```bash
npm install
npx cap add android
npx capacitor-assets generate --android
npx cap sync android
cd android
./gradlew assembleDebug
```

APK debug berada di `android/app/build/outputs/apk/debug/app-debug.apk`.

## Identitas Android
- Nama: BasisX
- Application ID: `com.zenxyz0.basisx`
- Version name: `1.0.0`
- Version code: `1`

## Build otomatis
GitHub Actions menjalankan pengujian dan build APK. Push tag `v1.0.0` akan membuat GitHub Release berisi APK debug.

> APK debug cocok untuk pengujian dan pemasangan manual. Untuk distribusi publik di Play Store, buat APK/AAB release yang ditandatangani dengan keystore pribadi.
