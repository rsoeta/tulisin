#!/bin/bash
set -e
echo "=== Deploy Tulisin $(date) ==="
cd $HOME/public_html/repositories/tulisin
git pull origin main
npm install --omit=dev
npx prisma generate
npx prisma db push
npm run build
mkdir -p tmp
touch tmp/restart.txt
echo "=== Deploy Selesai ==="
