<!--
	Section 4 · Gateway. Opening line and definition are the user's, as written (storyboard section 4).

	Layout (Claude's): a full-bleed, sticky 3D landscape (#lib/gateway/Archway.svelte) behind the whole
	section; the user's text scrolls over it on paper cards (right-hand side on wide screens, centred on
	phones). GSAP ScrollTrigger scrubs the arch from "centred, facing" (section top) to "turned 3/4, pulled
	back" (when the stats step is reached): to the left third on wide screens, the top third on tall ones.
	That frees the chart area (right two-thirds / lower 60%), which appears on the stats step.

	The two graphs (#lib/charts/GatewayCharts.svelte) show on the stats steps: graph 1 (most recommended) on
	the first; on the second the same bar chart re-sorts to the BGG ranking (graph 2): the BGG top 10 rise
	from below while the 6 most recommended sink to their real ranks.

	The nine gateway games float around the arch (#lib/gateway/floaters.js); near the end of the turn Catan
	settles in the archway and the other 8 become gems. Still TODO: the hand-off of Catan to section 5.
	(Archway still takes `gems`, 8 × colour | null; the floating games fill the sockets over it.)
-->
<script>
	import { onMount } from 'svelte';
	import Scrolly from './Scrolly.svelte';
	import GatewayCharts from '#lib/charts/GatewayCharts.svelte';
	import Archway from '#lib/gateway/Archway.svelte';

	let section = $state();
	let statsStep = $state();
	let active = $state(null);
	let progress = $state(0);
	let gems = $state(Array(8).fill(null));

	const STATS = 2; // index of the first stats step (graph 1); STATS + 1 = graph 2
	// Also gated on the scroll progress: after a fast jump back up, Scrolly can leave `active` on the last step.
	let charts = $derived((active === STATS || active === STATS + 1) && progress > 0.95);
	let chartStage = $derived(active === STATS + 1 ? 1 : 0);

	onMount(() => {
		let killed = false;
		let tween;
		let ro;
		let ST;

		(async () => {
			const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
			if (killed) return;
			ST = ScrollTrigger;
			gsap.registerPlugin(ScrollTrigger);
			const state = { p: 0 };
			// Section top at the screen top → stats step crossing the step line (Scrolly's offset 0.6).
			tween = gsap.to(state, {
				p: 1,
				ease: 'none', // the easing lives in the scene's own timeline
				onUpdate: () => (progress = state.p),
				scrollTrigger: {
					trigger: section,
					start: 'top top',
					endTrigger: statsStep,
					end: 'top 60%',
					scrub: true
				}
			});
			// Sections above (map, opening) change height after loading: re-measure when the page does.
			let t;
			ro = new ResizeObserver(() => {
				clearTimeout(t);
				t = setTimeout(() => ScrollTrigger.refresh(), 150);
			});
			ro.observe(document.body);
		})();

		return () => {
			killed = true;
			ro?.disconnect();
			tween?.scrollTrigger?.kill();
			tween?.kill();
		};
	});
</script>

<section class="gateway" id="gateway" bind:this={section} aria-labelledby="gateway-heading">
	<h2 class="sr-only" id="gateway-heading">Gateway games</h2>
	<div class="stage">
		<Archway {progress} {gems} />

		<!-- Where the arch makes room for the two graphs (Claude's layout). -->
		<div class="chart-area" class:shown={charts} aria-hidden={!charts}>
			<GatewayCharts stage={chartStage} />
		</div>
	</div>

	<div class="steps">
		<Scrolly bind:active offset={0.6}>
			<div class="step" class:is-active={active === 0} data-step>
				<div class="step-card paper-shadow">
					<div class="paper torn">
						<p class="lead">to get someplace we need to start somewhere, why not start at the entrance</p>
					</div>
				</div>
			</div>
			<div class="step" class:is-active={active === 1} data-step>
				<div class="step-card paper-shadow">
					<div class="paper torn">
						<p>
							gateway games are the games most recommended frequently for beginners. appealing theme,
							approachable mechanics (not too complex for beginners). it is a game that works to make
							people who don’t enjoy board games realize that there’s more to this hobby than just
							monopoly (we don’t speak of monopoly). Gateway games are frequently very popular, but not
							always the best in the genre.
						</p>
					</div>
				</div>
			</div>
			<!-- Stats steps: no cards; the chart area shows while either is active. 1st: graph 1, 2nd: graph 2. -->
			<div class="step stats" data-step bind:this={statsStep}></div>
			<div class="step stats-2" data-step></div>
		</Scrolly>
	</div>
</section>

<style>
	.gateway {
		position: relative;
		width: 100%;
		/* Clip the full-bleed stage sideways only (overflow: clip keeps position: sticky working). */
		overflow-x: clip;
	}

	/* The page's paper is torn open onto the meadow: a ragged paper edge over the top and bottom of
	   the scene instead of a straight cut from paper to sky and from grass to paper. */
	.gateway::before,
	.gateway::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		height: 22px;
		z-index: 2;
		pointer-events: none;
		background-color: var(--paper);
		background-image: var(--paper-grain);
	}
	.gateway::before {
		top: -1px;
		transform: scaleY(-1); /* the same edge, upside down: paper above, ragged bottom */
	}
	.gateway::after {
		bottom: -1px;
	}
	.gateway::before,
	.gateway::after {
		-webkit-mask: var(--tear-edge) 0 0 / 300px 100% repeat-x;
		mask: var(--tear-edge) 0 0 / 300px 100% repeat-x;
	}

	.stage {
		position: sticky;
		top: 0;
		width: 100%;
		height: var(--viewport-height);
		z-index: 0;
	}

	.steps {
		position: relative;
		z-index: 1;
		margin-top: calc(-1 * var(--viewport-height));
		padding-top: calc(var(--viewport-height) * 0.6);
		pointer-events: none;
	}

	.step {
		min-height: calc(var(--viewport-height) * 0.85);
		display: flex;
		align-items: center;
		justify-content: center;
		padding-inline: var(--gutter);
	}

	/* Each graph stays on screen a while: graph 1 for one screen, graph 2 until the section scrolls away. */
	.step.stats {
		min-height: calc(var(--viewport-height) * 1.1);
		/* A gap first, so the definition card has left the screen before the chart area appears. */
		margin-top: calc(var(--viewport-height) * 0.55);
	}
	.step.stats-2 {
		min-height: calc(var(--viewport-height) * 1.4);
	}

	.step-card {
		width: 100%;
		max-width: 30rem;
		pointer-events: auto;
	}
	.step-card :global(p:last-child) {
		margin-bottom: 0;
	}

	.lead {
		font-size: var(--step-1);
		line-height: 1.35;
	}

	/* ---- chart area: phone (tall) = lower 60% of the screen */
	.chart-area {
		position: absolute;
		left: max(var(--gutter), env(safe-area-inset-left, 0px));
		right: max(var(--gutter), env(safe-area-inset-right, 0px));
		top: 40%;
		bottom: var(--gutter);
		display: flex;
		opacity: 0;
		visibility: hidden;
		transform: translateY(12px);
		transition:
			opacity 400ms ease,
			transform 400ms ease,
			visibility 0s linear 400ms;
	}
	.chart-area.shown {
		opacity: 1;
		visibility: visible;
		transform: none;
		transition:
			opacity 400ms ease,
			transform 400ms ease;
	}

	/* ---- wide screens (same rule as scene.js isWide): arch on the left, cards and charts on the right */
	@media (min-aspect-ratio: 1/1) {
		.step {
			justify-content: flex-end;
			padding-inline: var(--gutter) max(var(--gutter), 5vw, env(safe-area-inset-right, 0px));
		}
		.step-card {
			max-width: min(28rem, 40vw);
		}
		/* The arch ends in the left ~24% (scene.js); the panel starts just clear of it. */
		.chart-area {
			left: 27%;
			right: max(var(--gutter), 4vw, env(safe-area-inset-right, 0px));
			top: 9%;
			bottom: 9%;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.chart-area,
		.chart-area.shown {
			transform: none;
			transition: none;
		}
	}
</style>
