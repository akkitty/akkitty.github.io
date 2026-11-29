<!--
	Meeple: a wooden player token, placeholder art.

	Props
	- color  'blue' | 'green' | 'red' or any #rrggbb      (default 'blue')
	- pose   'standing' | 'carrying' (arms straight out) | 'distraught' (head in hands)
	- size   height in px; width is size * 112/110      (default 120)
	- src    optional image URL. When set, the drawing is replaced by <img src>, so a photo or
	         drawing can be swapped in. Pass a different src per pose, e.g.
	         src={{ standing: '/art/meeple-blue.png', distraught: '/art/meeple-sad.png' }}[pose]
	- torn   ripped-paper border (needs <ScrapDefs /> on the page)   (default true)

	The token's feet are at the bottom centre of the box, so positioning code can treat
	(left + width/2, top + height) as where it stands. ARM_POINT gives where the hands are.
-->
<script module>
	/** Where each hand is, as a fraction of the box (x from left, y from top), per pose. */
	export const ARM_POINT = {
		standing: { left: [0.12, 0.54], right: [0.88, 0.54] },
		carrying: { left: [0.08, 0.43], right: [0.92, 0.43] },
		distraught: { left: [0.37, 0.22], right: [0.63, 0.22] }
	};
	export const ASPECT = 112 / 110;
</script>

<script>
	import { MEEPLE, shade } from './color.js';
	import { TORN_FILTER } from './torn.js';

	let { color = 'blue', pose = 'standing', size = 120, src = null, torn = true } = $props();

	const uid = $props.id();
	let fill = $derived(MEEPLE[color]?.fill ?? color);
	let w = $derived(size * ASPECT);

	const BODY =
		'M38 32 Q50 39 62 32 L66 56 L80 97 Q82 106 73 106 L59 106 Q54 106 53 101 L50 88 L47 101 Q46 106 41 106 L27 106 Q18 106 20 97 L34 56 Z';
	const ARMS = {
		standing: 'M41 34 L15 42 Q4 46 8 54 Q11 60 19 57 L39 52 Z',
		carrying: 'M41 34 L10 35 Q2 36 2 43 Q3 50 10 49 L38 50 Z',
		distraught: 'M38 44 L18 47 Q11 47 11 41 Q11 37 15 34 L29 17 Q33 12 38 15 Q42 19 39 24 L29 37 L40 37 Z'
	};
	let head = $derived(pose === 'distraught' ? { cx: 50, cy: 23, r: 15 } : { cx: 50, cy: 19, r: 15 });
	let arm = $derived(ARMS[pose] ?? ARMS.standing);
</script>

{#if src}
	<img {src} alt="" width={w} height={size} style:object-fit="contain" draggable="false" />
{:else}
	<svg viewBox="-6 -4 112 110" width={w} height={size} aria-hidden="true" focusable="false" overflow="visible">
		<defs>
			<clipPath id="{uid}-clip">
				{@render silhouette()}
			</clipPath>
			<linearGradient id="{uid}-face" x1="0" y1="0" x2="1" y2="1">
				<stop offset="0" stop-color={shade(fill, 0.22)} />
				<stop offset="0.55" stop-color={fill} />
				<stop offset="1" stop-color={shade(fill, -0.12)} />
			</linearGradient>
		</defs>
		<g filter={torn ? TORN_FILTER : null}>
			<!-- side faces: the silhouette repeated a few times down and to the right -->
			{#each [4, 3, 2, 1] as i (i)}
				<g transform="translate({i * 1.1} {i * 0.8})" fill={shade(fill, -0.42 + i * 0.03)}>
					{@render silhouette()}
				</g>
			{/each}
			<g fill="url(#{uid}-face)">
				{@render silhouette()}
			</g>
			<!-- faint wood grain on the front face -->
			<g clip-path="url(#{uid}-clip)" fill="none" stroke={shade(fill, -0.25)} stroke-opacity="0.35" stroke-width="0.8">
				<path d="M20 30 Q50 40 82 28" />
				<path d="M14 52 Q50 62 88 50" />
				<path d="M24 76 Q50 84 78 74" />
				<path d="M30 96 Q50 100 70 95" />
				<path d="M38 10 Q50 16 62 9" />
			</g>
			<g fill="none" stroke={shade(fill, 0.45)} stroke-opacity="0.55" stroke-width="1.2" stroke-linecap="round">
				<path d="M40 12 Q44 7 50 6" />
			</g>
			{#if pose === 'distraught'}
				<!-- arms and hands drawn again on top, outlined, so the hands read as covering the face -->
				<g fill="url(#{uid}-face)" stroke={shade(fill, -0.38)} stroke-width="1.1" stroke-linejoin="round">
					<path d={arm} />
					<path d={arm} transform="matrix(-1 0 0 1 100 0)" />
					<ellipse cx="36" cy="20" rx="6" ry="8.5" transform="rotate(-20 36 20)" />
					<ellipse cx="64" cy="20" rx="6" ry="8.5" transform="rotate(20 64 20)" />
				</g>
			{/if}
		</g>
	</svg>
{/if}

{#snippet silhouette()}
	<circle cx={head.cx} cy={head.cy} r={head.r} />
	<path d={BODY} />
	<path d={arm} />
	<path d={arm} transform="matrix(-1 0 0 1 100 0)" />
{/snippet}

<style>
	svg,
	img {
		display: block;
	}
</style>
