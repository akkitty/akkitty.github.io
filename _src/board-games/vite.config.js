import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) =>
					filename.includes('node_modules') ? undefined : true
			},
			// Build straight into /board-games at the repo root, which GitHub Pages serves.
			adapter: adapter({ pages: '../../board-games', assets: '../../board-games' }),
			// GitHub Pages (Jekyll) skips folders starting with "_", so don't use the default "_app".
			appDir: 'app'
		})
	]
});
