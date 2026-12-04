import { defineConfig } from 'vite';

// base: './' makes the build work on Vercel, Netlify AND GitHub Pages (any sub-folder).
export default defineConfig({
  base: './',
  build: {
    chunkSizeWarningLimit: 1200
  }
});
