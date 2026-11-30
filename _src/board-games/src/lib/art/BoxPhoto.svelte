<!--
	BoxPhoto: a cut-out photo of a game box (alpha edges kept as they are, not masked to a
	rectangle), stretched to width x height. Falls back to the drawn GameBox if the image fails.

	Props
	- src            image URL
	- width, height  px of the box as placed (after turning)
	- rotate         0 | 90 | -90 | 180: turn the photo (deg, clockwise) before fitting it; with
	                 ±90 the photo's long side runs along height
	- name, color    for the GameBox fallback
	- eager          load at once (default true); false = loading="lazy"
	- turn           when src changes (spine to lid, or back), the new photo turns in like a box
	                 being turned over (default true; pass false under reduced motion: it just swaps)
-->
<script>
	import GameBox from './GameBox.svelte';

	let { src, width, height, rotate = 0, name = '', color = '#4f8a5b', eager = true, turn = true } = $props();

	let failedSrc = $state(null); // remember which src failed, so a new src gets a fresh try
	let failed = $derived(failedSrc === src);
	let quarter = $derived(Math.abs(rotate) === 90);
	let iw = $derived(quarter ? height : width);
	let ih = $derived(quarter ? width : height);

	// The new face tips in about its horizontal middle, as a box laid down onto its back would.
	function turnIn(node, { on }) {
		return {
			duration: on ? 340 : 0,
			css: (t) => `transform: perspective(500px) rotateX(${(1 - t) * 80}deg)`
		};
	}
</script>

<span class="photo" style:width="{width}px" style:height="{height}px">
	{#if src && !failed}
		{#key src}
			<img
				{src}
				alt=""
				draggable="false"
				decoding="async"
				loading={eager ? 'eager' : 'lazy'}
				width={Math.round(iw)}
				height={Math.round(ih)}
				style:width="{iw}px"
				style:height="{ih}px"
				style:left="{(width - iw) / 2}px"
				style:top="{(height - ih) / 2}px"
				style:rotate={rotate ? `${rotate}deg` : null}
				onerror={() => (failedSrc = src)}
				in:turnIn={{ on: turn }}
			/>
		{/key}
	{:else}
		<GameBox {name} {color} {width} {height} />
	{/if}
</span>

<style>
	.photo {
		/* a block, so the button around it takes the box's size */
		display: block;
		position: relative;
	}
	img {
		position: absolute;
		display: block;
		/* app.css caps images at 100% of their parent; boxes are sized here, so lift the cap */
		max-width: none;
		max-height: none;
		object-fit: fill;
		transform-origin: 50% 50%;
		user-select: none;
		-webkit-user-drag: none;
	}
</style>
