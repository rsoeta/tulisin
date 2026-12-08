# Tulisin — Versi Next.js 15 + Prisma + MySQL

Proyek Tulisin di `C:\laragon\www\tulisin` telah dimigrasi penuh dari PHP Native ke **Next.js 15 (App Router, TypeScript, Tailwind CSS)** dengan penyimpanan **MySQL (Laragon)** melalui **Prisma ORM** dan AI **Google Gemini (`gemini-3.5-flash-lite`)**.

## URL Baru
- **Aplikasi**: `http://localhost:3000`
- **API Gemini**: `POST http://localhost:3000/api/gemini`
- **API Storage**: `GET / POST / DELETE http://localhost:3000/api/storage`

## Cara Menjalankan
1. Pastikan layanan **MySQL** di Laragon sudah menyala (`127.0.0.1:3306`, user `root`, password kosong, database `tulisin`).
2. Pastikan `.env` dan `.env.local` berisi:
   ```env
   DATABASE_URL="mysql://root:@127.0.0.1:3306/tulisin"
   GEMINI_API_KEY="API_KEY_GOOGLE_AI_STUDIO"
   ```
3. Jalankan perintah berikut di `C:\laragon\www\tulisin`:
   ```bash
   npm install
   npx prisma db push
   npm run dev
   ```
4. Buka browser ke `http://localhost:3000`.

## Backup & Restore Database MySQL

### Backup Database
```powershell
& "C:\laragon\bin\mysql\mysql-8.0.30-winx64\bin\mysqldump.exe" -u root --routines --triggers tulisin --result-file="C:\laragon\www\tulisin-php-backup-2026-12-07\tulisin-backup-terbaru.sql"
```

### Restore Database
```powershell
Get-Content -Raw "C:\laragon\www\tulisin-php-backup-2026-12-07\tulisin-php-backup-2026-12-07.sql" | & "C:\laragon\bin\mysql\mysql-8.0.30-winx64\bin\mysql.exe" -u root tulisin
```

## Lokasi Backup Versi PHP Lama
- Folder & SQL dump versi PHP lama tersimpan aman di:
  `C:\laragon\www\tulisin-php-backup-2026-12-07`

