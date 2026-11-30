<!--
	Section 5 · Catan's stats, a compact panel on torn paper (user: "show all catan stats").

	Data: static/data/catan-stats.json, built by _analysis/catan/build_catan_stats.py. No numbers are
	written here; the panel renders nothing until the file has loaded.
	Two groups, each named with its source: Reddit r/boardgames (2015 to Nov 2026) and BoardGameGeek (2021).
	Small encodings: a share bar, a rank strip over all games, two 0–10 rating bars, a 1–5 weight dial,
	meeples for the player count, a playtime scale and the mechanics as tags.

	Motion: bars fill and the dial turns once the panel is on screen. Without JS, or with reduced motion,
	everything is drawn in its final state.

	All wording here is Claude's (listed in NEXT.md "Not the user's").
-->
<script>
	import { onMount } from 'svelte';
	import { asset } from '$app/paths';
	import { prefersReducedMotion } from 'svelte/motion';

	const fmt = (n) => n.toLocaleString('en-US');
	const ord = (n) => {
		const s = ['th', 'st', 'nd', 'rd'];
		const v = n % 100;
		return n + (s[(v - 20) % 10] || s[v] || s[0]);
	};
	const pct = (x, d = 1) => (x * 100).toFixed(d);

	let d = $state(null);
	let failed = $state(false);
	let panel = $state();
	// 'still' = final state (default, also no-JS and reduced motion); 'armed' = collapsed, waiting;
	// 'seen' = animating to the final state.
	let phase = $state('still');

	onMount(() => {
		let io;
		fetch(asset('data/catan-stats.json'))
			.then((r) => {
				if (!r.ok) throw new Error(`catan-stats.json: ${r.status}`);
				return r.json();
			})
			.then((json) => {
				d = json;
				if (prefersReducedMotion.current) return;
				requestAnimationFrame(() => {
					if (!panel) return;
					const r = panel.getBoundingClientRect();
					// Already on screen when it loads: no animation, just show it.
					if (r.top < innerHeight && r.bottom > 0) return;
					phase = 'armed';
					io = new IntersectionObserver(
						(entries) => {
							if (entries.some((e) => e.isIntersecting)) {
								phase = 'seen';
								io.disconnect();
							}
						},
						{ threshold: 0.25 }
					);
					io.observe(panel);
				});
			})
			.catch(() => (failed = true));
		return () => io?.disconnect();
	});

	// Geometry of the small encodings (fractions 0–1).
	let g = $derived(
		d && {
			share: d.rec_share,
			rank: (d.bgg_rank - 1) / (d.meta.bgg_games - 1),
			top: Math.ceil((d.bgg_rank / d.meta.bgg_games) * 100),
			bayes: d.bayes_avg_rating / 10,
			avg: d.avg_rating / 10,
			weight: (d.weight - 1) / 4,
			// Playtime scale 0–180 min.
			pub: d.mfg_playtime / 180,
			comA: d.com_min_playtime / 180,
			comB: d.com_max_playtime / 180,
			seats: Array.from({ length: Math.max(d.max_players, 4) }, (_, i) => i + 1)
		}
	);

	// Weight dial: a half circle from 1 (left) to 5 (right), centre (50, 50), radius 38.
	const R = 38;
	const ARC = Math.PI * R;
	function needle(f) {
		const a = Math.PI * (1 - f);
		return { x: 50 + (R - 12) * Math.cos(a), y: 50 - (R - 12) * Math.sin(a) };
	}

	// Meeple silhouette (same shape as lib/art/Meeple.svelte, flat).
	const BODY =
		'M38 32 Q50 39 62 32 L66 56 L80 97 Q82 106 73 106 L59 106 Q54 106 53 101 L50 88 L47 101 Q46 106 41 106 L27 106 Q18 106 20 97 L34 56 Z';
	const ARM = 'M41 34 L15 42 Q4 46 8 54 Q11 60 19 57 L39 52 Z';
</script>

<div class="stats paper-shadow" bind:this={panel}>
	<div class="paper torn inner" class:armed={phase === 'armed'} class:seen={phase === 'seen'}>
		<h3>Catan in numbers</h3>

		{#if d}
			<h4>On Reddit r/boardgames, 2015 to Nov 2026</h4>
			<div class="grid">
				<div class="tile wide side">
					<p class="fig">#{d.rec_rank}</p>
					<p class="what">
						most recommended game: {fmt(d.rec_comments)} recommendation comments name it,
						{pct(d.rec_share)}% of all {fmt(d.meta.total_rec_comments)}
					</p>
					<div class="track" aria-hidden="true">
						<span class="fill" style:--f={g.share}></span>
					</div>
				</div>
			</div>

			<h4>On BoardGameGeek, 2021 data</h4>
			<div class="grid">
				<div class="tile">
					<p class="fig">{fmt(d.num_user_ratings)}</p>
					<p class="what">user ratings, the {ord(d.rated_rank)} most rated game</p>
				</div>

				<div class="tile">
					<p class="fig">{fmt(d.num_owned)}</p>
					<p class="what">owners, the {ord(d.owned_rank)} most owned game</p>
				</div>

				<div class="tile">
					<p class="fig">#{d.bgg_rank}</p>
					<p class="what">BGG rank of {fmt(d.meta.bgg_games)} games, in the top {g.top}%</p>
					<div class="strip" aria-hidden="true">
						<div class="track"><span class="pin" style:--f={g.rank}></span></div>
						<div class="ends"><span>#1</span><span>#{fmt(d.meta.bgg_games)}</span></div>
					</div>
				</div>

				<div class="tile">
					<p class="fig">{d.bayes_avg_rating.toFixed(2)}</p>
					<p class="what">BGG rating (Bayesian average) out of 10</p>
					<div class="pair" aria-hidden="true">
						<div class="track"><span class="fill" style:--f={g.bayes}></span></div>
						<div class="track soft"><span class="fill" style:--f={g.avg}></span></div>
					</div>
					<p class="what">average user rating {d.avg_rating.toFixed(2)}</p>
				</div>

				<div class="tile">
					<p class="fig">{d.weight.toFixed(2)}<span class="of">&nbsp;/ 5</span></p>
					<p class="what">complexity (weight), from 1 light to 5 heavy</p>
					<svg class="dial" viewBox="0 0 100 66" aria-hidden="true" style:--f={g.weight}>
						<path class="arc-bg" d="M12 50 A38 38 0 0 1 88 50" pathLength={ARC} />
						<path
							class="arc"
							d="M12 50 A38 38 0 0 1 88 50"
							stroke-dasharray="{ARC} {ARC}"
							style:--len={ARC}
						/>
						<g class="needle">
							<line x1="50" y1="50" x2={needle(g.weight).x} y2={needle(g.weight).y} />
							<circle cx="50" cy="50" r="3.5" />
						</g>
						<text x="12" y="65" text-anchor="middle">1</text>
						<text x="88" y="65" text-anchor="middle">5</text>
					</svg>
				</div>

				<div class="tile">
					<p class="fig">{d.min_players}–{d.max_players}</p>
					<p class="what">players, best with {d.best_players}</p>
					<div class="seats" aria-hidden="true">
						{#each g.seats as n (n)}
							{@const on = n >= d.min_players && n <= d.max_players}
							<span class="seat" class:on class:best={n === d.best_players}>
								<svg viewBox="-6 -4 112 110">
									<path d={BODY} />
									<path d={ARM} />
									<path d={ARM} transform="translate(100 0) scale(-1 1)" />
									<circle cx="50" cy="19" r="15" />
								</svg>
								<span class="n">{n}</span>
							</span>
						{/each}
					</div>
				</div>

				<div class="tile">
					<p class="fig">{d.mfg_playtime}<span class="of">&nbsp;min</span></p>
					<p class="what">
						on the box; players report {d.com_min_playtime}–{d.com_max_playtime} min
					</p>
					<div class="strip" aria-hidden="true">
						<div class="track time">
							<span class="band" style:--a={g.comA} style:--b={g.comB}></span>
							<span class="pin" style:--f={g.pub}></span>
						</div>
						<div class="ends ticks"><span>0</span><span>1 h</span><span>2 h</span><span>3 h</span></div>
					</div>
				</div>

				<div class="tile">
					<p class="fig">{d.year_published}</p>
					<p class="what">year published</p>
				</div>

				<div class="tile wide">
					<p class="fig small-fig">{d.mechanics.length} mechanics</p>
					<ul class="tags">
						{#each d.mechanics as m (m)}<li>{m}</li>{/each}
					</ul>
					<p class="fig small-fig">
						{d.themes.length === 1 ? 'Theme' : 'Themes'}
					</p>
					<ul class="tags">
						{#each d.themes as t (t)}<li class="theme">{t}</li>{/each}
					</ul>
				</div>
			</div>

			<p class="source">
				Sources: BoardGameGeek data, 2021 (Kaggle, threnjen), {fmt(d.meta.bgg_games)} games without
				duplicate editions; Reddit r/boardgames recommendation threads, 2015 to Nov 2026.
			</p>
		{:else if failed}
			<p class="what failed">The Catan stats could not load. Reload the page to try again.</p>
		{:else}
			<div class="loading" aria-hidden="true"></div>
		{/if}
	</div>
</div>

<style>
	.stats {
		--mark: var(--catan-red);
		--mark-soft: #d9a39a;
		--track: #ece4d6;
		/* A little wider than the reading column on big screens, never wider than the screen. */
		--w: min(46rem, calc(100vw - 2 * var(--gutter)));
		width: var(--w);
		margin-inline: calc((100% - var(--w)) / 2);
	}

	.inner {
		padding: calc(var(--tear-size) + 0.6rem) calc(var(--tear-size) + 0.55rem) calc(var(--tear-size) + 0.5rem);
		font-family: var(--font-ui);
		color: var(--ink);
		font-variant-numeric: tabular-nums;
	}

	h3 {
		font-family: var(--font-body);
		font-size: var(--step-1);
		margin: 0 0 0.35rem;
	}
	h4 {
		font-size: 0.8125rem;
		font-weight: 600;
		color: var(--ink-muted);
		margin: 0.55rem 0 0.35rem;
		line-height: 1.3;
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 6px;
	}

	.tile {
		background: var(--paper);
		border-radius: 4px;
		padding: 0.45rem 0.55rem 0.5rem;
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		min-width: 0;
	}
	.tile.wide {
		grid-column: 1 / -1;
	}
	/* Figure beside its words, bar underneath both. */
	.tile.side {
		display: grid;
		grid-template-columns: auto 1fr;
		align-items: center;
		column-gap: 0.7rem;
		row-gap: 0.4rem;
	}
	.tile.side .fig {
		font-size: 1.9rem;
	}
	.tile.side .track {
		grid-column: 1 / -1;
	}

	p {
		margin: 0;
	}
	.fig {
		font-family: var(--font-display);
		font-size: 1.35rem;
		line-height: 1.05;
		font-variant-numeric: tabular-nums;
		letter-spacing: -0.01em;
	}
	.fig .of {
		font-family: var(--font-ui);
		font-size: 0.8125rem;
		font-weight: 600;
		letter-spacing: 0;
		color: var(--ink-muted);
	}
	.small-fig {
		font-size: 0.95rem;
	}
	.what {
		font-size: 0.75rem;
		line-height: 1.3;
		color: var(--ink-muted);
	}

	/* ---------- bars and strips ---------- */
	.track {
		position: relative;
		/* the pin moves in track widths (cqw) with a transform */
		container-type: inline-size;
		height: 8px;
		border-radius: 4px;
		background: var(--track);
		margin-top: auto;
	}
	.fill {
		position: absolute;
		inset: 0 auto 0 0;
		width: calc(var(--f) * 100%);
		min-width: 3px;
		border-radius: 0 4px 4px 0;
		background: var(--mark);
		transform-origin: left center;
		transition: transform 900ms cubic-bezier(0.25, 0.7, 0.2, 1);
	}
	.track.soft .fill {
		background: var(--mark-soft);
	}
	.pair {
		display: grid;
		gap: 3px;
		margin-top: auto;
	}
	.pair .track {
		height: 6px;
		margin: 0;
	}

	.strip {
		margin-top: auto;
		padding-top: 0.15rem;
	}
	.pin {
		position: absolute;
		top: -3px;
		bottom: -3px;
		left: 0;
		width: 4px;
		border-radius: 2px;
		background: var(--mark);
		transform: translateX(calc(var(--f) * 100cqw - 1px));
	}
	.band {
		position: absolute;
		inset-block: 0;
		left: calc(var(--a) * 100%);
		width: calc((var(--b) - var(--a)) * 100%);
		background: var(--mark-soft);
		border-radius: 2px;
		transform-origin: left center;
		transition: transform 900ms cubic-bezier(0.25, 0.7, 0.2, 1);
	}
	.ends {
		display: flex;
		justify-content: space-between;
		margin-top: 3px;
		font-size: 0.6875rem;
		color: var(--ink-muted);
		font-variant-numeric: tabular-nums;
	}
	/* 0, 1 h, 2 h, 3 h sit under thirds of the 0–180 min scale. */
	.ends.ticks span {
		width: 0;
		display: flex;
		justify-content: center;
		white-space: nowrap;
	}
	.ends.ticks span:first-child {
		justify-content: flex-start;
	}
	.ends.ticks span:last-child {
		justify-content: flex-end;
	}

	/* ---------- weight dial ---------- */
	.dial {
		width: 100%;
		max-width: 5.25rem;
		margin: auto auto 0;
		overflow: visible;
	}
	.dial path {
		fill: none;
		stroke-width: 8;
		stroke-linecap: round;
	}
	.arc-bg {
		stroke: var(--track);
	}
	.arc {
		stroke: var(--mark);
		stroke-dashoffset: calc(var(--len) * (1 - var(--f)));
		transition: stroke-dashoffset 900ms cubic-bezier(0.25, 0.7, 0.2, 1);
	}
	.needle {
		transform-origin: 50px 50px;
		transition: transform 900ms cubic-bezier(0.25, 0.7, 0.2, 1);
	}
	.needle line {
		stroke: var(--ink);
		stroke-width: 2.5;
		stroke-linecap: round;
	}
	.needle circle {
		fill: var(--ink);
	}
	.dial text {
		font-size: 11px;
		fill: var(--ink-muted);
	}

	/* ---------- player meeples ---------- */
	.seats {
		display: flex;
		gap: 0.35rem;
		margin-top: auto;
	}
	.seat {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1px;
		font-size: 0.6875rem;
		color: var(--ink-muted);
		font-variant-numeric: tabular-nums;
	}
	.seat svg {
		width: 20px;
		height: 20px;
		fill: var(--track);
		transition:
			transform 500ms cubic-bezier(0.3, 1.6, 0.5, 1),
			opacity 400ms ease;
	}
	.seat.on svg {
		fill: var(--mark-soft);
	}
	.seat.best svg {
		fill: var(--mark);
	}
	.seat.best .n {
		color: var(--ink);
		font-weight: 700;
	}

	/* ---------- tags ---------- */
	.tags {
		list-style: none;
		margin: 0.1rem 0 0.35rem;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}
	.tags:last-child {
		margin-bottom: 0;
	}
	.tags li {
		background: var(--card);
		border-radius: 3px;
		padding: 0.15rem 0.45rem;
		font-size: 0.75rem;
		line-height: 1.35;
	}
	.tags li.theme {
		display: flex;
		align-items: center;
		gap: 0.35rem;
	}
	.tags li.theme::before {
		content: '';
		width: 0.6rem;
		height: 0.6rem;
		border-radius: 50%;
		background: var(--theme-economic);
	}

	.source {
		margin-top: 0.5rem;
		font-size: 0.6875rem;
		line-height: 1.3;
		color: var(--ink-muted);
	}

	.loading {
		min-height: 30rem;
	}

	/* ---------- entrance: collapsed while armed, animating once seen ---------- */
	.armed .fill,
	.armed .band {
		transform: scaleX(0);
	}
	.armed .pin {
		transform: translateX(100cqw);
		opacity: 0;
	}
	.armed .arc {
		stroke-dashoffset: var(--len);
	}
	.armed .needle {
		transform: rotate(calc(var(--f) * -180deg));
	}
	.armed .seat svg {
		transform: translateY(6px);
		opacity: 0;
	}
	.seen .seat:nth-child(2) svg {
		transition-delay: 70ms;
	}
	.seen .seat:nth-child(3) svg {
		transition-delay: 140ms;
	}
	.seen .seat:nth-child(4) svg {
		transition-delay: 210ms;
	}
	.pin {
		transition:
			transform 900ms cubic-bezier(0.25, 0.7, 0.2, 1),
			opacity 300ms ease;
	}
	.failed {
		margin: 0.25rem 0 0.5rem;
	}

	@media (min-width: 700px) {
		.inner {
			padding: calc(var(--tear-size) + 0.9rem) calc(var(--tear-size) + 1.1rem) calc(var(--tear-size) + 0.7rem);
		}
		.grid {
			grid-template-columns: repeat(4, minmax(0, 1fr));
			gap: 8px;
		}
		.tile {
			padding: 0.65rem 0.75rem 0.7rem;
		}
		.fig {
			font-size: 1.6rem;
		}
		.fig.small-fig {
			font-size: 1.05rem;
		}
		.tile.side .fig {
			font-size: 2.1rem;
		}
		.what,
		.tags li {
			font-size: 0.8125rem;
		}
		h4 {
			font-size: 0.875rem;
		}
		.source {
			font-size: 0.75rem;
		}
		.loading {
			min-height: 22rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.fill,
		.band,
		.pin,
		.arc,
		.needle,
		.seat svg {
			transition: none !important;
		}
	}
</style>
