import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/lumenhaus/',
  plugins: [react()],
  server: { proxy: { '/rest/v1': 'http://localhost:5499' } },
  preview: { proxy: { '/rest/v1': 'http://localhost:5499' } },
});
