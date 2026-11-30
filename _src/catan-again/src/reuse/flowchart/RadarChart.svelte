<!--
	Radar (triangle) of complexity, playtime and player count for one game, with the gateway game drawn behind
	it as a dashed outline. Geometry and scales: radar.js (plain JS, reused by the React site).
	DRAFT: the legend wording and the scales are Claude's.

	<RadarChart game={row} reference={gatewayRow} />     the game, compared with the gateway
	<RadarChart game={gatewayRow} />                      the gateway on its own
-->
<script>
	import { radarShape, radarGrid, radarSummary } from './radar.js';

	let { game, reference = null, size = 220 } = $props();

	const opts = $derived({ size, pad: 46 });
	const grid = $derived(radarGrid(opts));
	const shape = $derived(radarShape(game, opts));
	const ref = $derived(reference && reference.bgg_id !== game.bgg_id ? radarShape(reference, opts) : null);
	const summary = $derived(radarSummary(game, ref ? reference : null));
</script>

<figure class="radar">
	<svg viewBox="0 0 {size} {size}" width={size} height={size} role="img" aria-label={summary}>
		{#each grid.rings as pts, i (i)}
			<polygon class="ring" points={pts} />
		{/each}
		{#each grid.spokes as s (s.key)}
			<line class="spoke" x1={s.from.x} y1={s.from.y} x2={s.to.x} y2={s.to.y} />
		{/each}
		{#each grid.labels as l (l.key)}
			<text class="axis" x={l.x} y={l.y} text-anchor={l.anchor} dominant-baseline="middle">{l.label}</text>
		{/each}

		{#if ref}
			<polygon class="ref" points={ref.points} />
		{/if}
		<polygon class="shape" points={shape.points} />
		{#each shape.vertices as v (v.key)}
			<circle class="dot" cx={v.x} cy={v.y} r="4" />
			<!-- bigger invisible hit target for the hover tooltip -->
			<circle class="hit" cx={v.x} cy={v.y} r="12"><title>{v.text}</title></circle>
		{/each}
	</svg>
	{#if ref}
		<figcaption class="legend">
			<span><i class="key key-game" aria-hidden="true"></i>{game.name}</span>
			<span><i class="key key-ref" aria-hidden="true"></i>{reference.name}</span>
		</figcaption>
	{/if}
</figure>

<style>
	.radar {
		margin: 0.6rem 0 0;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.3rem;
	}
	svg {
		display: block;
		max-width: 100%;
		height: auto;
		overflow: visible;
	}
	.ring {
		fill: none;
		stroke: var(--rule);
		stroke-width: 1;
	}
	.spoke {
		stroke: var(--rule);
		stroke-width: 1;
	}
	.axis {
		fill: var(--ink-muted);
		font-size: 11px;
		font-family: var(--font-ui, inherit);
	}
	.ref {
		fill: none;
		stroke: var(--ink-muted);
		stroke-width: 2;
		stroke-dasharray: 5 4;
		stroke-linejoin: round;
	}
	.shape {
		fill: color-mix(in srgb, var(--meeple-blue) 18%, transparent);
		stroke: var(--meeple-blue);
		stroke-width: 2;
		stroke-linejoin: round;
	}
	.dot {
		fill: var(--meeple-blue);
		stroke: var(--card);
		stroke-width: 2;
	}
	.hit {
		fill: transparent;
		cursor: help;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem 0.9rem;
		font-size: var(--step--1);
		color: var(--ink);
	}
	.legend span {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
	}
	.key {
		display: inline-block;
		width: 1.4rem;
		height: 0;
		border-top: 2px solid var(--meeple-blue);
	}
	.key-ref {
		border-top: 2px dashed var(--ink-muted);
	}
</style>
