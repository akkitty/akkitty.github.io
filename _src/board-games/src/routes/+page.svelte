<script>
	// Sections 1 and 3 are built on other branches. Until they are merged, their slots show
	// SectionPlaceholder under the real component's name: swapping one in is a one-line import change.
	// replace with Opening.svelte once the opening branch is merged:
	import Opening from '#lib/components/SectionPlaceholder.svelte';
	// replace with Landscape.svelte once the bubble-map branch is merged:
	import Landscape from '#lib/components/SectionPlaceholder.svelte';

	import Title from '#lib/components/Title.svelte';
	import Overchoice from '#lib/components/Overchoice.svelte';
	import Gateway from '#lib/components/Gateway.svelte';
	import Catan from '#lib/components/Catan.svelte';
	import Flowchart from '#lib/components/Flowchart.svelte';
	import Recommendation from '#lib/components/Recommendation.svelte';
	import Conclusion from '#lib/components/Conclusion.svelte';
	import Replay from '#lib/components/Replay.svelte';
	import Methods from '#lib/components/Methods.svelte';
</script>

<svelte:head>
	<!-- Remove "work in progress" and noindex before submitting. -->
	<title>Board games | work in progress</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main>
	<!-- 1 Opening. replace with Opening.svelte once the opening branch is merged -->
	<div class="slot" id="opening">
		<Opening placeholderFor="opening" />
	</div>

	<!-- 2 Title -->
	<Title />

	<!-- 3 Landscape (bubble map). replace with Landscape.svelte once the bubble-map branch is merged -->
	<div class="slot" id="landscape">
		<Landscape placeholderFor="landscape" />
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

<style>
	/* Full-screen-tall slot for sections built on other branches. */
	.slot {
		min-height: var(--viewport-height);
	}
</style>
