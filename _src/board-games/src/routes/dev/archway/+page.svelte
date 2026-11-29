<script>
	// Standalone preview of the section 4 archway (src/lib/gateway/archway.js) in a plain studio scene.
	import { onMount } from 'svelte';

	let canvas;
	let api = $state(null);
	let spin = $state(false);
	let quality = $state('high');

	const TEST = ['#e0115f', '#0f52ba', '#50c878', '#ffc87c', '#9966cc', '#ff7f00', '#40e0d0', '#f8f8ff'];

	onMount(() => {
		let alive = true;
		let cleanup = () => {};
		(async () => {
			const THREE = await import('three');
			const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');
			const { createArchway } = await import('#lib/gateway/archway.js');
			if (!alive) return;

			const params = new URLSearchParams(location.search);
			quality = params.get('q') === 'low' ? 'low' : 'high';

			const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
			renderer.outputColorSpace = THREE.SRGBColorSpace;
			renderer.toneMapping = THREE.ACESFilmicToneMapping;
			renderer.shadowMap.enabled = quality === 'high';
			renderer.shadowMap.type = THREE.PCFShadowMap;

			const scene = new THREE.Scene();
			scene.background = new THREE.Color('#cfd6dc');

			const ground = new THREE.Mesh(
				new THREE.CircleGeometry(12, 48).rotateX(-Math.PI / 2),
				new THREE.MeshStandardMaterial({ color: '#7f9a5a', roughness: 1 })
			);
			ground.receiveShadow = true;
			scene.add(ground);

			scene.add(new THREE.HemisphereLight('#cfe0f5', '#5a6a3a', 1.1));
			const sun = new THREE.DirectionalLight('#ffd9a8', 2.6);
			sun.position.set(-6, 5, -3.5); // low, behind-left (golden hour per the brief)
			sun.castShadow = true;
			sun.shadow.mapSize.set(2048, 2048);
			Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 20 });
			sun.shadow.bias = -0.0005;
			sun.shadow.normalBias = 0.02;
			scene.add(sun);
			const fill = new THREE.DirectionalLight('#bcd2ff', 0.6);
			fill.position.set(4, 3, 6);
			scene.add(fill);

			const arch = createArchway({ quality });
			scene.add(arch.group);

			const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
			const controls = new OrbitControls(camera, canvas);
			controls.target.set(0, 2.1, 0);
			controls.enableDamping = true;

			function view(deg, dist = 10) {
				const a = (deg * Math.PI) / 180;
				camera.position.set(Math.sin(a) * dist, 2.4, Math.cos(a) * dist);
				controls.target.set(0, 2.1, 0);
				controls.update();
			}
			view(0);

			function resize() {
				const w = canvas.clientWidth;
				const h = canvas.clientHeight;
				renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
				renderer.setSize(w, h, false);
				camera.aspect = w / h;
				camera.updateProjectionMatrix();
			}
			resize();
			window.addEventListener('resize', resize);

			const t0 = performance.now();
			renderer.setAnimationLoop(() => {
				const t = (performance.now() - t0) / 1000;
				if (spin) arch.group.rotation.y = Math.sin(t * 0.25) * 0.7;
				arch.update(t);
				controls.update();
				renderer.render(scene, camera);
			});

			api = { arch, view, renderer };
			window.__archDev = api;
			cleanup = () => {
				renderer.setAnimationLoop(null);
				window.removeEventListener('resize', resize);
				arch.dispose();
				controls.dispose();
				renderer.dispose();
			};
		})();
		return () => {
			alive = false;
			cleanup();
		};
	});
</script>

<svelte:head>
	<title>Preview: archway | work in progress</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<canvas bind:this={canvas}></canvas>
<div class="bar">
	<button onclick={() => api?.arch.setGems(TEST)}>Gems</button>
	<button onclick={() => api?.arch.setGems(new Array(8).fill(null))}>Empty</button>
	<button onclick={() => api?.view(0)}>Front</button>
	<button onclick={() => api?.view(35)}>3/4</button>
	<button onclick={() => (spin = !spin)}>{spin ? 'Stop' : 'Turn'}</button>
	<a href={quality === 'low' ? '?q=high' : '?q=low'} data-sveltekit-reload>Quality: {quality}</a>
</div>

<style>
	:global(body) {
		margin: 0;
		overflow: hidden;
	}
	canvas {
		position: fixed;
		inset: 0;
		width: 100vw;
		height: 100vh;
		max-width: none;
		display: block;
	}
	.bar {
		position: fixed;
		left: 8px;
		top: 8px;
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		font: 13px system-ui, sans-serif;
	}
	button,
	a {
		padding: 4px 10px;
		background: #fffc;
		border: 1px solid #999;
		border-radius: 4px;
		color: #222;
		text-decoration: none;
	}
</style>
