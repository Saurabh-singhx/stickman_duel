import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [],
  base: './',
  server: {
    port: 5173,
    strictPort: true,
  },
  build: {
    target: 'es2022',
    sourcemap: false,
  },
});
