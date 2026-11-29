<!--
	Section 4: the 3D stone archway in its landscape (scene.js), as a full-size canvas.
	- scene.js (and Three.js) is fetched when the browser is idle after the page has loaded (off the
	  opening's critical path), and the scene is built when the archway comes within ~2 screens.
	- While it loads: a plain sky-to-meadow gradient in the scene's colours; the canvas fades in over it
	  once its first frame is drawn.
	- Renders only while on screen and while the tab is visible.
	- Reduced motion: the end composition (turned, pulled back), one still frame.
	- No WebGL, or anything fails: a CSS picture (sky, hills, arch silhouette) stays.
	The canvas is decorative (aria-hidden); the sr-only line describes it instead.

	<Archway progress={0..1} gems={[8 × colour | null]} />
-->
<script>
	import { onMount } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';

	let { progress = 0, gems = Array(8).fill(null) } = $props();

	// Claude's wording (see NEXT.md, "Not the user's").
	const DESCRIPTION =
		'A stone archway with eight empty gem slots stands in a grassy field under a golden sky.';

	let el = $state();
	let canvas = $state();
	let ready = $state(false);
	let failed = $state(false);
	let wide = $state(true);
	let scene = $state(null);

	onMount(() => {
		let destroyed = false;
		let onScreen = false;

		const setActive = () => scene?.setActive(onScreen && !document.hidden);

		const near = new IntersectionObserver(
			(entries) => {
				if (!entries.some((e) => e.isIntersecting)) return;
				near.disconnect();
				start();
			},
			{ rootMargin: '200% 0px' }
		);

		// Fetch the code early, once the page has loaded and the browser is idle.
		const noWebgl = new URLSearchParams(location.search).has('nowebgl');
		let sceneModule;
		const fetchModule = () => (sceneModule ??= import('./scene.js').then(async (m) => (await m.preload(), m)));
		let idleId;
		const whenIdle = () => {
			const ric = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 1500));
			idleId = ric(() => !destroyed && !noWebgl && fetchModule().catch(() => {}), { timeout: 4000 });
		};
		if (document.readyState === 'complete') whenIdle();
		else window.addEventListener('load', whenIdle, { once: true });
		const visible = new IntersectionObserver((entries) => {
			onScreen = entries[entries.length - 1].isIntersecting;
			setActive();
		});
		const ro = new ResizeObserver(() => {
			wide = el.clientWidth >= el.clientHeight;
			try {
				scene?.resize();
			} catch (e) {
				fail(e);
			}
		});
		near.observe(el);
		visible.observe(el);
		ro.observe(el);
		document.addEventListener('visibilitychange', setActive);

		function fail(e) {
			console.warn('Gateway: showing the flat picture instead.', e);
			scene?.destroy?.();
			scene = null;
			failed = true;
			ready = false;
		}

		async function start() {
			try {
				// ?nowebgl=1 tests the fallback.
				if (noWebgl) throw new Error('WebGL disabled by ?nowebgl');
				const { createGatewayScene } = await fetchModule();
				if (destroyed) return;
				const s = await createGatewayScene(canvas, { reduced: prefersReducedMotion.current });
				if (destroyed) return s.destroy();
				scene = s;
				scene.setGems(gems);
				scene.setProgress(progress);
				setActive();
				// Reveal once the first frame has reached the screen.
				await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
				if (destroyed) return;
				ready = true;
			} catch (e) {
				fail(e);
			}
		}

		return () => {
			destroyed = true;
			near.disconnect();
			window.removeEventListener('load', whenIdle);
			if (idleId) (window.cancelIdleCallback ?? clearTimeout)(idleId);
			visible.disconnect();
			ro.disconnect();
			document.removeEventListener('visibilitychange', setActive);
			scene?.destroy();
			scene = null;
		};
	});

	$effect(() => {
		const p = progress;
		scene?.setProgress(p);
	});
	$effect(() => {
		const g = gems;
		scene?.setGems(g);
	});
	$effect(() => {
		const r = prefersReducedMotion.current;
		scene?.setReduced(r);
	});
</script>

<div class="archway" bind:this={el}>
	<p class="sr-only">{DESCRIPTION}</p>

	<!-- While loading: only the scene's sky-to-meadow colours, so the canvas fading in reads as the same
	     picture. If WebGL fails: a CSS picture (sky, hills, arch silhouette) instead. -->
	{#if failed}
		<div class="fallback" class:wide aria-hidden="true">
			<div class="hill far"></div>
			<div class="hill mid"></div>
			<div class="hill near"></div>
			<div class="arch"><span></span></div>
		</div>
	{:else}
		<div class="loading" aria-hidden="true"></div>
	{/if}

	{#if !failed}
		<canvas bind:this={canvas} class:ready aria-hidden="true"></canvas>
	{/if}
</div>

<style>
	.archway {
		position: relative;
		width: 100%;
		height: 100%;
		overflow: hidden;
	}

	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		max-width: none;
		display: block;
		opacity: 0;
		transition: opacity 700ms ease;
	}
	canvas.ready {
		opacity: 1;
	}

	/* ---- loading: the 3D scene's opening colours as rendered (sky, horizon at ~40%, meadow), no shapes. */
	.loading {
		position: absolute;
		inset: 0;
		background: linear-gradient(
			#bdcfdb 0%,
			#bfd1db 20%,
			#d6d4d1 36%,
			#c3cacb 41%,
			#a5bd96 46%,
			#8fb05c 51%,
			#739a4c 58%,
			#6e9038 72%,
			#739236 100%
		);
	}

	/* ---- fallback: golden-hour sky, three hill layers, an arch silhouette (end composition) */
	.fallback {
		position: absolute;
		inset: 0;
		background:
			radial-gradient(ellipse 60% 40% at 22% 62%, rgb(255 236 190 / 0.9), transparent 70%),
			linear-gradient(#86aedb 0%, #b9c9dc 38%, #f3cfa0 62%, #f6dcb0 70%);
	}
	.hill {
		position: absolute;
		left: -20%;
		right: -20%;
		border-radius: 50% 50% 0 0 / 100% 100% 0 0;
	}
	.far {
		top: 58%;
		bottom: 0;
		background: #a9bfa4;
		left: -40%;
		right: 10%;
	}
	.mid {
		top: 63%;
		bottom: 0;
		background: #86a96c;
		left: 20%;
		right: -50%;
	}
	.near {
		top: 70%;
		bottom: -10%;
		background: #6a9548;
	}

	/* Tall screens: a higher horizon, so the arch in the top third stands on grass. */
	.fallback:not(.wide) .far {
		top: 24%;
	}
	.fallback:not(.wide) .mid {
		top: 28%;
	}
	.fallback:not(.wide) .near {
		top: 32%;
	}

	/* Tall screens: the arch sits in the top third; wide screens: the left third. */
	.arch {
		position: absolute;
		left: 50%;
		top: 20%;
		width: min(42vw, 26vh);
		aspect-ratio: 3.6 / 4.4;
		transform: translate(-50%, -50%);
		background: #8e8172;
		border-radius: 50% 50% 0 0 / 40% 40% 0 0;
		box-shadow: 0 6px 18px rgb(60 40 20 / 0.25);
	}
	.wide .arch {
		left: 20%;
		top: 52%;
		width: min(16vw, 30vh);
	}
	.arch span {
		position: absolute;
		left: 22%;
		right: 22%;
		top: 32%;
		bottom: 0;
		background: linear-gradient(#f3cfa0, #8fb06f 80%);
		border-radius: 50% 50% 0 0 / 34% 34% 0 0;
	}
</style>
