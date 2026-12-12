import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/** Builds the standalone Élias page (agent.html) into dist-agent/ for Firebase Hosting. */
export default defineConfig({
  plugins: [react()],
  build: { outDir: 'dist-agent', chunkSizeWarningLimit: 600, rollupOptions: { input: 'agent.html' } },
});
