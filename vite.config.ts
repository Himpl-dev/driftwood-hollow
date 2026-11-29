import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths so the built game runs from any folder or host.
  base: './',
  server: { host: true },
  preview: { host: true },
});
