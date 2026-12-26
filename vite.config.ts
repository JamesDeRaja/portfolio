import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // Read by scripts/prerender.mjs, which removes it again.
  build: { manifest: true },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
