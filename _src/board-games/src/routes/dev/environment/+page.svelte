<script>
	// Dev preview of the archway's environment (sky, hills, meadow, lights) with a grey stand-in arch.
	// Query: ?q=low|high&t=0..1 (camera between start and end view)&reduced=1&arch=1 (real archway)
	import { onMount } from 'svelte';

	let canvas = $state();
	let t = $state(0);
	let quality = $state('high');
	let reduced = $state(false);
	let fps = $state(0);
	let api;

	onMount(() => {
		const params = new URLSearchParams(location.search);
		if (params.get('q') === 'low') quality = 'low';
		if (params.has('t')) t = Math.min(1, Math.max(0, Number(params.get('t')) || 0));
		reduced = params.get('reduced') === '1';
		let alive = true;
		let cleanup = () => {};
		(async () => {
			const THREE = await import('three');
			const { createEnvironment } = await import('#lib/gateway/environment.js');
			if (!alive) return;
			const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
			renderer.setPixelRatio(Math.min(2, devicePixelRatio));
			renderer.toneMapping = THREE.ACESFilmicToneMapping;
			renderer.outputColorSpace = THREE.SRGBColorSpace;
			const scene = new THREE.Scene();
			const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 600);
			const box = new THREE.Mesh(
				new THREE.BoxGeometry(3.6, 4.4, 0.9),
				new THREE.MeshStandardMaterial({ color: 0x9a948c, roughness: 0.9 })
			);
			box.position.y = 2.2;
			box.castShadow = box.receiveShadow = true;
			let arch = null;
			if (params.get('arch') === '1') {
				// optional: the real archway instead of the grey stand-in (?arch=1)
				const { createArchway } = await import('#lib/gateway/archway.js');
				arch = createArchway({ quality });
				arch.setGems(['#e33', '#3a6', '#36c', '#fc3', '#c3c', '#3cc', '#f80', '#fff']);
				scene.add(arch.group);
			} else scene.add(box);

			let env = createEnvironment(scene, { quality, renderer });
			api = {
				setQuality(q) {
					env.dispose();
					renderer.shadowMap.enabled = false;
					env = createEnvironment(scene, { quality: q, renderer });
				}
			};

			const start = performance.now();
			let frames = 0;
			let last = start;
			let raf;
			const loop = (now) => {
				raf = requestAnimationFrame(loop);
				const w = canvas.clientWidth;
				const h = canvas.clientHeight;
				if (canvas.width !== Math.round(w * renderer.getPixelRatio())) renderer.setSize(w, h, false);
				camera.aspect = w / h;
				camera.fov = w / h < 0.8 ? 58 : 40;
				// start: (0, 2.2, 10) looking at (0, 2.2, 0); end: 35 deg right, 16 back, a bit higher
				const k = t * t * (3 - 2 * t);
				const ang = (35 * Math.PI * k) / 180;
				const dist = 10 + 6 * k;
				camera.position.set(Math.sin(ang) * dist, 2.2 + 1.6 * k, Math.cos(ang) * dist);
				camera.lookAt(0, 2.2 - 0.2 * k, 0);
				camera.updateProjectionMatrix();
				env.update((now - start) / 1000, reduced);
				if (arch && !reduced) arch.update((now - start) / 1000);
				renderer.render(scene, camera);
				frames++;
				if (now - last > 1000) {
					fps = Math.round((frames * 1000) / (now - last));
					frames = 0;
					last = now;
				}
			};
			raf = requestAnimationFrame(loop);
			cleanup = () => {
				cancelAnimationFrame(raf);
				env.dispose();
				arch?.dispose();
				box.geometry.dispose();
				box.material.dispose();
				renderer.dispose();
			};
		})();
		return () => {
			alive = false;
			cleanup();
		};
	});

	function pickQuality(q) {
		quality = q;
		api?.setQuality(q);
	}
</script>

<svelte:head>
	<title>Preview: archway environment | work in progress</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="stage">
	<canvas bind:this={canvas}></canvas>
	<div class="ui">
		<label>
			view <input type="range" min="0" max="1" step="0.01" bind:value={t} />
		</label>
		<button onclick={() => (t = 0)}>start</button>
		<button onclick={() => (t = 1)}>end</button>
		<button class:on={quality === 'high'} onclick={() => pickQuality('high')}>high</button>
		<button class:on={quality === 'low'} onclick={() => pickQuality('low')}>low</button>
		<label><input type="checkbox" bind:checked={reduced} /> reduced</label>
		<span>{fps} fps</span>
	</div>
</div>

<style>
	:global(body) {
		margin: 0;
	}
	.stage {
		position: fixed;
		inset: 0;
	}
	canvas {
		display: block;
		width: 100%;
		height: 100%;
		max-width: none;
	}
	.ui {
		position: absolute;
		left: 8px;
		bottom: 8px;
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		align-items: center;
		padding: 6px 8px;
		font: 12px system-ui, sans-serif;
		background: rgb(255 255 255 / 0.75);
		border-radius: 6px;
	}
	button.on {
		font-weight: 700;
	}
</style>
