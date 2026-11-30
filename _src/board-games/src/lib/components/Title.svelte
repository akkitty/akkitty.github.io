<!--
	Section 2 · Title. Text is the user's, as written (storyboard section 2).
	"Catan" jitters and shakes in a horror way; under prefers-reduced-motion it stays still, slightly
	crooked. Style (scrapbook or not) and the phone layout are still TODO in the storyboard.
-->
<script>
	// The page binds these to animate the hand-offs from the opening and into the map (#lib/handoff.js).
	// joined: the opening's last line is turning into this title (#lib/handoff.js). The title then
	// sits at the top, where that line is, and the page pulls it up under the opening.
	let { h1El = $bindable(), catanEl = $bindable(), joined = false } = $props();

	import { onMount } from 'svelte';

	const catan = 'Catan'.split('');
	// Fixed per-letter tilt and timing, so each letter shakes out of step with the others.
	const tilts = [-6, 4, -3, 7, -5];
	const delays = [0, 0.13, 0.05, 0.21, 0.09];

	// The shake comes in bursts while the title is on screen (user's decision, 2026-11-30): a short burst,
	// a rest, at most BURSTS bursts per visit, then still. Nothing moves under reduced motion.
	const BURST = 1600; // ms of shaking
	const EVERY = 7000; // ms from one burst's start to the next
	const BURSTS = 4;
	let shaking = $state(false);
	onMount(() => {
		const reduce = matchMedia('(prefers-reduced-motion: reduce)');
		let timers = [];
		const stop = () => {
			timers.forEach(clearTimeout);
			timers = [];
			shaking = false;
		};
		const start = () => {
			stop();
			if (reduce.matches) return;
			for (let i = 0; i < BURSTS; i++) {
				timers.push(setTimeout(() => (shaking = true), 400 + i * EVERY));
				timers.push(setTimeout(() => (shaking = false), 400 + i * EVERY + BURST));
			}
		};
		const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), { threshold: 0.4 });
		if (h1El) io.observe(h1El);
		reduce.addEventListener('change', stop);
		return () => {
			io.disconnect();
			reduce.removeEventListener('change', stop);
			stop();
		};
	});
</script>

<header class="title full-height wrap" id="title" class:joined class:shaking>
	<h1 bind:this={h1El}>
		I don’t want to play
		<span class="catan" bind:this={catanEl}>
			<span class="sr-only">Catan</span>
			<span class="glitch" aria-hidden="true">
				{#each catan as letter, i}
					<span class="letter" style="--tilt: {tilts[i]}deg; --delay: {delays[i]}s">{letter}</span>
				{/each}
			</span>
		</span>
		<!-- joined: allow a break before "..." so the words wrap exactly like the opening's last line
		     (which ends at "again"), and only "… pt 1" is new. The text is unchanged. -->
		<span class="after">again</span>{#if joined}<wbr />{/if}… pt 1
	</h1>
	<p class="subtitle">An exploration of modern board games you may like</p>
	<p class="byline">By Akash Chindam</p>
</header>

<style>
	.title {
		display: flex;
		flex-direction: column;
		justify-content: center;
		max-width: calc(52rem + 2 * var(--gutter));
		padding-block: 4rem;
	}
	/* Same top as the opening's words (Opening.svelte .words), so the line becomes the title in place. */
	.title.joined {
		justify-content: flex-start;
		padding-top: 0.75rem;
	}

	h1 {
		position: relative;
		z-index: 5; /* above the opening while its last line turns into the title */
		font-family: var(--font-display);
		font-size: var(--step-4);
		line-height: 1.02;
		letter-spacing: -0.01em;
		margin-bottom: 1.5rem;
	}

	/* Joined: wrap like the opening's last line (no balancing), so the hand-off lines up word for word. */
	.joined h1 {
		text-wrap: wrap;
	}

	/* handoff.js shifts it (left) while the opening's last line cross-fades into this title */
	.after {
		position: relative;
	}

	.catan {
		display: inline-block;
		color: var(--catan-red);
	}

	.glitch {
		display: inline-block;
	}

	.letter {
		display: inline-block;
		rotate: var(--tilt);
	}

	/* One burst: the letters jitter, and halfway through the word tears sideways once. */
	.shaking .glitch {
		animation: glitch 1.6s steps(1) 1;
	}
	.shaking .letter {
		animation: jitter 0.28s steps(2) infinite;
		animation-delay: var(--delay);
	}

	@keyframes jitter {
		0% {
			translate: 0 0;
		}
		25% {
			translate: -1.5px 1px;
		}
		50% {
			translate: 1px -2px;
		}
		75% {
			translate: 2px 1.5px;
		}
		100% {
			translate: -1px -1px;
		}
	}

	/* Every few seconds the whole word tears sideways with a red/teal split, like a bad VHS frame. */
	@keyframes glitch {
		0%,
		52%,
		100% {
			transform: none;
			text-shadow: none;
		}
		40% {
			transform: translateX(-4px) skewX(-8deg);
			text-shadow:
				3px 0 rgb(200 30 30 / 0.7),
				-3px 0 rgb(20 140 140 / 0.6);
		}
		44% {
			transform: translateX(5px) skewX(6deg);
			text-shadow:
				-4px 0 rgb(200 30 30 / 0.7),
				4px 0 rgb(20 140 140 / 0.6);
		}
		48% {
			transform: translateX(-2px);
			text-shadow: 2px 0 rgb(200 30 30 / 0.5);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.shaking .glitch,
		.shaking .letter {
			animation: none;
		}
	}

	.subtitle {
		font-size: var(--step-1);
		font-style: italic;
		line-height: 1.4;
		max-width: 38rem;
		margin-bottom: 0.75rem;
		text-wrap: balance;
	}

	.byline {
		font-family: var(--font-ui);
		font-size: var(--step--1);
		color: var(--ink-muted);
	}
</style>
