<!--
	GameBox: a board game box with its name on a paper label. Placeholder art (no real box art).

	Props
	- name     text on the label
	- width, height   size in px. Taller than wide = standing upright (label runs up the spine);
	                  otherwise lying flat (label reads normally).
	- color    box colour, #rrggbb                     (default '#4f8a5b')
	- variant  'box' | 'catan' (orange-red with hexes)  (default 'box')
	- src      optional image URL (photo of the box). When set, an <img> replaces the drawing,
	           stretched to width x height with object-fit: cover.
	- torn     ripped-paper border (needs <ScrapDefs />) (default false: the user's game photos
	           have no torn edges, so the drawn stand-in doesn't either)
-->
<script>
	import { shade } from './color.js';
	import { TORN_FILTER_THIN } from './torn.js';

	let { name = '', width = 60, height = 40, color = '#4f8a5b', variant = 'box', src = null, torn = false } = $props();

	let fill = $derived(variant === 'catan' ? '#d8572a' : color);
	let d = $derived(Math.max(2, Math.min(7, Math.min(width, height) * 0.12)));
	let fw = $derived(Math.max(1, width - d));
	let fh = $derived(Math.max(1, height - d));
	let upright = $derived(fh > fw * 1.25);
	// along = the label's long side, across = its short side
	let along = $derived((upright ? fh : fw) * 0.84);
	let across = $derived((upright ? fw : fh) * 0.7);

	/** Split the name into 1-3 lines and pick the biggest font size that fits. */
	function fit(text, long, short) {
		const words = text.split(' ');
		let best = { lines: [text], size: 0 };
		for (let n = 1; n <= Math.min(3, words.length); n++) {
			const lines = split(words, n);
			const longest = Math.max(...lines.map((l) => l.length));
			const size = Math.min(long / (longest * 0.56), short / (n * 1.18), 15);
			if (size > best.size + 0.4) best = { lines, size };
		}
		return best;
	}
	function split(words, n) {
		const total = words.join(' ').length;
		const lines = [];
		let cur = [];
		for (const w of words) {
			cur.push(w);
			if (lines.length < n - 1 && cur.join(' ').length >= total / n) {
				lines.push(cur.join(' '));
				cur = [];
			}
		}
		if (cur.length) lines.push(cur.join(' '));
		return lines;
	}
	let label = $derived(fit(name, along, across));
	let cx = $derived(fw / 2);
	let cy = $derived(d + fh / 2);
	let hexes = $derived.by(() => {
		if (variant !== 'catan') return [];
		const r = Math.min(fw, fh) * 0.16;
		const out = [];
		for (let i = -1; i <= 1; i++) out.push({ x: cx + i * r * 1.75, y: d + fh * 0.22, r });
		return out;
	});
	const hex = (x, y, r) =>
		Array.from({ length: 6 }, (_, i) => {
			const a = (Math.PI / 3) * i + Math.PI / 6;
			return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`;
		}).join(' ');
</script>

{#if src}
	<img {src} alt="" {width} {height} style:object-fit="cover" draggable="false" />
{:else}
	<svg viewBox="0 0 {width} {height}" {width} {height} aria-hidden="true" focusable="false" overflow="visible">
		<g filter={torn ? TORN_FILTER_THIN : null}>
			<!-- top and side faces for a bit of depth -->
			<polygon points="0,{d} {d},0 {width},0 {fw},{d}" fill={shade(fill, 0.25)} />
			<polygon points="{fw},{d} {width},0 {width},{fh} {fw},{height}" fill={shade(fill, -0.3)} />
			<rect x="0" y={d} width={fw} height={fh} fill={fill} />
			<!-- lid edge -->
			{#if upright}
				<line x1={fw * 0.12} y1={d} x2={fw * 0.12} y2={height} stroke={shade(fill, -0.22)} stroke-width="1" />
			{:else}
				<line x1="0" y1={d + fh * 0.14} x2={fw} y2={d + fh * 0.14} stroke={shade(fill, -0.22)} stroke-width="1" />
			{/if}
			{#each hexes as h, i (i)}
				<polygon points={hex(h.x, h.y, h.r)} fill={['#e9c46a', '#7fb069', '#c97b48'][i]} stroke={shade(fill, -0.35)} stroke-width="0.8" />
			{/each}
			{#if name}
				<g transform="translate({cx} {variant === 'catan' ? d + fh * 0.62 : cy}) rotate({upright ? -90 : 0})">
					<rect
						x={-along / 2 - 2}
						y={-(label.lines.length * label.size * 1.18) / 2 - 2}
						width={along + 4}
						height={label.lines.length * label.size * 1.18 + 4}
						fill="#fffaf0"
						rx="1"
					/>
					<text
						text-anchor="middle"
						font-size={label.size}
						font-weight="700"
						fill="#2a241d"
						font-family="system-ui, sans-serif"
					>
						{#each label.lines as l, i (i)}
							<tspan x="0" y={(i - (label.lines.length - 1) / 2) * label.size * 1.18 + label.size * 0.36}>{l}</tspan>
						{/each}
					</text>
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
