<script>
	/*
	  Bubble map lab (dev only): the same 200 games in one of four layouts, for the user to choose from.
	  See /dev/bubbles. Differences from Landscape.svelte:
	  - Bubbles are HTML (absolutely placed buttons), not SVG, so the idle motion, the entrance and the
	    hover run as CSS on the compositor instead of re-rendering 200 SVG nodes on every tick.
	  - The layout is shaped to the stage's aspect ratio, then scaled to fill it (layouts.js).
	  - Hover is immediate (no grow copy, no delay); close waits 120 ms so the pointer can reach the pop-up.
	  variant: 'continent' | 'islands' | 'magnetic' | 'band' | 'magband' (E: D's band with C's physics)
	*/
	import { onMount, tick, untrack } from 'svelte';
	import { asset } from '$app/paths';
	import { THEMES, RING } from '#lib/charts/landscape-layout.js';
	import GamePopup from '#lib/charts/GamePopup.svelte';
	import BubbleDecor from '#lib/charts/BubbleDecor.svelte';
	import { viewport } from '#lib/viewport.svelte.js';
	import { LAYOUTS } from './layouts.js';

	/** @type {{ variant?: string, games?: any[] | null, heading?: string }} */
	let { variant = 'continent', games = null, heading = 'If not catan, then what?' } = $props();

	const MIN_BOX_R = 7;
	const LIFT = 1.28; // hover scale
	const ordered = ['party', ...RING];

	let data = $state.raw(/** @type {any[] | null} */ (null));
	let stage = $state(/** @type {HTMLElement | null} */ (null));
	let W = $state(0);
	let H = $state(0);
	let CH = $state(0); // the stage's height after cropping to the content
	let nodes = $state.raw(/** @type {any[]} */ ([]));
	let labels = $state.raw(/** @type {any[]} */ ([]));
	let vertical = $state(false);
	// No zoom (the user's decision, 2026-11-30: zooming cut the map off in a hard rectangle); the map
	// is drawn big enough to read instead. `tz` stays as the identity so the maths below keeps working.
	const tz = { x: 0, y: 0, k: 1 };
	let active = $state.raw(/** @type {any} */ (null));
	let pinned = $state(false);
	let overPopup = false;
	let popH = $state(320);
	let reduced = $state(false);
	let touch = $state(false);
	let failed = $state(false);
	let entered = $state(false);
	let visible = $state(false);
	let rovingId = $state(/** @type {number | null} */ (null));
	let linkEl = $state(/** @type {HTMLAnchorElement | undefined} */ (undefined));
	let nudges = $state.raw(/** @type {Map<number, [number, number]>} */ (new Map()));

	/** @type {any} */ let layout = null;
	/** @type {ReturnType<typeof setTimeout> | undefined} */ let closeTimer;
	/** @type {{x:number,y:number} | null} */ let pointer = null;

	const narrow = $derived(W < 560);
	const LOOK = $derived(W < 700 ? 'coin' : 'sticker');
	const magnetic = $derived(variant === 'magnetic' || variant === 'magband');
	const isBand = $derived(variant === 'band' || variant === 'magband');
	const showLegend = $derived(variant === 'continent' || variant === 'magnetic');

	function sizeFor(w, vh) {
		if (w < 560) {
			// Phone: the map fills most of the screen's height (the user, 2026-11-30), leaving room for the
			// heading (and legend, where there is one) above it, so the whole map is seen in one screen.
			const room = showLegend ? 150 : 96;
			return Math.round(Math.max(w * 1.3, vh - room));
		}
		const cap = isBand ? 0.7 : 0.8;
		return Math.round(Math.max(480, Math.min(w * 0.62, vh * cap)));
	}

	/* ---------- build ---------- */
	function build() {
		if (!data || !W || !H) return;
		layout?.sim?.stop();
		layout = LAYOUTS[variant](data, W, H);
		vertical = !!layout.vertical;
		trim(layout);
		decorate(layout.nodes);
		nodes = layout.nodes;
		labels = layout.labels;
		runSim();
	}

	/**
	 * When the layout came out wider than tall (or the other way), it fills one direction only: crop
	 * the stage to the content instead of leaving empty bands above and below.
	 */
	function trim(/** @type {any} */ l) {
		let top = Infinity;
		let bottom = -Infinity;
		for (const d of l.nodes) {
			top = Math.min(top, d.y - d.r);
			bottom = Math.max(bottom, d.y + d.r);
		}
		for (const t of l.labels) {
			const below = isBand && !l.vertical;
			top = Math.min(top, below ? t.y : t.y - 26);
			bottom = Math.max(bottom, below ? t.y + 26 : t.y);
		}
		const pad = 16;
		const shift = top - pad;
		if (shift > 4) {
			for (const d of l.nodes) {
				d.y -= shift;
				if (d.hy != null) d.hy -= shift;
			}
			for (const t of l.labels) t.y -= shift;
		}
		CH = Math.min(H, Math.round(bottom - Math.max(0, shift) + pad));
	}

	/** Per-bubble motion values: entrance delay and idle drift, different per variant. */
	function decorate(/** @type {any[]} */ ns) {
		const cx = W / 2;
		const cy = H / 2;
		const maxD = Math.max(...ns.map((d) => Math.hypot(d.x - cx, d.y - cy))) || 1;
		const islandIdx = Object.fromEntries(ordered.map((t, i) => [t, i]));
		for (const d of ns) {
			const j = d.phase ?? Math.random();
			if (isBand) {
				const p = vertical ? d.y / H : d.x / W;
				d.delay = Math.round(760 * p + j * 90);
				// one wave rolling across the band: same period, phase from the position
				d.fd = 7;
				d.fo = -(p * 7 * 1.4) % 7;
				d.ax = 0.5;
				d.ay = 3;
			} else if (variant === 'islands') {
				const k = islandIdx[d.main_theme] ?? 0;
				d.delay = Math.round(k * 70 + 260 * (Math.hypot(d.lx ?? 0, d.ly ?? 0) / 60) ** 0.8 * 0.4 + j * 40);
				// the whole island sways together, like a raft; each bubble a touch out of step
				d.fd = 8 + (k % 3) * 1.3;
				d.fo = -k * 1.7 - j * 0.5;
				d.ax = 2.6;
				d.ay = 2;
			} else {
				const p = Math.hypot(d.x - cx, d.y - cy) / maxD;
				d.delay = Math.round(820 * p ** 0.75 + j * 70);
				d.fd = 5.5 + j * 4;
				d.fo = -j * 9;
				d.ax = (j > 0.5 ? 1 : -1) * (1.4 + j * 1.6);
				d.ay = 1.6 + (1 - j) * 1.4;
			}
		}
	}

	/* ---------- magnetic: live physics ---------- */
	let simT = 0;
	function runSim() {
		const sim = layout?.sim;
		if (!sim) return;
		sim.stop();
		if (!magnetic || reduced || !visible) return;
		sim.force('pointer', pointerForce()).force('breath', breathForce());
		sim.on('tick', paint);
		sim.alpha(0.08).alphaTarget(0.02).restart();
	}
	function pointerForce() {
		function f(alpha) {
			if (!pointer) return;
			const R = Math.max(70, W * 0.06);
			for (const d of nodes) {
				if (d === active) continue;
				const dx = d.x - pointer.x;
				const dy = d.y - pointer.y;
				const dist = Math.hypot(dx, dy) || 1;
				const reach = R + d.r;
				if (dist > reach) continue;
				// the band is packed tighter, so it needs a firmer push to part as visibly as C
				const push = (1 - dist / reach) ** 2 * (isBand ? 3.4 : 2.2);
				d.vx += (dx / dist) * push;
				d.vy += (dy / dist) * push;
			}
		}
		f.initialize = () => {};
		return f;
	}
	function breathForce() {
		function f() {
			simT += 1;
			for (const d of nodes) {
				d.vx += Math.cos(simT * 0.011 + d.phase * 6.28) * 0.018;
				d.vy += Math.sin(simT * 0.008 + d.phase * 9.4) * 0.018;
			}
		}
		f.initialize = () => {};
		return f;
	}
	function paint() {
		for (const d of nodes) {
			if (d.el) d.el.style.transform = `translate3d(${(d.x - d.r).toFixed(1)}px,${(d.y - d.r).toFixed(1)}px,0)`;
		}
	}
	/** A tap or click sends a ripple through the neighbours (magnetic only). */
	function ripple(n) {
		if (!magnetic || reduced || !layout?.sim) return;
		for (const d of nodes) {
			if (d === n) continue;
			const dx = d.x - n.x;
			const dy = d.y - n.y;
			const dist = Math.hypot(dx, dy) || 1;
			const reach = n.r * 4;
			if (dist > reach) continue;
			const k = (1 - dist / reach) * 9;
			d.vx += (dx / dist) * k;
			d.vy += (dy / dist) * k;
		}
		layout.sim.alpha(0.35).restart();
	}
	function onStageMove(e) {
		if (!magnetic || reduced || e.pointerType !== 'mouse' || !stage) return;
		const b = stage.getBoundingClientRect();
		pointer = { x: (e.clientX - b.left - tz.x) / tz.k, y: (e.clientY - b.top - tz.y) / tz.k };
		const sim = layout?.sim;
		if (sim && sim.alpha() < 0.12) sim.alpha(0.12).restart();
	}
	function onStageLeave() {
		pointer = null;
	}

	/** Element registry, so the magnetic variant can move bubbles without re-rendering. */
	function reg(/** @type {HTMLElement} */ el, /** @type {any} */ n) {
		n.el = el;
		return {
			update(/** @type {any} */ m) {
				m.el = el;
			}
		};
	}

	/* ---------- hover: neighbours make room (not magnetic, which uses physics) ---------- */
	$effect(() => {
		const a = active;
		untrack(() => {
			if (!a || magnetic || reduced) return void (nudges = new Map());
			const m = new Map();
			const grow = a.r * (LIFT - 1) + 3;
			for (const d of nodes) {
				if (d === a) continue;
				const dx = d.x - a.x;
				const dy = d.y - a.y;
				const dist = Math.hypot(dx, dy) || 1;
				const gap = dist - a.r - d.r;
				if (gap > grow + 10) continue;
				const k = Math.max(0, grow + 4 - gap * 0.5) * (d.r < a.r ? 1 : 0.6);
				m.set(d.bgg_id, [(dx / dist) * k, (dy / dist) * k]);
			}
			nudges = m;
		});
	});

	/* ---------- pop-up ---------- */
	function open(n, pin = false) {
		clearTimeout(closeTimer);
		if (active && active !== n) release(active);
		active = n;
		pinned = pin || pinned;
		if (magnetic) {
			n.fx = n.x;
			n.fy = n.y;
		}
	}
	function release(n) {
		n.fx = null;
		n.fy = null;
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
		}, 120);
	}
	function onEnter(e, n) {
		if (e.pointerType === 'mouse' && !pinned) open(n);
	}
	function onLeave(e) {
		if (e.pointerType === 'mouse') closeSoon();
	}
	function onClick(e, n) {
		e.stopPropagation();
		ripple(n);
		if (active === n && pinned) close();
		else {
			pinned = false;
			open(n, true);
		}
	}
	function neighbour(n, dx, dy) {
		let best = null;
		let score = Infinity;
		for (const m of nodes) {
			if (m === n) continue;
			const vx = m.x - n.x;
			const vy = m.y - n.y;
			const along = vx * dx + vy * dy;
			if (along <= 0) continue;
			const s = along + Math.abs(vx * dy - vy * dx) * 2;
			if (s < score) {
				score = s;
				best = m;
			}
		}
		return best;
	}
	const ARROWS = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
	function moveFocus(m) {
		if (!m) return;
		rovingId = m.bgg_id;
		m.el?.focus({ preventScroll: true });
	}
	async function onKey(e, n) {
		if (ARROWS[e.key]) {
			e.preventDefault();
			const [dx, dy] = ARROWS[e.key];
			moveFocus(neighbour(n, dx, dy));
		} else if (e.key === 'Home' || e.key === 'End') {
			e.preventDefault();
			moveFocus(e.key === 'Home' ? nodes[0] : nodes[nodes.length - 1]);
		} else if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			pinned = false;
			open(n, true);
			await tick();
			linkEl?.focus?.();
		} else if (e.key === 'Escape') close();
	}
	let quietFocus = false;
	function onFocus(n) {
		rovingId = n.bgg_id;
		if (quietFocus) return void (quietFocus = false);
		if (!pinned) open(n);
	}
	function onBlur() {
		setTimeout(() => {
			if (!document.activeElement?.closest?.('.bl-stage')) closeSoon();
		}, 0);
	}
	function closeAndRefocus() {
		const n = active;
		close();
		if (n?.el) {
			quietFocus = true;
			n.el.focus({ preventScroll: true });
			quietFocus = false;
		}
	}
	function onWindowKey(e) {
		if (e.key === 'Escape' && active) closeAndRefocus();
	}

	const popup = $derived.by(() => {
		if (!active || !W) return null;
		const sx = tz.x + active.x * tz.k;
		const sy = tz.y + active.y * tz.k;
		const rr = active.r * tz.k * LIFT;
		if (narrow) return { docked: true, style: sy > CH * 0.5 ? 'top:0.5rem;bottom:auto' : '' };
		const pw = 240;
		const left = sx + rr + 14 + pw < W ? sx + rr + 14 : Math.max(0, sx - rr - 14 - pw);
		const top = Math.max(0, Math.min(sy - popH / 2, CH - popH));
		// the pop-up grows out of the side that faces the bubble
		const origin = left > sx ? 'left center' : 'right center';
		return { docked: false, style: `left:${left}px;top:${top}px;--bl-origin:${origin}` };
	});

	/* ---------- lifecycle ---------- */
	onMount(() => {
		const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
		reduced = mq.matches;
		touch = window.matchMedia('(hover: none)').matches;
		const onMq = () => {
			reduced = mq.matches;
			runSim();
		};
		mq.addEventListener('change', onMq);
		let cancelled = false;
		if (games) data = games;
		else
			fetch(asset('data/bubble-games.json'))
				.then((r) => {
					if (!r.ok) throw new Error(String(r.status));
					return r.json();
				})
				.then((d) => !cancelled && (data = d))
				.catch(() => !cancelled && (failed = true));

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
					H = sizeFor(w, viewport.height || window.innerHeight);
					W = w;
				},
				lastW ? 200 : 0
			);
		});
		const host = stage?.parentElement;
		if (host) ro.observe(host);
		const io = new IntersectionObserver(
			([entry]) => {
				visible = entry.isIntersecting;
				if (visible && entry.intersectionRatio > 0.2) entered = true;
				runSim();
			},
			{ threshold: [0, 0.2] }
		);
		if (host) io.observe(host);
		return () => {
			cancelled = true;
			mq.removeEventListener('change', onMq);
			ro.disconnect();
			io.disconnect();
			layout?.sim?.stop();
			clearTimeout(closeTimer);
		};
	});

	$effect(() => {
		data;
		W;
		H;
		stage;
		variant;
		if (data && W && H && stage) untrack(build);
	});

	/* ---------- drawing helpers ---------- */
	const colorOf = (/** @type {any} */ n) => THEMES[n.main_theme].swatch;
	const boxSrc = (/** @type {any} */ n) => (n.box ? asset(n.box) : null);
	function sticker(/** @type {any} */ n) {
		const a = n.box_w / n.box_h || 1;
		const rho = n.r * 0.86;
		const w = (2 * rho * a) / Math.sqrt(1 + a * a);
		const h = (2 * rho) / Math.sqrt(1 + a * a);
		const tilt = ((n.bgg_id * 37) % 13) - 6;
		const bw = Math.max(1, n.r * 0.07);
		return `width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;border-width:${bw.toFixed(1)}px;transform:translate(-50%,-50%) rotate(${tilt}deg)`;
	}
	function coin(/** @type {any} */ n) {
		const ring = Math.max(2.2, n.r * 0.24);
		const d = 2 * (n.r - ring);
		return `width:${d.toFixed(1)}px;height:${d.toFixed(1)}px;border-width:${Math.max(0.6, n.r * 0.045).toFixed(1)}px`;
	}
	/** Each theme's most-rated game carries its theme mark (the anchors' marks were too many at once). */
	const decorated = $derived.by(() => {
		const out = new Set();
		for (const t of ordered) {
			const list = nodes.filter((n) => n.main_theme === t);
			if (!list.length) continue;
			out.add(list.reduce((m, n) => (n.num_user_ratings > m.num_user_ratings ? n : m), list[0]).bgg_id);
		}
		return out;
	});
	function label(/** @type {any} */ n) {
		return `${n.name}${n.year ? ` (${n.year})` : ''}. ${THEMES[n.main_theme].label}. ${n.num_user_ratings.toLocaleString('en')} ratings.`;
	}
	function bubbleStyle(/** @type {any} */ n, /** @type {[number, number] | undefined} */ nudge) {
		const s = [
			`width:${(2 * n.r).toFixed(1)}px`,
			`height:${(2 * n.r).toFixed(1)}px`,
			`transform:translate3d(${(n.x - n.r).toFixed(1)}px,${(n.y - n.r).toFixed(1)}px,0)`,
			`--d:${n.delay}ms`,
			`--fd:${n.fd ?? 7}s`,
			`--fo:${n.fo ?? 0}s`,
			`--ax:${(n.ax ?? 2).toFixed(2)}px`,
			`--ay:${(n.ay ?? 2).toFixed(2)}px`,
			`--nx:${nudge ? nudge[0].toFixed(1) : 0}px`,
			`--ny:${nudge ? nudge[1].toFixed(1) : 0}px`
		];
		return s.join(';');
	}
</script>

<svelte:window onkeydown={onWindowKey} />

<section class="bl bl-{variant}" class:bl-band={isBand} class:bl-magnetic={magnetic} aria-labelledby="bl-heading">
	<h2 id="bl-heading">{heading}</h2>

	{#if showLegend}
		<ul class="legend" aria-label="Colour key: main theme">
			{#each ordered as t (t)}
				<li><span class="swatch" style:background={THEMES[t].swatch}></span>{THEMES[t].label}</li>
			{/each}
		</ul>
	{/if}

	{#if failed}
		<p class="failed">The bubble map could not load. Reload the page to try again.</p>
	{/if}

	<div class="mapwrap">
		<div class="host" style:height={CH ? `${CH}px` : H ? `${H}px` : null}>
			<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
			<div
				class="bl-stage"
				class:entered
				class:live={visible && !reduced}
				class:has-active={!!active}
				class:reduced
				bind:this={stage}
				onclick={close}
				onpointermove={onStageMove}
				onpointerleave={onStageLeave}
				role="group"
				aria-label="Bubble map of {nodes.length} board games, grouped by theme. Bubble size shows the number of ratings on BoardGameGeek. Use the arrow keys to move between bubbles."
			>
				<div class="world">
					{#each nodes as n (n.bgg_id)}
						<button
							type="button"
							class="b"
							class:on={active === n}
							class:kin={active && active !== n && active.main_theme === n.main_theme}
							class:decor={decorated.has(n.bgg_id)}
							data-id={n.bgg_id}
							style={bubbleStyle(n, nudges.get(n.bgg_id))}
							tabindex={n.bgg_id === (rovingId ?? nodes[0]?.bgg_id) ? 0 : -1}
							aria-label={label(n)}
							aria-expanded={active === n}
							use:reg={n}
							onpointerenter={(e) => onEnter(e, n)}
							onpointerleave={onLeave}
							onclick={(e) => onClick(e, n)}
							onkeydown={(e) => onKey(e, n)}
							onfocus={() => onFocus(n)}
							onblur={onBlur}
						>
							<span class="nudge">
								<span class="float">
									<span class="face">
										<span class="disc" style:background={colorOf(n)}></span>
										{#if n.box && n.r >= MIN_BOX_R}
											{#if LOOK === 'sticker'}
												<img class="sticker" src={boxSrc(n)} alt="" style={sticker(n)} decoding="async" loading="lazy" draggable="false" />
											{:else}
												<img class="coin" src={boxSrc(n)} alt="" style={coin(n)} decoding="async" loading="lazy" draggable="false" />
											{/if}
										{/if}
										{#if decorated.has(n.bgg_id)}
											{@const E = n.r + Math.max(26, n.r * 0.9)}
											<svg class="mark" width={2 * E} height={2 * E} viewBox="{-E} {-E} {2 * E} {2 * E}" aria-hidden="true">
												<BubbleDecor theme={n.main_theme} r={n.r} uid="bl{n.bgg_id}" animate={!reduced} paused={!visible} />
											</svg>
										{/if}
									</span>
								</span>
							</span>
						</button>
					{/each}

					{#each labels as l (l.theme)}
						<p
							class="name"
							class:below={isBand && !vertical}
							class:row={isBand && vertical}
							style:left="{l.x}px"
							style:top="{l.y}px"
							aria-hidden="true"
						>
							<span class="swatch" style:background={THEMES[l.theme].swatch}></span>{THEMES[l.theme].label}
						</p>
					{/each}
				</div>
			</div>

			{#if active && popup}
				{#key active.bgg_id}
					<div class="pop" class:docked={popup.docked}>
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
					</div>
				{/key}
			{/if}
		</div>
	</div>

	<p class="note">
		Bubble size: number of ratings on BoardGameGeek. Colour: main theme.
		<span class="hint">{narrow || touch ? 'Tap a bubble for details.' : 'Hover or select a bubble for details.'}</span>
	</p>
</section>

<style>
	.bl {
		--ease-out: cubic-bezier(0.23, 1, 0.32, 1);
		--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
		width: 100%;
		color: var(--ink);
		/* stops theme marks at the screen edge from making the page scroll sideways (clip, not hidden, so
		   nothing is cut off vertically) */
		overflow-x: clip;
	}
	h2 {
		font-size: clamp(1.6rem, 6.5vw, 2.75rem);
		line-height: 1.1;
		margin: 0 0 0.75rem;
		padding: 0 var(--gutter);
		text-align: center;
		text-wrap: balance;
	}
	.legend {
		list-style: none;
		max-width: 1100px;
		margin: 0 auto 0.25rem;
		padding: 0 var(--gutter);
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.35rem 1rem;
		font-family: var(--font-ui);
		font-size: 0.875rem;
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
		flex: none;
	}
	.host {
		position: relative;
		width: 100%;
		min-height: 18rem;
	}
	.bl-stage {
		position: absolute;
		inset: 0;
		/* no clipping box: bubbles, marks and the lifted bubble may run over the stage's edge */
		touch-action: pan-y;
		user-select: none;
		-webkit-user-select: none;
		-webkit-tap-highlight-color: transparent;
	}
	.world {
		position: absolute;
		inset: 0;
		transform-origin: 0 0;
	}

	/* ---------- a bubble ---------- */
	.b {
		position: absolute;
		left: 0;
		top: 0;
		padding: 0;
		margin: 0;
		border: 0;
		background: none;
		border-radius: 50%;
		cursor: pointer;
		outline: none;
		contain: layout style;
	}
	.b.decor {
		z-index: 1;
	}
	.b.on {
		z-index: 4;
	}
	.nudge,
	.float,
	.face {
		position: absolute;
		inset: 0;
		display: block;
		border-radius: 50%;
	}
	/* Neighbours make room for the lifted bubble, and settle back. */
	.nudge {
		transform: translate(var(--nx), var(--ny));
		transition: transform 240ms var(--ease-out);
	}
	/* Idle drift: a small loop, each bubble on its own period (continent), the island's (islands) or a
	   wave across the band (band). Runs only while the map is on screen. */
	.float {
		animation: drift var(--fd) ease-in-out var(--fo) infinite;
		animation-play-state: paused;
	}
	.live .float {
		animation-play-state: running;
	}
	.bl-magnetic .float {
		animation: none;
	}
	@keyframes drift {
		0%,
		100% {
			transform: translate(0, 0);
		}
		25% {
			transform: translate(var(--ax), calc(var(--ay) * -1));
		}
		50% {
			transform: translate(0, calc(var(--ay) * -0.4));
		}
		75% {
			transform: translate(calc(var(--ax) * -1), calc(var(--ay) * 0.6));
		}
	}
	.face {
		transition:
			scale 200ms var(--ease-out),
			opacity 160ms ease;
	}
	/* Entrance: once, when the map first comes into view; from the centre outwards (continent,
	   magnetic), island by island, or sweeping along the band. */
	.bl-stage:not(.entered) .face {
		opacity: 0;
	}
	.entered .face {
		animation: arrive 560ms var(--ease-out) var(--d) backwards;
	}
	@keyframes arrive {
		from {
			opacity: 0;
			scale: 0.6;
		}
	}
	.disc {
		position: absolute;
		inset: 0;
		border-radius: 50%;
		/* the white edge the user chose for every bubble */
		outline: 1px solid var(--card);
	}
	.sticker {
		position: absolute;
		left: 50%;
		top: 50%;
		object-fit: cover;
		border: solid var(--card);
		border-radius: 2px;
		background: var(--card);
		box-sizing: border-box;
		pointer-events: none;
	}
	.coin {
		position: absolute;
		left: 50%;
		top: 50%;
		transform: translate(-50%, -50%);
		border-radius: 50%;
		border: solid var(--card);
		object-fit: cover;
		object-position: 50% 0;
		box-sizing: border-box;
		background: var(--card);
		pointer-events: none;
	}
	.mark {
		position: absolute;
		left: 50%;
		top: 50%;
		transform: translate(-50%, -50%);
		overflow: visible;
		pointer-events: none;
	}

	/* ---------- hover, press, focus ---------- */
	.b.on .face {
		scale: 1.28;
	}
	/* Only the lifted bubble floats, so only it casts a shadow. */
	.b.on .disc {
		outline-width: 1.5px;
		box-shadow: 0 8px 22px rgb(50 30 10 / 0.3); /* taste-skill-ignore: lifted on hover */
	}
	.b:active .face {
		scale: 0.96;
		transition-duration: 100ms;
	}
	.b.on:active .face {
		scale: 1.22;
	}
	.b:focus-visible .face {
		outline: 3px solid var(--focus);
		outline-offset: 3px;
	}
	.has-active .b:not(.on) .face {
		opacity: 0.8;
	}
	/* Islands and band: the hovered game's own theme stays bright, the rest step back further. */
	.bl-islands .has-active .b.kin .face,
	.bl-band .has-active .b.kin .face {
		opacity: 0.95;
	}
	.bl-islands .has-active .b:not(.on):not(.kin) .face,
	.bl-band .has-active .b:not(.on):not(.kin) .face {
		opacity: 0.5;
	}

	/* ---------- names on the map (islands, band) ---------- */
	.name {
		position: absolute;
		margin: 0;
		transform: translate(-50%, -100%);
		display: flex;
		align-items: center;
		gap: 0.35rem;
		font-family: var(--font-ui);
		font-size: 0.95rem;
		font-weight: 600;
		line-height: 1.2;
		white-space: nowrap;
		pointer-events: none;
		z-index: 2;
	}
	.name.below {
		transform: translate(-50%, 0);
	}
	.name.row {
		transform: translate(0, -50%);
		background: var(--card);
		padding: 0.15rem 0.45rem 0.15rem 0.35rem;
		font-size: 0.85rem;
		z-index: 3;
	}

	/* ---------- pop-up, notes ---------- */
	.mapwrap {
		position: relative;
	}
	/* The pop-up grows out of the side facing its bubble; a new one after a previous one is instant
	   (the reader is already browsing). */
	.pop :global(.popup) {
		transform-origin: var(--bl-origin, center);
		animation: pop-in 160ms var(--ease-out);
	}
	.pop.docked :global(.popup) {
		animation-name: pop-up;
	}
	@keyframes pop-in {
		from {
			opacity: 0;
			scale: 0.96;
		}
	}
	@keyframes pop-up {
		from {
			opacity: 0;
			translate: 0 8px;
		}
	}
	.note {
		margin: 0.75rem auto 0;
		max-width: 34rem;
		padding: 0 var(--gutter);
		font-family: var(--font-ui);
		font-size: 0.875rem;
		line-height: 1.45;
		color: var(--ink-muted);
		text-align: center;
	}
	.hint {
		display: block;
	}
	.failed {
		margin: 2rem auto;
		text-align: center;
		font-family: var(--font-ui);
		color: var(--ink-muted);
	}

	@media (prefers-reduced-motion: reduce) {
		.float {
			animation: none;
		}
		.entered .face {
			animation-name: fade;
			animation-delay: 0ms;
		}
		.nudge {
			transition: none;
		}
		.pop :global(.popup) {
			animation-name: fade;
		}
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
</style>
