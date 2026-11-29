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
-->
<script>
	import GameBox from './GameBox.svelte';

	let { src, width, height, rotate = 0, name = '', color = '#4f8a5b', eager = true } = $props();

	let failedSrc = $state(null); // remember which src failed, so a new src gets a fresh try
	let failed = $derived(failedSrc === src);
	let quarter = $derived(Math.abs(rotate) === 90);
	let iw = $derived(quarter ? height : width);
	let ih = $derived(quarter ? width : height);
</script>

<span class="photo" style:width="{width}px" style:height="{height}px">
	{#if src && !failed}
		<img
			{src}
			alt=""
			draggable="false"
			decoding="async"
			loading={eager ? 'eager' : 'lazy'}
			style:width="{iw}px"
			style:height="{ih}px"
			style:left="{(width - iw) / 2}px"
			style:top="{(height - ih) / 2}px"
			style:transform={rotate ? `rotate(${rotate}deg)` : null}
			onerror={() => (failedSrc = src)}
		/>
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
