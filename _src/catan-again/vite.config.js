import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Served by GitHub Pages at https://akkitty.github.io/catan-again/ (built into the repo root folder).
export default defineConfig({
	base: '/catan-again/',
	plugins: [react()],
	build: { outDir: '../../catan-again', emptyOutDir: true },
	server: { port: 5207, strictPort: true }
});
