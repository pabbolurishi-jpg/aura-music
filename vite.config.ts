import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { musicApiPlugin } from './server/musicApiPlugin';

export default defineConfig({
  plugins: [react(), tailwindcss(), musicApiPlugin()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
});
