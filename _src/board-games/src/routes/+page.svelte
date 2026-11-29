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
</script>

<svelte:head>
	<!-- Remove "work in progress" and noindex before submitting. -->
	<title>Board games | work in progress</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main>
	<!-- 1 Opening -->
	<div class="slot" id="opening">
		<Opening />
	</div>

	<!-- 2 Title -->
	<Title />

	<!-- 3 Landscape (bubble map) -->
	<div class="slot" id="landscape">
		<Landscape />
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
