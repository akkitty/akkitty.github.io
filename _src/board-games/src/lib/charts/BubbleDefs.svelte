<script>
	/*
	  Shared <defs> for BubbleBox (and the party rainbow fill). Put once inside the map's <svg>.
	  rainbowId: also emit the party rainbow gradient under this id (null to skip, e.g. when the
	  host SVG already has one).
	*/
	import { RAINBOW } from './landscape-layout.js';

	/** @type {{ rainbowId?: string | null }} */
	let { rainbowId = null } = $props();
</script>

<defs>
	<!-- A circle in the element's own box: one clip for every bubble's box image. -->
	<clipPath id="bb-clip-circle" clipPathUnits="objectBoundingBox">
		<circle cx="0.5" cy="0.5" r="0.5" />
	</clipPath>
	{#if rainbowId}
		<linearGradient id={rainbowId} x1="0" y1="0" x2="1" y2="1">
			{#each RAINBOW as c, i (i)}
				<stop offset={i / (RAINBOW.length - 1)} stop-color={c} />
			{/each}
		</linearGradient>
	{/if}
</defs>
