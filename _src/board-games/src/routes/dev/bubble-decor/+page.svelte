<script>
	// Dev preview: box images in the bubbles and the theme decorations (phase A of the bubble map update).
	// Not part of the story. Open at 360 px and 1280 px wide. Query: ?look=sticker, ?decor=0, ?motion=0.
	import { onMount } from 'svelte';
	import { asset } from '$app/paths';
	import { THEMES, RING, createLayout } from '#lib/charts/landscape-layout.js';
	import BubbleBox from '#lib/charts/BubbleBox.svelte';
	import BubbleDecor from '#lib/charts/BubbleDecor.svelte';
	import BubbleDefs from '#lib/charts/BubbleDefs.svelte';

	const ordered = ['party', ...RING];

	let games = $state.raw(/** @type {any[] | null} */ (null));
	let look = $state(/** @type {'coin' | 'sticker'} */ ('coin'));
	let decor = $state(true);
	let motion = $state(true);
	let minBoxR = $state(7); // on-screen radius (px) from which a bubble shows its box
	let k = $state(1); // stand-in for pinch zoom
	let reduced = $state(false);
	let mapBox = $state(/** @type {HTMLElement | null} */ (null));
	let mapW = $state(0);

	onMount(() => {
		const q = new URLSearchParams(location.search);
		if (q.get('look') === 'sticker') look = 'sticker';
		if (q.get('decor') === '0') decor = false;
		if (q.get('motion') === '0') motion = false;
		if (q.get('k')) k = +(q.get('k') ?? 1);
		reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		fetch(asset('data/bubble-games.json'))
			.then((r) => r.json())
			.then((d) => (games = d));
		const ro = new ResizeObserver(([e]) => (mapW = Math.round(e.contentRect.width)));
		if (mapBox) ro.observe(mapBox);
		return () => ro.disconnect();
	});

	const fill = (t) => THEMES[t].color;
	const src = (g) => (g.box ? asset(g.box) : null);

	/** Bubbles that get a mark: each theme's anchor and its biggest game. */
	const decorated = $derived.by(() => {
		const set = new Set();
		if (!games) return set;
		for (const t of ordered) {
			const list = games.filter((g) => g.main_theme === t);
			const a = list.find((g) => g.is_anchor);
			if (a) set.add(a.bgg_id);
			const big = list.reduce((m, g) => (g.num_user_ratings > m.num_user_ratings ? g : m), list[0]);
			if (big) set.add(big.bgg_id);
		}
		return set;
	});

	/** Swatch samples: per theme, the anchor (large) and two other games (small). */
	const samples = $derived.by(() => {
		if (!games) return [];
		return ordered.map((t) => {
			const list = games.filter((g) => g.main_theme === t).sort((a, b) => b.num_user_ratings - a.num_user_ratings);
			const anchor = list.find((g) => g.is_anchor) ?? list[0];
			const rest = list.filter((g) => g !== anchor);
			return { t, anchor, small: [rest[0], rest[Math.floor(rest.length / 2)]].filter(Boolean) };
		});
	});

	// The real layout, at the same size rule as Landscape.svelte.
	const mapH = $derived(mapW ? (mapW < 560 ? Math.round(mapW * 1.15) : Math.round(Math.min(mapW * 0.72, 760))) : 0);
	const nodes = $derived.by(() => {
		if (!games || !mapW) return [];
		const l = createLayout(games, mapW, mapH);
		l.sim.alpha(1);
		for (let i = 0; i < 320; i++) l.sim.tick();
		l.sim.stop();
		return l.nodes;
	});
	const stats = $derived.by(() => {
		const shown = nodes.filter((n) => n.r * k >= minBoxR && n.box).length;
		return { shown, decorated: nodes.filter((n) => decorated.has(n.bgg_id)).length };
	});
	const animate = $derived(motion && !reduced);
</script>

<svelte:head>
	<title>Preview: bubble decor | work in progress</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<!-- Shared defs for every SVG on this page. -->
<svg class="defs" width="0" height="0" aria-hidden="true"><BubbleDefs rainbowId="lsc-rainbow" /></svg>

<main class="page">
	<h1>Bubble decor and box images</h1>
	<p class="lede">Dev preview, not part of the story. Decorations are Claude's design (not approved yet).</p>

	<fieldset class="controls">
		<legend class="sr-only">Options</legend>
		<label><input type="radio" bind:group={look} value="coin" /> Coin</label>
		<label><input type="radio" bind:group={look} value="sticker" /> Sticker</label>
		<label><input type="checkbox" bind:checked={decor} /> Decorations</label>
		<label><input type="checkbox" bind:checked={motion} /> Motion</label>
		<label>Box from r ≥ <input type="range" min="0" max="20" step="1" bind:value={minBoxR} /> {minBoxR}px</label>
		<label>Zoom <input type="range" min="1" max="5" step="0.25" bind:value={k} /> {k}×</label>
	</fieldset>

	<h2>The 9 themes</h2>
	<ul class="swatches">
		{#each samples as s (s.t)}
			<li>
				<svg viewBox="-80 -80 200 160" width="200" height="160" aria-hidden="true">
					<g>
						<BubbleBox game={s.anchor} r={40} fill={fill(s.t)} {look} src={src(s.anchor)} />
						{#if decor}<BubbleDecor theme={s.t} r={40} uid="sw{s.anchor.bgg_id}" {animate} />{/if}
					</g>
					{#each s.small as g, i (g.bgg_id)}
						<g transform="translate(88,{i ? 44 : -10})">
							<BubbleBox game={g} r={i ? 11 : 17} fill={fill(s.t)} {look} src={src(g)} showBox={(i ? 11 : 17) >= minBoxR} />
						</g>
					{/each}
				</svg>
				<p><span class="dot" style:background={THEMES[s.t].swatch}></span>{THEMES[s.t].label}: {s.anchor.name}</p>
			</li>
		{/each}
	</ul>

	<h2>The map at this width</h2>
	<p class="lede">
		{stats.shown} of {nodes.length} bubbles show a box at {k}× ({mapW} × {mapH} px); {stats.decorated} decorated (anchor and
		biggest game per theme).
	</p>
	<div class="map" bind:this={mapBox}>
		{#if mapW && nodes.length}
			<svg width={mapW} height={mapH} viewBox="0 0 {mapW} {mapH}" aria-hidden="true">
				<g transform="translate({mapW / 2},{mapH / 2}) scale({k}) translate({-mapW / 2},{-mapH / 2})">
					{#each nodes as n (n.bgg_id)}
						<g transform="translate({n.x.toFixed(1)},{n.y.toFixed(1)})" class="bubble">
							<BubbleBox game={n} r={n.r} fill={fill(n.main_theme)} {look} src={src(n)} showBox={n.r * k >= minBoxR} />
						</g>
					{/each}
					{#if decor}
						{#each nodes.filter((n) => decorated.has(n.bgg_id)) as n (n.bgg_id)}
							<g transform="translate({n.x.toFixed(1)},{n.y.toFixed(1)})">
								<BubbleDecor theme={n.main_theme} r={n.r} uid="m{n.bgg_id}" {animate} />
							</g>
						{/each}
					{/if}
				</g>
			</svg>
		{/if}
	</div>
</main>

<style>
	.defs {
		position: absolute;
		width: 0;
		height: 0;
		overflow: hidden;
	}
	.page {
		max-width: 1100px;
		margin: 0 auto;
		padding: 1.5rem 1rem 6rem;
		font-family: var(--font-ui);
	}
	h1 {
		font-family: var(--font-display);
		font-size: var(--step-2);
	}
	h2 {
		font-size: var(--step-1);
		margin-top: 2rem;
	}
	.lede {
		color: var(--ink-muted);
		font-size: 0.9rem;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.25rem;
		border: 0;
		padding: 0;
		margin: 0;
		font-size: 0.9rem;
	}
	.controls input[type='range'] {
		width: 6rem;
		vertical-align: middle;
	}
	.swatches {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		gap: 1rem;
	}
	.swatches svg {
		width: 100%;
		height: auto;
		overflow: visible;
	}
	.swatches p {
		margin: 0.25rem 0 0;
		font-size: 0.8rem;
		display: flex;
		gap: 0.35rem;
		align-items: center;
	}
	.dot {
		width: 0.7rem;
		height: 0.7rem;
		border-radius: 50%;
		flex: none;
	}
	.map {
		width: 100%;
		overflow: hidden;
	}
	.bubble :global(.bb-disc) {
		stroke: #fff;
		stroke-width: 1;
	}
</style>
