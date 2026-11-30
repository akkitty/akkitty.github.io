<script>
	/*
	  One bubble's face for the bubble map: the theme-colour disc with the game's box image on it.
	  Drawn inside an SVG <g> already translated to the bubble centre. Needs <BubbleDefs /> once in the
	  same SVG (for the shared circle clip).

	  look:
	    'coin'    - the box, cropped to a circle, sits inside a ring of the theme colour (paper edge).
	    'sticker' - the whole box, uncropped, sits on the disc like a small paper sticker, slightly
	                tilted; the theme colour shows around it.
	  showBox: false draws the plain disc (used below a size threshold, so tiny bubbles stay readable
	  as colour, and so their images are only fetched once the reader zooms in).
	*/
	/**
	 * @type {{
	 *   game: any, r: number, fill: string, look?: 'coin' | 'sticker', showBox?: boolean,
	 *   src?: string | null, class?: string
	 * }}
	 */
	let { game, r, fill, look = 'coin', showBox = true, src = null, class: cls = '' } = $props();

	const PAPER = 'var(--card, #fffdf8)';

	const has = $derived(showBox && !!src && !!game?.box_w && !!game?.box_h);
	const aspect = $derived(has ? game.box_w / game.box_h : 1);

	// Coin: ring of theme colour about a quarter of the radius; the photo circle inside a hairline of paper.
	const ring = $derived(Math.max(2.2, r * 0.24));
	const edge = $derived(Math.max(0.6, r * 0.045));
	const inner = $derived(Math.max(0, r - ring));

	// Sticker: the box rectangle inscribed in a circle of 0.86 r, with a paper border.
	const rho = $derived(r * 0.86);
	const sw = $derived((2 * rho * aspect) / Math.sqrt(1 + aspect * aspect));
	const sh = $derived((2 * rho) / Math.sqrt(1 + aspect * aspect));
	const border = $derived(Math.max(0.8, r * 0.07));
	// A fixed, per-game tilt between -6 and +6 degrees, so the stickers look stuck on by hand.
	const tilt = $derived((((game?.bgg_id ?? 0) * 37) % 13) - 6);
	// Portrait boxes keep their top (where the title usually is) when cropped to the coin.
	const align = $derived(aspect < 0.9 ? 'xMidYMin slice' : 'xMidYMid slice');
</script>

<g class="bb {cls}">
	<circle class="bb-disc" {r} {fill} />
	{#if has && look === 'coin' && inner > 0}
		<circle class="bb-edge" r={inner} fill={PAPER} />
		<image
			href={src}
			x={-(inner - edge)}
			y={-(inner - edge)}
			width={2 * (inner - edge)}
			height={2 * (inner - edge)}
			preserveAspectRatio={align}
			clip-path="url(#bb-clip-circle)"
			decoding="async"
		/>
	{:else if has && look === 'sticker'}
		<g transform="rotate({tilt})">
			<rect
				class="bb-edge"
				x={-sw / 2}
				y={-sh / 2}
				width={sw}
				height={sh}
				rx={border * 0.6}
				fill={PAPER}
			/>
			<image
				href={src}
				x={-sw / 2 + border}
				y={-sh / 2 + border}
				width={Math.max(0, sw - 2 * border)}
				height={Math.max(0, sh - 2 * border)}
				preserveAspectRatio="xMidYMid slice"
				decoding="async"
			/>
		</g>
	{/if}
</g>

<style>
	image {
		pointer-events: none;
	}
</style>
