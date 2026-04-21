/**
 * Vite config — available for future use.
 *
 * Right now the app runs via importmaps (no build needed).
 * To build with Vite: npm install && npm run build
 * Note: requires three + react in node_modules.
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'esnext',
    chunkSizeWarningLimit: 8000,
  },
});
