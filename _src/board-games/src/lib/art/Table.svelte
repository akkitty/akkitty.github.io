<!--
	Table: a table seen in perspective from its near end (a trapezoid narrowing away), with seats at
	the head and at the two near sides. Placeholder art.

	Props
	- width, height  px of the table top + front edge + legs  (default 320 x 330)
	- far            far edge width as a fraction of width    (default 0.375)
	- color          wood colour, #rrggbb                     (default '#b5523b')
	- layer          'all' | 'back' (head seat only) | 'front' (table and side seats).
	                 Draw 'back' before the meeple at the head and 'front' after it, so the meeple
	                 stands between its chair and the table.
	- src            optional image URL; an <img> replaces the drawing (layer 'front' / 'all' only)
	- torn           ripped-paper border (needs <ScrapDefs />) (default true)

	Use topPoint(u, v, width, height, far) (module export) to place things on the top:
	u = 0..1 across, v = 0 (far edge) .. 1 (near edge). Returns px inside the box.
-->
<script module>
	export const EDGE = 18; // front edge thickness, px at the default size
	export function topPoint(u, v, width = 320, height = 330, far = 0.375) {
		const topH = height * 0.88 - EDGE;
		const half = (width * (far + (1 - far) * v)) / 2;
		return { x: width / 2 - half + 2 * half * u, y: topH * v };
	}
</script>

<script>
	import { shade } from './color.js';
	import { TORN_FILTER } from './torn.js';

	let { width = 320, height = 330, far = 0.375, color = '#b5523b', layer = 'all', src = null, torn = true } = $props();
	let topH = $derived(height * 0.88 - EDGE);
	let fx = $derived((width * (1 - far)) / 2);
	let chair = '#7a4a2e';
</script>

{#if src && layer !== 'back'}
	<img {src} alt="" {width} {height} draggable="false" />
{:else}
	<svg viewBox="0 0 {width} {height}" {width} {height} aria-hidden="true" focusable="false" overflow="visible">
		<g filter={torn ? TORN_FILTER : null}>
			{#if layer !== 'front'}
				<!-- head chair: its back shows above the far edge -->
				<rect x={width / 2 - 38} y={-118} width="76" height="122" rx="10" fill={chair} />
				<rect x={width / 2 - 28} y={-108} width="56" height="10" rx="4" fill={shade(chair, 0.2)} />
			{/if}
			{#if layer !== 'back'}
				<!-- side stools -->
				<ellipse cx={-14} cy={topH * 0.82} rx="34" ry="14" fill={chair} />
				<rect x={-20} y={topH * 0.82} width="12" height={height - topH * 0.82} fill={shade(chair, -0.25)} />
				<ellipse cx={width + 14} cy={topH * 0.82} rx="34" ry="14" fill={chair} />
				<rect x={width + 8} y={topH * 0.82} width="12" height={height - topH * 0.82} fill={shade(chair, -0.25)} />
				<!-- legs -->
				<rect x="10" y={topH} width="16" height={height - topH} fill={shade(color, -0.35)} />
				<rect x={width - 26} y={topH} width="16" height={height - topH} fill={shade(color, -0.35)} />
				<!-- top and front edge -->
				<polygon points="{fx},0 {width - fx},0 {width},{topH} 0,{topH}" fill={color} />
				<polygon points="0,{topH} {width},{topH} {width},{topH + EDGE} 0,{topH + EDGE}" fill={shade(color, -0.28)} />
				<!-- grain -->
				<g stroke={shade(color, -0.15)} stroke-width="1" opacity="0.5" fill="none">
					<path d="M{width / 2 - 20} 4 L{width * 0.38} {topH - 4}" />
					<path d="M{width / 2 + 18} 4 L{width * 0.64} {topH - 4}" />
				</g>
			{/if}
		</g>
	</svg>
{/if}

<style>
	svg,
	img {
		display: block;
	}
</style>
