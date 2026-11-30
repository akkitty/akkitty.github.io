<script>
	// Sections 1 and 3 were built on the opening and bubble-map branches, merged on integration.
	import Opening from '#lib/components/Opening.svelte';
	import Landscape from '#lib/components/Landscape.svelte';

	import Title from '#lib/components/Title.svelte';
	import Overchoice from '#lib/components/Overchoice.svelte';
	import Gateway from '#lib/components/Gateway.svelte';
	import Catan from '#lib/components/Catan.svelte';
	import Flowchart from '#lib/components/Flowchart.svelte';
	import Recommendation from '#lib/components/Recommendation.svelte';
	import Conclusion from '#lib/components/Conclusion.svelte';
	import Replay from '#lib/components/Replay.svelte';
	import Methods from '#lib/components/Methods.svelte';
	import NextButton from '#lib/components/NextButton.svelte';

	import { onMount, tick } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import { handoffs } from '#lib/handoff.js';
	import { attachPager } from '#lib/pager.svelte.js';

	// Hand-offs 1 → 2 → 3 (see #lib/handoff.js).
	let openingSlot = $state();
	let openingLine = $state(null); // the opening's last line, only while it is on screen
	let openingArt = []; // the opening's picture and controls, dissolved under the title
	let titleH1 = $state();
	let titleCatan = $state();
	let heading = $state();
	let headingCatan = $state();
	let headingRest = $state([]);

	let h;
	onMount(() => {
		h = handoffs(() => ({
			openingLine,
			openingArt,
			openingTop: openingSlot,
			title: titleH1,
			titleCatan,
			heading,
			headingCatan,
			headingRest: headingRest.filter(Boolean),
			reduced: prefersReducedMotion.current
		}));
		// Wheel, swipe and paging keys move from stop to stop (#lib/pager.svelte.js).
		const detach = attachPager();
		return () => {
			detach();
			h.destroy();
		};
	});
	$effect(() => {
		prefersReducedMotion.current;
		h?.update();
	});

	function finished({ element, art }) {
		openingLine = element;
		openingArt = art ?? [];
		// measure after the title has switched to its joined layout
		tick().then(() => h?.update());
	}
	function stepped() {
		// Back or Replay: the last line is gone, so the title goes back to normal.
		if (!openingLine) return;
		openingLine.style.opacity = '';
		openingLine.style.transform = '';
		openingLine = null;
		tick().then(() => h?.update());
	}
</script>

<svelte:head>
	<!-- Remove "work in progress" and noindex before submitting. -->
	<title>Board games | work in progress</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<!-- Skip links (Claude's wording): hidden until focused. The second jumps past the opening's shelf. -->
<a class="skip-link" href="#main">Skip to main content</a>
<a class="skip-link" href="#title">Skip the opening</a>

<main id="main">
	<!-- 1 Opening -->
	<div class="slot" id="opening" bind:this={openingSlot}>
		<Opening onfinish={finished} onstep={stepped} />
	</div>

	<!-- 2 Title -->
	<Title bind:h1El={titleH1} bind:catanEl={titleCatan} joined={!!openingLine && !prefersReducedMotion.current} />

	<!-- 3 Landscape (bubble map). The page draws the heading so "catan" can fall into it. -->
	<div class="slot" id="landscape">
		<div class="heading-wrap">
			<h2 id="landscape-heading" bind:this={heading}
				><span bind:this={headingRest[0]}>If not</span>{' '}<span class="nowrap"
					><span class="word" bind:this={headingCatan}>catan</span><span bind:this={headingRest[1]}>,</span></span
				>{' '}<span bind:this={headingRest[2]}>then what?</span></h2
			>
		</div>
		<Landscape showHeading={false} />
	</div>

	<!-- 3b Overchoice -->
	<Overchoice />

	<!-- 4 Gateway -->
	<Gateway />

	<!-- 5 Catan -->
	<Catan />

	<!-- 6 Exploration flowchart -->
	<Flowchart />

	<!-- 7 Recommendation -->
	<Recommendation />

	<!-- 8 Conclusion -->
	<Conclusion />

	<!-- 9 Return to choicemaking -->
	<Replay />

	<!-- Methods and AI-use note -->
	<Methods />
</main>

<!-- Click to continue: scrolls to the next stop in the story (#lib/stops.js). Hidden while the
     unfinished opening is on screen (it has its own Next). -->
<NextButton hold={!openingLine} />

<style>
	/* Full-screen-tall slot for sections built on other branches. */
	.slot {
		min-height: var(--viewport-height);
	}
	/* The map ends where its key ends, then the normal section gap (no dead band on a phone). */
	#landscape {
		min-height: 0;
		padding-bottom: calc(var(--section-gap) / 2);
	}

	/* Same look as Landscape's own heading. */
	.heading-wrap {
		max-width: 1100px;
		margin: 0 auto;
		padding: 0 1rem;
	}
	/* Set in the title's type, so "catan" keeps its letterforms as it falls into this line. */
	h2 {
		font-family: var(--font-display);
		font-size: clamp(1.6rem, 6.5vw, 2.75rem);
		line-height: 1.1;
		letter-spacing: -0.01em;
		margin: 0 0 0.75rem;
		text-align: center;
		color: var(--ink);
	}
	h2 span {
		display: inline-block; /* so each part can be moved and faded */
	}
	/* keep the comma with "catan" when the line wraps on a phone */
	h2 .nowrap {
		white-space: nowrap;
	}
	/* "catan" keeps the title's red as it falls (Claude's choice; the user may change it). */
	.word {
		position: relative;
		z-index: 5;
		color: var(--catan-red);
	}
</style>
