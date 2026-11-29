<!--
	Hand: the big scrapbook cut-out hand that moves things around. Placeholder art.
	Drawn reaching down: the wrist is at the top, the fingers point down.

	Props
	- pose   'open' (reaching) | 'pinch' (holding something)   (default 'open')
	- size   height in px; width is size * 160/230             (default 220)
	- color  skin colour, #rrggbb                               (default SKIN)
	- sleeve sleeve colour, #rrggbb                             (default '#e9d36a')
	- src    optional image URL (e.g. a photo of a real hand, background removed). When set, an
	         <img> replaces the drawing. Use one image per pose: src={pose === 'open' ? a : b}
	- torn   ripped-paper border (needs <ScrapDefs />)          (default true)

	TIP gives the grabbing point (fingertips) as a fraction of the box, per pose, so code can put
	the fingertips exactly on the thing being picked up. A replacement image should keep its
	fingertips near the same point, or update TIP.
-->
<script module>
	export const TIP = { open: [0.5, 0.97], pinch: [0.5, 0.9] };
	export const ASPECT = 160 / 230;
</script>

<script>
	import { SKIN, shade } from './color.js';
	import { TORN_FILTER } from './torn.js';

	let { pose = 'open', size = 220, color = SKIN, sleeve = '#e9d36a', src = null, torn = true } = $props();
	let w = $derived(size * ASPECT);
	let line = $derived(shade(color, -0.3));
</script>

{#if src}
	<img {src} alt="" width={w} height={size} style:object-fit="contain" draggable="false" />
{:else}
	<svg viewBox="0 0 160 230" width={w} height={size} aria-hidden="true" focusable="false" overflow="visible">
		<g filter={torn ? TORN_FILTER : null}>
			<!-- sleeve and wrist -->
			<rect x="46" y="-40" width="68" height="70" rx="6" fill={sleeve} />
			<rect x="46" y="22" width="68" height="10" fill={shade(sleeve, -0.15)} />
			<rect x="54" y="30" width="52" height="46" fill={color} />
			{#if pose === 'pinch'}
				<!-- back of the hand, fingers curled under, thumb and index meeting at the bottom -->
				<rect x="36" y="64" width="88" height="88" rx="30" fill={color} />
				<rect x="88" y="128" width="20" height="40" rx="10" fill={color} transform="rotate(-8 98 148)" />
				<rect x="104" y="122" width="18" height="34" rx="9" fill={color} transform="rotate(-14 113 139)" />
				<rect x="68" y="130" width="22" height="46" rx="11" fill={color} transform="rotate(4 79 153)" />
				<rect x="64" y="140" width="20" height="62" rx="10" fill={color} transform="rotate(14 74 171)" />
				<rect x="26" y="100" width="22" height="88" rx="11" fill={color} transform="rotate(-34 37 144)" />
				<g fill="none" stroke={line} stroke-width="1.6" stroke-linecap="round" opacity="0.6">
					<path d="M86 132 Q88 150 86 160" />
					<path d="M104 128 Q106 140 104 150" />
					<path d="M56 112 Q66 120 70 132" />
				</g>
			{:else}
				<!-- open, reaching hand -->
				<rect x="34" y="64" width="92" height="92" rx="30" fill={color} />
				<rect x="38" y="128" width="21" height="80" rx="10.5" fill={color} transform="rotate(8 48 168)" />
				<rect x="61" y="134" width="21" height="90" rx="10.5" fill={color} transform="rotate(2 71 179)" />
				<rect x="84" y="132" width="20" height="84" rx="10" fill={color} transform="rotate(-4 94 174)" />
				<rect x="105" y="124" width="18" height="66" rx="9" fill={color} transform="rotate(-12 114 157)" />
				<rect x="8" y="92" width="22" height="78" rx="11" fill={color} transform="rotate(38 19 131)" />
				<g fill="none" stroke={line} stroke-width="1.6" stroke-linecap="round" opacity="0.6">
					<path d="M60 140 Q61 160 62 176" />
					<path d="M83 140 Q83 160 83 178" />
					<path d="M104 136 Q103 152 102 168" />
					<path d="M44 96 Q54 110 52 124" />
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
