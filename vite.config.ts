import { defineConfig } from 'vite';

// For GitHub Pages: set base to '/<repo-name>/' before deploying.
// Override via VITE_BASE=/repo-name/ npm run build.
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  build: {
    target: 'es2022',
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        // Keep mammoth in its own chunk — lazy-loaded only when a docx is opened.
        manualChunks(id) {
          if (id.includes('mammoth')) return 'mammoth';
          if (id.includes('dompurify')) return 'dompurify';
        },
      },
    },
  },
});
