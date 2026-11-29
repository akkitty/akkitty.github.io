<script>
	// Section 3, "Current landscape": the bubble map. Spec: _vision/storyboard.md, "### 3. Current landscape".
	import { onMount, tick, untrack } from 'svelte';
	import { asset } from '$app/paths';
	import { zoom as d3zoom, zoomIdentity } from 'd3-zoom';
	import { select } from 'd3-selection';
	import { THEMES, RAINBOW, RING, createLayout } from '#lib/charts/landscape-layout.js';
	import GamePopup from '#lib/charts/GamePopup.svelte';
	import BubbleBox from '#lib/charts/BubbleBox.svelte';
	import BubbleDecor from '#lib/charts/BubbleDecor.svelte';
	import BubbleDefs from '#lib/charts/BubbleDefs.svelte';

	/**
	 * @type {{ games?: any[] | null, heading?: string, showHeading?: boolean }}
	 * games: the rows of static/data/bubble-games.json; fetched if not given.
	 * showHeading: false lets the page draw (and animate) the heading itself.
	 */
	let { games = null, heading = 'If not catan, then what?', showHeading = true } = $props();

	const BREATHE = 3; // px of slow drift per bubble
	const MAX_ZOOM = 5;
	// Box images (BGG thumbnails) sit on each bubble as a small tilted sticker; see BubbleBox.svelte.
	const LOOK = 'sticker';
	// A bubble shows its box once its on-screen radius is at least this many px (smaller ones show
	// the theme colour only, and their images load when the reader zooms in).
	const MIN_BOX_R = 7;

	let data = $state.raw(/** @type {any[] | null} */ (null));
	let wrap = $state(/** @type {HTMLElement | null} */ (null));
	let svg = $state(/** @type {SVGSVGElement | null} */ (null));
	let width = $state(0);
	const height = $derived(width ? sizeFor(width) : 0);
	let nodes = $state.raw(/** @type {any[]} */ ([]));
	let frame = $state(0);
	let tz = $state.raw(zoomIdentity);
	let active = $state.raw(/** @type {any} */ (null));
	let pinned = $state(false);
	let overPopup = false;
	let popH = $state(320);
	let reduced = $state(false);
	let linkEl = $state(/** @type {HTMLAnchorElement | undefined} */ (undefined));

	/** @type {any} */ let layout = null;
	/** @type {any} */ let zoomer = null;
	/** @type {ReturnType<typeof setTimeout> | undefined} */ let closeTimer;
	let visible = $state(true);

	const narrow = $derived(width < 560);
	const ordered = ['party', ...RING];

	function sizeFor(w) {
		return w < 560 ? Math.round(w * 1.15) : Math.round(Math.min(w * 0.72, 760));
	}

	function build() {
		if (!data || !width) return;
		layout?.sim.stop();
		layout = createLayout(data, width, height);
		// Settle the layout before the first paint, so the map arrives formed.
		layout.sim.alpha(1);
		for (let i = 0; i < 320; i++) layout.sim.tick();
		nodes = layout.nodes;
		frame++;
		layout.sim.on('tick', () => frame++);
		setupZoom();
		run();
	}

	function run() {
		if (!layout) return;
		if (reduced || !visible) {
			layout.pull.breathe(0);
			layout.sim.stop();
		} else {
			layout.pull.breathe(BREATHE);
			layout.sim.alpha(0.05).alphaTarget(0.05).restart();
		}
	}

	function setupZoom() {
		if (!svg) return;
		zoomer = d3zoom()
			.scaleExtent([1, MAX_ZOOM])
			.extent([
				[0, 0],
				[width, height]
			])
			.translateExtent([
				[0, 0],
				[width, height]
			])
			.filter((/** @type {any} */ e) => {
				if (e.type === 'dblclick') return false;
				// Mouse wheel scrolls the page; ctrl+wheel (and trackpad pinch) zooms the map.
				if (e.type === 'wheel') return e.ctrlKey;
				// One finger scrolls the page until the reader has zoomed in; two fingers pinch.
				if (e.type.startsWith('touch')) return e.touches.length > 1 || tz.k > 1.01;
				if (e.type === 'mousedown') return tz.k > 1.01 && !e.button;
				return !e.button;
			})
			.on('zoom', (/** @type {any} */ e) => (tz = e.transform));
		const s = select(svg);
		s.call(zoomer).on('dblclick.zoom', null);
		s.call(zoomer.transform, zoomIdentity);
	}

	function zoomBy(f) {
		if (svg && zoomer) select(svg).call(zoomer.scaleBy, f, [width / 2, height / 2]);
	}
	function zoomReset() {
		if (svg && zoomer) select(svg).call(zoomer.transform, zoomIdentity);
	}

	// Touch: let the page scroll at normal size; once zoomed in, one-finger drags pan the map.
	$effect(() => {
		if (svg) svg.style.touchAction = tz.k > 1.01 ? 'none' : 'pan-y';
	});

	/* ---------- pop-up ---------- */
	function open(n, pin = false) {
		clearTimeout(closeTimer);
		if (active && active !== n) release(active);
		active = n;
		pinned = pin || pinned;
		if (!n.is_anchor) {
			n.fx = n.x;
			n.fy = n.y;
		}
	}
	function release(n) {
		if (!n.is_anchor) {
			n.fx = null;
			n.fy = null;
		}
	}
	function close() {
		clearTimeout(closeTimer);
		if (active) release(active);
		active = null;
		pinned = false;
	}
	function closeSoon() {
		clearTimeout(closeTimer);
		closeTimer = setTimeout(() => {
			if (!pinned && !overPopup) close();
		}, 220);
	}

	function onEnter(e, n) {
		if (e.pointerType === 'mouse' && !pinned) open(n);
	}
	function onLeave(e) {
		if (e.pointerType === 'mouse') closeSoon();
	}
	function onClick(e, n) {
		e.stopPropagation();
		if (active === n && pinned) close();
		else {
			pinned = false;
			open(n, true);
		}
	}
	async function onKey(e, n) {
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			pinned = false;
			open(n, true);
			await tick();
			linkEl?.focus?.();
		} else if (e.key === 'Escape') close();
	}
	let quietFocus = false;
	function onFocus(n) {
		if (quietFocus) return void (quietFocus = false);
		if (!pinned) open(n);
	}
	/** Close the pop-up and put keyboard focus back on its bubble without reopening it. */
	function closeAndRefocus() {
		const id = active?.bgg_id;
		close();
		const el = wrap?.querySelector(`[data-id="${id}"]`);
		if (el) {
			quietFocus = true;
			/** @type {any} */ (el).focus();
			quietFocus = false;
		}
	}
	function onBlur() {
		// Keep it open if focus moved into the pop-up.
		setTimeout(() => {
			const el = document.activeElement;
			if (!el?.closest?.('.lsc-popup-host')) closeSoon();
		}, 0);
	}
	function onWindowKey(e) {
		if (e.key === 'Escape' && active) closeAndRefocus();
	}

	const popup = $derived.by(() => {
		frame;
		if (!active || !width) return null;
		const sx = tz.x + active.x * tz.k;
		const sy = tz.y + active.y * tz.k;
		const rr = active.r * tz.k * 1.3;
		if (narrow) return { docked: true, style: sy > height * 0.5 ? 'top:0.5rem;bottom:auto' : '' };
		const pw = 240;
		const left = sx + rr + 12 + pw < width ? sx + rr + 12 : Math.max(0, sx - rr - 12 - pw);
		const top = Math.max(0, Math.min(sy - popH / 2, height - popH));
		return { docked: false, style: `left:${left}px;top:${top}px` };
	});

	/* ---------- lifecycle ---------- */
	onMount(() => {
		const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
		reduced = mq.matches;
		const onMq = () => {
			reduced = mq.matches;
			run();
		};
		mq.addEventListener('change', onMq);

		let cancelled = false;
		if (games) data = games;
		else
			fetch(asset('data/bubble-games.json'))
				.then((r) => r.json())
				.then((d) => {
					if (!cancelled) data = d;
				});

		let lastW = 0;
		/** @type {ReturnType<typeof setTimeout> | undefined} */ let rt;
		const ro = new ResizeObserver(([entry]) => {
			const w = Math.round(entry.contentRect.width);
			if (Math.abs(w - lastW) < 24) return;
			clearTimeout(rt);
			rt = setTimeout(
				() => {
					lastW = w;
					close();
					width = w;
				},
				lastW ? 200 : 0
			);
		});
		if (wrap) ro.observe(wrap);

		const io = new IntersectionObserver(([entry]) => {
			visible = entry.isIntersecting;
			run();
		});
		if (wrap) io.observe(wrap);

		return () => {
			cancelled = true;
			mq.removeEventListener('change', onMq);
			ro.disconnect();
			io.disconnect();
			layout?.sim.stop();
			clearTimeout(closeTimer);
		};
	});

	$effect(() => {
		// Rebuild when the data arrives or the width changes.
		data;
		width;
		svg;
		if (data && width && svg) untrack(build);
	});

	/** Position as an SVG transform. `_frame` is passed so Svelte redraws on every simulation tick. */
	function at(/** @type {any} */ n, /** @type {number} */ _frame) {
		return `translate(${n.x.toFixed(1)},${n.y.toFixed(1)})`;
	}

	const boxSrc = (/** @type {any} */ n) => (n.box ? asset(n.box) : null);

	/** Bubbles with a theme decoration: each theme's anchor and its most-rated game. */
	const decorated = $derived.by(() => {
		/** @type {any[]} */
		const out = [];
		for (const t of ordered) {
			const list = nodes.filter((n) => n.main_theme === t);
			if (!list.length) continue;
			const big = list.reduce((m, n) => (n.num_user_ratings > m.num_user_ratings ? n : m), list[0]);
			const anchor = list.find((n) => n.is_anchor);
			if (anchor) out.push(anchor);
			if (big !== anchor) out.push(big);
		}
		return out;
	});

	function label(/** @type {any} */ n) {
		const t = THEMES[n.main_theme].label;
		return `${n.name}${n.year ? ` (${n.year})` : ''}. ${t}. ${n.num_user_ratings.toLocaleString('en')} ratings.`;
	}
</script>

<svelte:window onkeydown={onWindowKey} />

<section class="landscape" aria-labelledby={showHeading ? 'landscape-heading' : undefined}>
	{#if showHeading}
		<h2 id="landscape-heading">{heading}</h2>
	{/if}

	<ul class="legend" aria-label="Colour key: main theme">
		{#each ordered as t (t)}
			<li><span class="swatch" style:background={THEMES[t].swatch}></span>{THEMES[t].label}</li>
		{/each}
	</ul>

	<div class="lsc-popup-host map" bind:this={wrap} style:height={height ? `${height}px` : null}>
		{#if width && height}
			<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
			<svg
				bind:this={svg}
				{width}
				{height}
				viewBox="0 0 {width} {height}"
				role="group"
				aria-label="Bubble map of {nodes.length} board games, grouped by theme. Bubble size shows the number of ratings on BoardGameGeek."
				onclick={close}
			>
				<BubbleDefs />
				<defs>
					<linearGradient id="lsc-rainbow" x1="0" y1="0" x2="1" y2="1">
						{#each RAINBOW as c, i (i)}
							<stop offset={i / (RAINBOW.length - 1)} stop-color={c} />
						{/each}
					</linearGradient>
				</defs>
				<g transform="translate({tz.x},{tz.y}) scale({tz.k})">
					{#each nodes as n (n.bgg_id)}
						<g
							class="bubble"
							class:on={active === n}
							class:dim={active && active !== n}
							data-id={n.bgg_id}
							transform={at(n, frame)}
							tabindex="0"
							role="button"
							aria-label={label(n)}
							aria-expanded={active === n}
							onpointerenter={(e) => onEnter(e, n)}
							onpointerleave={onLeave}
							onclick={(e) => onClick(e, n)}
							onkeydown={(e) => onKey(e, n)}
							onfocus={() => onFocus(n)}
							onblur={onBlur}
						>
							<BubbleBox
								game={n}
								r={n.r}
								fill={THEMES[n.main_theme].color}
								look={LOOK}
								src={boxSrc(n)}
								showBox={n.r * tz.k >= MIN_BOX_R}
							/>
						</g>
					{/each}
					<!-- Theme marks (Claude's design): drawn over the bubbles, outside the layout. -->
					<g class="decor" class:dim={!!active}>
						{#each decorated as n (n.bgg_id)}
							<g transform={at(n, frame)}>
								<BubbleDecor theme={n.main_theme} r={n.r} uid="lsc{n.bgg_id}" animate={!reduced} paused={!visible} />
							</g>
						{/each}
					</g>
					{#if active}
						<!-- Copy of the active bubble on top, so the enlarged one is not hidden by neighbours. -->
						<g class="lift" transform={at(active, frame)} aria-hidden="true">
							<g class="grow">
								<circle class="ring" r={active.r + 2.5} />
								<BubbleBox
									class="face"
									game={active}
									r={active.r}
									fill={THEMES[active.main_theme].color}
									look={LOOK}
									src={boxSrc(active)}
									showBox={active.r * 1.3 * tz.k >= MIN_BOX_R}
								/>
							</g>
						</g>
					{/if}
				</g>
			</svg>

			<div class="controls">
				<button type="button" onclick={() => zoomBy(1.6)} aria-label="Zoom in">+</button>
				<button type="button" onclick={() => zoomBy(1 / 1.6)} aria-label="Zoom out" disabled={tz.k <= 1.01}>−</button>
				{#if tz.k > 1.01}
					<button type="button" class="reset" onclick={zoomReset}>Reset</button>
				{/if}
			</div>

			{#if active && popup}
				<GamePopup
					game={active}
					docked={popup.docked}
					style={popup.style}
					onclose={closeAndRefocus}
					onhover={(v) => {
						overPopup = v;
						if (!v) closeSoon();
						else clearTimeout(closeTimer);
					}}
					bind:linkEl
					bind:height={popH}
				/>
			{/if}
		{/if}
	</div>

	<p class="note">
		Bubble size: number of ratings on BoardGameGeek. Colour: main theme.
		<span class="hint">{narrow ? 'Tap a bubble for details. Pinch to zoom.' : 'Hover or select a bubble for details.'}</span>
	</p>
</section>

<style>
	.landscape {
		--lsc-bg: #ffffff;
		--lsc-ink: #1a1a1a;
		--lsc-muted: #5a554c;
		width: 100%;
		max-width: 1100px;
		margin: 0 auto;
		padding: 0 1rem;
		box-sizing: border-box;
		color: var(--lsc-ink);
	}
	h2 {
		font-size: clamp(1.6rem, 6.5vw, 2.75rem);
		line-height: 1.1;
		margin: 0 0 0.75rem;
		text-align: center;
	}
	.legend {
		list-style: none;
		margin: 0 auto 0.5rem;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.35rem 1rem;
		font-family: var(--font-ui);
		font-size: 0.875rem;
		color: var(--ink);
	}
	.legend li {
		display: flex;
		align-items: center;
		gap: 0.3rem;
	}
	.swatch {
		width: 0.75rem;
		height: 0.75rem;
		border-radius: 50%;
		display: inline-block;
	}
	.map {
		position: relative;
		width: 100%;
		min-height: 18rem;
	}
	svg {
		display: block;
		/* Clip when zoomed in, so bubbles never cover the heading or text around the map. */
		overflow: hidden;
		user-select: none;
		-webkit-user-select: none;
	}
	.bubble {
		cursor: pointer;
		outline: none;
	}
	.bubble :global(.bb-disc) {
		stroke: var(--lsc-bg);
		stroke-width: 1;
	}
	.bubble,
	.decor {
		transition: opacity 0.2s;
	}
	.bubble.dim,
	.decor.dim {
		opacity: 0.7;
	}
	.bubble:focus-visible {
		opacity: 1;
	}
	.bubble:focus-visible :global(.bb-disc) {
		stroke: #1a1a1a;
		stroke-width: 3;
	}
	.lift {
		pointer-events: none;
	}
	.lift .ring {
		fill: #1a1a1a;
	}
	.lift :global(.face .bb-disc) {
		stroke: #fff;
		stroke-width: 1.5;
	}
	.lift .grow {
		transform: scale(1.3);
		transform-box: fill-box;
		transform-origin: center;
		animation: grow 0.18s ease-out;
		filter: drop-shadow(0 3px 6px rgb(0 0 0 / 0.3));
	}
	@keyframes grow {
		from {
			transform: scale(1);
		}
	}
	.controls {
		position: absolute;
		top: 0.25rem;
		right: 0;
		display: flex;
		gap: 0.25rem;
	}
	/* Same plain ink buttons as the opening's controls. */
	.controls button {
		min-width: 2.5rem;
		height: 2.5rem;
		border: 1.5px solid var(--ink);
		border-radius: 999px;
		background: var(--card);
		color: var(--ink);
		font: 600 1.15rem/1 var(--font-ui);
		cursor: pointer;
		transition: background-color 150ms ease;
	}
	.controls button:not(:disabled):hover {
		background: var(--paper-deep);
	}
	.controls .reset {
		font-size: 0.875rem;
		padding: 0 0.85rem;
	}
	.controls button:disabled {
		opacity: 0.4;
		cursor: default;
	}
	.controls button:focus-visible {
		outline: 3px solid var(--focus);
		outline-offset: 2px;
	}
	.note {
		margin: 0.75rem auto 0;
		max-width: 34rem;
		font-family: var(--font-ui);
		font-size: 0.875rem;
		line-height: 1.45;
		color: var(--ink-muted);
		text-align: center;
	}
	.hint {
		display: block;
	}
	@media (prefers-reduced-motion: reduce) {
		.lift .grow {
			animation: none;
		}
		.bubble,
		.decor {
			transition: none;
		}
	}
</style>
