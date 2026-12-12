import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // three.js lives in the lazy Élias chunk (~140 kB gzip), loaded after first paint
  build: { chunkSizeWarningLimit: 600 },
});
