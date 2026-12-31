#!/usr/bin/env bash
# TADPOLE DASH for the arcade cabinet: the owner's app as it is, bundled into one classic script and one stylesheet (the game
# screen only: no router, query client or toasts). Usage: scripts/dev/arcade-ports/tadpole.sh <his tadpole-dash repo> <empty work dir>
set -euo pipefail
SRC=$(cd "$1" && pwd); WORK=$2; OUT=$(cd "$(dirname "$0")/../../.." && pwd)/arcade/games/tadpole
mkdir -p "$WORK"; WORK=$(cd "$WORK" && pwd)
(cd "$SRC" && cp -r src package.json package-lock.json postcss.config.js tailwind.config.ts "$WORK/")
cd "$WORK"
PUPPETEER_SKIP_DOWNLOAD=1 npm ci --ignore-scripts --no-audit --no-fund
cat > src/cabinet.tsx <<'TSX'
import { createRoot } from 'react-dom/client';
import Index from './pages/Index';
import './index.css';
createRoot(document.getElementById('root')!).render(<Index />);
TSX
cat > vite.cabinet.mjs <<'JS'
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';
export default defineConfig({ plugins: [react()], resolve: { alias: { '@': path.resolve('src') } }, define: { 'process.env.NODE_ENV': '"production"' },
  build: { outDir: 'out', lib: { entry: 'src/cabinet.tsx', formats: ['iife'], name: 'tadpoleDash', fileName: () => 'tadpole.js', cssFileName: 'tadpole' } } });
JS
npx vite build -c vite.cabinet.mjs
cp out/tadpole.js out/tadpole.css "$OUT/"
ls -l "$OUT"
