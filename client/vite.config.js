import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const clientRoot = fileURLToPath(new URL('.', import.meta.url));
export default defineConfig({ root: clientRoot, envDir: clientRoot, plugins: [react()], server: { port: 5173 } });
