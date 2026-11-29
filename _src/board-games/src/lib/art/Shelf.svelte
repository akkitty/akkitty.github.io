<!--
	Shelf: a three-tier bookshelf. Placeholder art.

	Props
	- width, height  px (designed at 380 x 470). The drawing keeps its board and wall thickness and
	                 grows or shrinks sideways with the width/height ratio (the opening uses a
	                 narrower shelf); SLOTS scale with width and height.
	- color          wood colour, #rrggbb                (default '#a9553d')
	- games          optional [{ name, color }] to draw boxes in SLOTS order. Leave empty when the
	                 boxes are drawn separately (the opening draws them as buttons on top).
	- src            optional image URL; an <img> replaces the drawn shelf (games still go on top)
	- torn           ripped-paper border (needs <ScrapDefs />)  (default true)

	SLOTS (module export) lists the 20 box places at the 380 x 470 design size: centre x/y,
	width, height, tier. Uprights are taller than wide; flat boxes are stacked in threes.
	The bottom-left of the bottom tier is left empty for the meeple standing in front.
	These are generic placeholder places; the opening sizes its boxes from the real games (photos
	and cm) in components/opening/timeline.js, using TIER_FLOOR and WALL.
-->
<script module>
	export const BASE = { width: 380, height: 470 };
	/** y of each tier's floor at the design height (470), and the side wall thickness */
	export const TIER_FLOOR = [152, 304, 456];
	export const WALL = 12;

	function tier(t, x0, items) {
		const out = [];
		let x = x0;
		for (const it of items) {
			if (it.stack) {
				// a stack of flat boxes, widths given, each 38 high
				const sw = Math.max(...it.stack);
				it.stack.forEach((bw, i) => {
					out.push({ x: x + sw / 2, y: TIER_FLOOR[t] - 19 - i * 38, w: bw, h: 38, tier: t });
				});
				x += sw + 4;
			} else {
				const [bw, bh] = it;
				out.push({ x: x + bw / 2, y: TIER_FLOOR[t] - bh / 2, w: bw, h: bh, tier: t });
				x += bw + 4;
			}
		}
		return out;
	}

	export const SLOTS = [
		...tier(0, 14, [[46, 124], [44, 104], { stack: [116, 106, 110] }, [42, 88], [44, 112], [40, 76]]),
		...tier(1, 14, [[44, 118], [46, 126], [42, 106], [44, 92], [42, 112], { stack: [116, 108, 112] }]),
		...tier(2, 172, [[46, 122], [44, 110], [46, 126], [42, 100]])
	];
</script>

<script>
	import { shade } from './color.js';
	import { TORN_FILTER } from './torn.js';
	import GameBox from './GameBox.svelte';

	let { width = BASE.width, height = BASE.height, color = '#a9553d', games = [], src = null, torn = true } = $props();
	let sx = $derived(width / BASE.width);
	let sy = $derived(height / BASE.height);
	// the drawing's width in design units (its height is always 470 of them)
	let vw = $derived(width / sy);
</script>

<div class="shelf" style:width="{width}px" style:height="{height}px">
	{#if src}
		<img {src} alt="" {width} {height} draggable="false" />
	{:else}
		<svg viewBox="0 0 {vw} 470" {width} {height} preserveAspectRatio="none" aria-hidden="true" focusable="false" overflow="visible">
			<g filter={torn ? TORN_FILTER : null}>
				<rect x="0" y="0" width={vw} height="470" fill={shade(color, -0.1)} />
				<rect x="12" y="12" width={vw - 24} height="444" fill={shade(color, -0.45)} />
				<!-- soft shadow at the back of each tier -->
				{#each [12, 164, 316] as y (y)}
					<rect x="12" {y} width={vw - 24} height="14" fill="#000" opacity="0.18" />
				{/each}
				<!-- tier boards: double lines, as in the sketch -->
				{#each [152, 304] as y (y)}
					<rect x="0" {y} width={vw} height="12" fill={color} />
					<line x1="0" y1={y + 1} x2={vw} y2={y + 1} stroke={shade(color, 0.3)} stroke-width="1.5" />
					<line x1="0" y1={y + 11} x2={vw} y2={y + 11} stroke={shade(color, -0.35)} stroke-width="1.5" />
				{/each}
				<rect x="0" y="456" width={vw} height="14" fill={color} />
				<rect x="0" y="0" width={vw} height="12" fill={color} />
				<rect x="0" y="0" width="12" height="470" fill={shade(color, 0.08)} />
				<rect x={vw - 12} y="0" width="12" height="470" fill={shade(color, -0.15)} />
			</g>
		</svg>
	{/if}
	{#each games as g, i (i)}
		{@const s = SLOTS[i]}
		{#if s}
			<div class="box" style:left="{(s.x - s.w / 2) * sx}px" style:top="{(s.y - s.h / 2) * sy}px">
				<GameBox name={g.name} color={g.color} width={s.w * sx} height={s.h * sy} />
			</div>
		{/if}
	{/each}
</div>

<style>
	.shelf {
		position: relative;
	}
	svg,
	img {
		display: block;
	}
	.box {
		position: absolute;
	}
</style>
