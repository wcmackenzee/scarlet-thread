import { defineConfig } from 'vite';
import { docs } from './scripts/lib/docs.mjs';

export default defineConfig({ plugins: [docs()] });
