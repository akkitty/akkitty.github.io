<script>
	/*
	  A theme mark around one bubble on the bubble map (Claude's design; not approved by the user yet).
	  Drawn inside an SVG <g> already translated to the bubble centre, after (on top of) all bubbles, so
	  the marks read over packed neighbours. Each mark has a paper halo, like a sticker or a doodle.

	    nature   a sprig of two leaves growing from the rim (sways)
	    scifi    a planet ring with a moon, and two small stars (stars twinkle)
	    art      a paint splat and drops on the rim
	    party    confetti around the top (bits rock)
	    economic a short stack of coins and a loose coin (the loose coin flips)
	    history  a laurel wreath around the bottom half
	    war      a pennant planted on the rim (flutters)
	    horror   ink dripping off the bottom (a drop falls)
	    fantasy  a crown perched on top, and a sparkle (sparkle twinkles)

	  Marks are outside the circle (except where they overlap the rim, as a sticker would) and never
	  change the layout: the host must not add them to the collision radius.
	  aria-hidden. Motion only when `animate` is true and the reader has not asked for reduced motion
	  (also stopped by CSS); `paused` freezes it (e.g. when the map is off screen).
	*/
	import { THEMES, RAINBOW } from './landscape-layout.js';

	/**
	 * @type {{
	 *   theme: string, r: number, uid: string | number, animate?: boolean, paused?: boolean,
	 *   minMark?: number, maxMark?: number
	 * }}
	 * r: bubble radius in map units. Marks are drawn in a 100-unit design (bubble radius 50) and
	 * scaled by clamp(r, minMark, maxMark) / 40, so small bubbles keep marks big enough to read.
	 */
	let { theme, r, uid, animate = true, paused = false, minMark = 14, maxMark = 40 } = $props();

	const s = $derived((Math.min(Math.max(r, minMark), maxMark) / 50) * 1.25);
	const color = $derived(theme === 'party' ? RAINBOW[5] : (THEMES[theme]?.color ?? '#211c17'));

	/** Point on (or `out` design units outside) the rim at angle `a` degrees (0 = right, 90 = down). */
	function rim(a, out = 0) {
		const t = (a * Math.PI) / 180;
		const d = r + out * s;
		return { x: d * Math.cos(t), y: d * Math.sin(t) };
	}
	/** transform for a mark anchored at rim(a, out), optionally rotated, in design units. */
	function place(a, out = 0, rot = 0, k = 1) {
		const p = rim(a, out);
		return `translate(${p.x.toFixed(2)},${p.y.toFixed(2)}) rotate(${rot}) scale(${(s * k).toFixed(4)})`;
	}

	// Darker / lighter companions of the theme colours for shading (Claude's choices).
	const SHADE = {
		nature: '#256e33',
		natureLight: '#7cc46a',
		economic: '#b85f08',
		economicLight: '#f7b860',
		history: '#a8820f',
		gold: '#f2c12e'
	};

	// History laurel: leaves along both sides of the lower half.
	const laurel = $derived.by(() => {
		const out = [];
		for (const side of [-1, 1]) {
			for (let i = 0; i < 6; i++) {
				const a = 90 + side * (14 + i * 13);
				out.push({ a, rot: a + 90 + side * 28 });
			}
		}
		return out;
	});
	function arcPath(a0, a1, out) {
		const p0 = rim(a0, out);
		const p1 = rim(a1, out);
		const rr = r + out * s;
		const sweep = a1 > a0 ? 1 : 0;
		return `M${p0.x.toFixed(2)} ${p0.y.toFixed(2)}A${rr.toFixed(2)} ${rr.toFixed(2)} 0 0 ${sweep} ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
	}

	// Sci-fi ring (map units).
	const orb = $derived({ rx: r * 1.5, ry: r * 0.42, w: Math.max(0.9, 3.2 * s), halo: Math.max(1.8, 7 * s) });

	const confetti = [
		{ a: -168, kind: 'rect', rot: 30 },
		{ a: -138, kind: 'dot', rot: 0 },
		{ a: -108, kind: 'squig', rot: -20 },
		{ a: -72, kind: 'rect', rot: -40 },
		{ a: -44, kind: 'dot', rot: 0 },
		{ a: -14, kind: 'squig', rot: 25 }
	];

	const STAR = 'M0 -9C1.2 -2.4 2.4 -1.2 9 0C2.4 1.2 1.2 2.4 0 9C-1.2 2.4 -2.4 1.2 -9 0C-2.4 -1.2 -1.2 -2.4 0 -9Z';
	const clipId = $derived(`bd-out-${uid}`);
</script>

<g class="bd bd-{theme}" class:anim={animate} class:paused aria-hidden="true">
	{#if theme === 'nature'}
		<g transform={place(-128, -3, -38)}>
			<g class="sway">
				<path class="hl" d="M0 4C1 -6 -1 -16 1 -26" stroke-width="6.2" />
				<path d="M0 4C1 -6 -1 -16 1 -26" fill="none" stroke={SHADE.nature} stroke-width="3" stroke-linecap="round" />
				<path class="h" d="M0 -8C-13 -9 -21 -20 -20 -31C-8 -30 1 -21 0 -8Z" fill={color} />
				<path d="M0 -8C-7 -14 -12 -21 -17 -28" fill="none" stroke={SHADE.natureLight} stroke-width="1.3" />
				<path class="h" d="M1 -17C13 -19 22 -29 23 -40C10 -39 1 -31 1 -17Z" fill={SHADE.natureLight} />
				<path d="M1 -17C8 -23 14 -30 20 -37" fill="none" stroke={color} stroke-width="1.3" />
			</g>
		</g>
		<g transform={place(-30, -2, 62, 0.7)}>
			<g class="sway late">
				<path class="h" d="M0 2C-11 0 -17 -10 -15 -21C-4 -19 2 -10 0 2Z" fill={color} />
			</g>
		</g>
	{:else if theme === 'scifi'}
		<defs>
			<clipPath id={clipId}>
				<path clip-rule="evenodd" d="M{-r * 3} {-r * 3}H{r * 3}V{r * 3}H{-r * 3}ZM{r} 0A{r} {r} 0 1 0 {-r} 0A{r} {r} 0 1 0 {r} 0Z" />
			</clipPath>
		</defs>
		<g transform="rotate(-18)">
			<!-- Back half of the ring: hidden where the planet (the bubble) is in front of it. -->
			<g clip-path="url(#{clipId})">
				<path
					d="M{-orb.rx} 0A{orb.rx} {orb.ry} 0 0 1 {orb.rx} 0"
					fill="none"
					stroke="var(--card, #fffdf8)"
					stroke-width={orb.halo}
				/>
				<path d="M{-orb.rx} 0A{orb.rx} {orb.ry} 0 0 1 {orb.rx} 0" fill="none" stroke={color} stroke-width={orb.w} />
			</g>
			<!-- Front half crosses the bubble. -->
			<path
				d="M{orb.rx} 0A{orb.rx} {orb.ry} 0 0 1 {-orb.rx} 0"
				fill="none"
				stroke="var(--card, #fffdf8)"
				stroke-width={orb.halo}
			/>
			<path d="M{orb.rx} 0A{orb.rx} {orb.ry} 0 0 1 {-orb.rx} 0" fill="none" stroke={color} stroke-width={orb.w} />
			<circle
				cx={orb.rx * Math.cos(0.5)}
				cy={orb.ry * Math.sin(0.5)}
				r={Math.max(1.4, 4.2 * s)}
				fill="var(--card, #fffdf8)"
				stroke={color}
				stroke-width={Math.max(0.8, 2.4 * s)}
			/>
		</g>
		<g transform={place(-58, 16)}><path class="h twinkle" d={STAR} fill={color} /></g>
		<g transform={place(-150, 12, 0, 0.6)}><path class="h twinkle late" d={STAR} fill={color} /></g>
	{:else if theme === 'art'}
		<g transform={place(38, 4, 20)}>
			<path
				class="h"
				d="M0 -14C5 -17 8 -9 12 -12C18 -15 19 -6 14 -2C21 2 17 10 11 8C10 15 3 16 0 12C-5 17 -12 13 -10 7C-17 6 -17 -2 -11 -3C-15 -10 -7 -14 -4 -9C-3 -13 -2 -14 0 -14Z"
				fill={color}
			/>
			<circle cx="-3" cy="-3" r="3" fill="#f6a9cb" />
		</g>
		<g transform={place(12, 14)}><circle class="h" r="3.6" fill={color} /></g>
		<g transform={place(62, 17)}><circle class="h" r="2.6" fill={color} /></g>
		<g transform={place(76, 9)}><circle class="h" r="1.8" fill={color} /></g>
	{:else if theme === 'party'}
		{#each confetti as c, i (i)}
			<g transform={place(c.a, 10, c.rot)}>
				<g class="rock" style:animation-delay="{-i * 0.7}s">
					{#if c.kind === 'rect'}
						<rect class="h" x="-5" y="-2" width="10" height="4" rx="1" fill={RAINBOW[i % RAINBOW.length]} />
					{:else if c.kind === 'dot'}
						<circle class="h" r="2.8" fill={RAINBOW[i % RAINBOW.length]} />
					{:else}
						<path class="hl" d="M-7 0Q-3.5 -5 0 0T7 0" stroke-width="5.8" />
						<path d="M-7 0Q-3.5 -5 0 0T7 0" fill="none" stroke={RAINBOW[i % RAINBOW.length]} stroke-width="2.6" stroke-linecap="round" />
					{/if}
				</g>
			</g>
		{/each}
	{:else if theme === 'economic'}
		<g transform={place(42, 9)}>
			{#each [0, 1, 2] as i (i)}
				{@const y = -i * 5.2}
				{@const x = [0, 1.6, -1.2][i]}
				<path
					class="h"
					d="M{x - 11} {y - 4}V{y}A11 4 0 0 0 {x + 11} {y}V{y - 4}Z"
					fill={SHADE.economic}
				/>
				<ellipse cx={x} cy={y - 4} rx="11" ry="4" fill={color} stroke={SHADE.economic} stroke-width="0.9" />
			{/each}
		</g>
		<g transform={place(78, 13)}>
			<g class="flip">
				<circle r="7.4" fill="var(--card, #fffdf8)" />
				<circle r="5.5" fill={SHADE.economicLight} stroke={SHADE.economic} stroke-width="1" />
				<circle r="3" fill="none" stroke={SHADE.economic} stroke-width="0.9" />
			</g>
		</g>
	{:else if theme === 'history'}
		{@const halo = Math.max(2.4, 6.5 * s)}
		<path d={arcPath(100, 168, 4)} fill="none" stroke="var(--card, #fffdf8)" stroke-width={halo} stroke-linecap="round" />
		<path d={arcPath(80, 12, 4)} fill="none" stroke="var(--card, #fffdf8)" stroke-width={halo} stroke-linecap="round" />
		<path d={arcPath(100, 168, 4)} fill="none" stroke={SHADE.history} stroke-width={Math.max(0.7, 1.8 * s)} stroke-linecap="round" />
		<path d={arcPath(80, 12, 4)} fill="none" stroke={SHADE.history} stroke-width={Math.max(0.7, 1.8 * s)} stroke-linecap="round" />
		{#each laurel as l, i (i)}
			<g transform={place(l.a, 6, l.rot)}>
				<ellipse rx="8.6" ry="4.5" cx="3" fill="var(--card, #fffdf8)" />
			</g>
		{/each}
		{#each laurel as l, i (i)}
			<g transform={place(l.a, 6, l.rot)}>
				<ellipse rx="7" ry="2.9" cx="3" fill={color} stroke={SHADE.history} stroke-width="0.9" />
			</g>
		{/each}
	{:else if theme === 'war'}
		<g transform={place(-58, -3, 0)}>
			<line class="hl" x1="0" y1="4" x2="0" y2="-34" stroke-width="5.4" stroke-linecap="round" />
			<line x1="0" y1="4" x2="0" y2="-34" stroke="var(--ink, #211c17)" stroke-width="2.4" stroke-linecap="round" />
			<g transform="translate(1 -33)">
				<path class="h flutter" d="M0 0L24 3L17 8.5L24 14L0 15Z" fill={color} />
			</g>
			<circle cx="0" cy="-35.5" r="2.4" fill="var(--ink, #211c17)" />
		</g>
	{:else if theme === 'horror'}
		{#each [{ a: 72, len: 15 }, { a: 93, len: 25 }, { a: 113, len: 10 }] as d, i (i)}
			<g transform={place(d.a, -6, 0)}>
				<path d="M-3.4 0V{d.len}A3.4 3.4 0 0 0 3.4 {d.len}V0Z" fill={color} />
				{#if i === 1}
					<circle class="drop" cy={d.len + 7} r="2.6" fill={color} />
				{/if}
			</g>
		{/each}
	{:else if theme === 'fantasy'}
		<g transform={place(-98, -4, -14)}>
			<path class="h" d="M-13 2V-4L-16 -21L-6 -10L0 -25L6 -10L16 -21L13 -4V2Z" fill={color} />
			<rect x="-13" y="-5" width="26" height="6" fill={SHADE.gold} />
			<circle cx="-16" cy="-21" r="2.4" fill={SHADE.gold} />
			<circle cx="0" cy="-25" r="2.6" fill={SHADE.gold} />
			<circle cx="16" cy="-21" r="2.4" fill={SHADE.gold} />
			<circle cx="0" cy="-2" r="1.7" fill={color} />
		</g>
		<g transform={place(-48, 14, 0, 0.55)}><path class="h twinkle" d={STAR} fill={SHADE.gold} /></g>
	{/if}
</g>

<style>
	.bd {
		pointer-events: none;
	}
	/* Paper halo, so marks read on top of neighbouring bubbles. */
	.h {
		stroke: var(--card, #fffdf8);
		paint-order: stroke;
		stroke-linejoin: round;
	}
	.h {
		stroke-width: 3.2px;
	}
	/* Halo pass drawn under a stroked mark (the mark keeps its own stroke colour). */
	.hl {
		fill: none;
		stroke: var(--card, #fffdf8);
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.sway,
	.rock,
	.twinkle,
	.flutter,
	.flip,
	.drop {
		transform-box: fill-box;
	}
	.sway {
		transform-origin: 50% 100%;
	}
	.rock,
	.twinkle,
	.flip {
		transform-origin: 50% 50%;
	}
	.flutter {
		transform-origin: 0% 50%;
	}

	.anim .sway {
		animation: bd-sway 5.5s ease-in-out infinite;
	}
	.anim .late {
		animation-delay: -2.3s;
	}
	.anim .rock {
		animation: bd-rock 4.2s ease-in-out infinite;
	}
	.anim .twinkle {
		animation: bd-twinkle 3.6s ease-in-out infinite;
	}
	.anim .flutter {
		animation: bd-flutter 2.4s ease-in-out infinite;
	}
	.anim .flip {
		animation: bd-flip 6s ease-in-out infinite;
	}
	.anim .drop {
		animation: bd-drop 4.8s cubic-bezier(0.5, 0, 0.9, 0.6) infinite;
	}
	.paused * {
		animation-play-state: paused !important;
	}

	@keyframes bd-sway {
		0%,
		100% {
			transform: rotate(-5deg);
		}
		50% {
			transform: rotate(5deg);
		}
	}
	@keyframes bd-rock {
		0%,
		100% {
			transform: rotate(-16deg) translateY(0);
		}
		50% {
			transform: rotate(16deg) translateY(-1.5px);
		}
	}
	@keyframes bd-twinkle {
		0%,
		70%,
		100% {
			transform: scale(1);
			opacity: 1;
		}
		82% {
			transform: scale(0.55) rotate(20deg);
			opacity: 0.6;
		}
	}
	@keyframes bd-flutter {
		0%,
		100% {
			transform: skewY(0deg) scaleX(1);
		}
		50% {
			transform: skewY(-7deg) scaleX(0.94);
		}
	}
	@keyframes bd-flip {
		0%,
		80%,
		100% {
			transform: scaleX(1);
		}
		88% {
			transform: scaleX(0.1);
		}
	}
	@keyframes bd-drop {
		0%,
		55% {
			transform: translateY(0) scale(0.4);
			opacity: 0;
		}
		62% {
			transform: translateY(0) scale(1);
			opacity: 1;
		}
		100% {
			transform: translateY(140%) scale(1);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.bd * {
			animation: none !important;
		}
		.drop {
			opacity: 0;
		}
	}
</style>
