<!--
	Section 4: the 3D stone archway in its landscape (scene.js), as a full-size canvas.
	- scene.js (and Three.js) is fetched when the browser is idle after the page has loaded (off the
	  opening's critical path), and the scene is built when the archway comes within ~2 screens.
	- While it loads: a plain sky-to-meadow gradient in the scene's colours; the canvas fades in over it
	  once its first frame is drawn.
	- Renders only while on screen and while the tab is visible.
	- Reduced motion: the end composition (turned, pulled back), one still frame.
	- No WebGL, or anything fails: a CSS picture (sky, hills, arch silhouette) stays.
	- The nine gateway games float around the arch as bubbles (floaters.js). They fall in from above once
	  the scene is more than half on screen (and fly back up if the reader scrolls back above the section).
	The canvas is decorative (aria-hidden); the sr-only lines describe it instead.

	<Archway progress={0..1} gems={[8 × colour | null]} />
-->
<script>
	import { onMount } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import { asset } from '$app/paths';

	let { progress = 0, gems = Array(8).fill(null) } = $props();

	// Claude's wording (see NEXT.md, "Not the user's").
	const DESCRIPTION =
		'A stone archway with eight gem slots stands in a grassy field under a golden sky.';

	let el = $state();
	let canvas = $state();
	let ready = $state(false);
	let failed = $state(false);
	let wide = $state(true);
	let scene = $state(null);
	let hasGames = $state(false);

	// Claude's wording (see NEXT.md, "Not the user's").
	const GAMES_DESCRIPTION =
		'Nine gateway games float around it as bubbles; Catan settles in the archway and the other eight become gems in its slots.';

	// Gem colours: each game's theme colour (app.css tokens); the three party games take different stops of
	// the party rainbow so the eight gems differ.

	/** The nine gateway games (gateway-graphs.json order, Catan first) with their bubble-map theme and box. */
	async function loadGames() {
		const [graphs, bubbles] = await Promise.all(
			['data/gateway-graphs.json', 'data/bubble-games.json'].map((f) =>
				fetch(asset(f)).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${f}: ${r.status}`))))
			)
		);
		const byId = new Map(bubbles.map((b) => [b.bgg_id, b]));
		const css = getComputedStyle(document.documentElement);
		const token = (name, fallback) => css.getPropertyValue(name).trim() || fallback;
		const rainbow = (token('--theme-party', '').match(/#[0-9a-f]{3,8}/gi) ?? []).slice();
		const party = rainbow.length >= 2 ? rainbow : ['#e4483b', '#f0a032', '#ecd43f', '#4caf65', '#3a7fd0', '#8a52c4'];
		// distinct gem colours for the three party games: blue, purple, red stops of the rainbow
		const partyGems = [party[4] ?? party[0], party[5] ?? party[1], party[0]];
		let p = 0;
		const HORROR_GEM = '#4a4250';
		const games = [];
		for (const g of graphs.gateway) {
			const b = byId.get(g.bgg_id);
			if (!b?.box) continue;
			const theme = b.main_theme;
			const isParty = theme === 'party';
			const solid = isParty ? null : token(`--theme-${theme}`, '#8a7f72');
			games.push({
				id: g.bgg_id,
				name: g.name,
				src: asset(b.box),
				aspect: b.box_w / b.box_h,
				fill: isParty ? party : solid,
				// horror's near-black reads as an empty socket in the stone: its gem is a lighter smoky charcoal
				gem: isParty ? partyGems[p++ % 3] : theme === 'horror' ? HORROR_GEM : solid
			});
		}
		// Catan first: it stays a bubble; the rest become gems.
		games.sort((a, b) => (b.id === 13) - (a.id === 13));
		return games.length === 9 ? games : [];
	}

	onMount(() => {
		let destroyed = false;
		let onScreen = false;

		const setActive = () => scene?.setActive(onScreen && !document.hidden);

		// Arrival: the games fall in once the scene is more than half on screen; they only fly back up when
		// the reader scrolls back above the section (not when it scrolls away at the bottom).
		let arrived = false;
		const arrival = new IntersectionObserver(
			(entries) => {
				const e = entries[entries.length - 1];
				if (e.intersectionRatio >= 0.5) arrived = true;
				else if (e.boundingClientRect.top > 0) arrived = false;
				scene?.setArrive(arrived);
			},
			{ threshold: [0, 0.5] }
		);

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
		arrival.observe(el);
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
				const [{ createGatewayScene }, games] = await Promise.all([
					fetchModule(),
					loadGames().catch((e) => (console.warn('Gateway: no floating games.', e), []))
				]);
				if (destroyed) return;
				const s = await createGatewayScene(canvas, { reduced: prefersReducedMotion.current, games });
				if (destroyed) return s.destroy();
				scene = s;
				scene.setGems(gems);
				scene.setProgress(progress);
				scene.setArrive(arrived);
				hasGames = games.length > 0;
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
			arrival.disconnect();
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
	{#if hasGames && !failed}
		<p class="sr-only">{GAMES_DESCRIPTION}</p>
	{/if}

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
