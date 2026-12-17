import { pageMetadata } from './scripts/pageMetadata';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react(), pageMetadata()],
  build: { rolldownOptions: { output: { codeSplitting: {
    groups: [{ name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/ }],
  } } } },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { environment: 'node', include: ['src/tests/**/*.test.ts'] },
});
