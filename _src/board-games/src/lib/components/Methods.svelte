<!--
	Methods, including the AI-use note (required by the repo's CLAUDE.md). Not yet discussed in the
	storyboard. The user writes all of it; the boxes below only list what it needs to cover.
-->
<script>
	import Todo from './Todo.svelte';
</script>

<section class="methods wrap" id="methods">
	<h2>Methods</h2>

	<Todo title="Data and methods">
		<p>To cover, in the user's words:</p>
		<ul>
			<li>Data: BoardGameGeek via Kaggle (threnjen, version 4, up to 2021); duplicate editions excluded</li>
			<li>How "highly reputable" and the 2,789 count were worked out</li>
			<li>The Reddit recommendation scrape behind X and Y (threads, date range, what counts)</li>
			<li>How the 200 bubble-map games and their themes were chosen (by hand)</li>
			<li>Image sources and permissions; links to the analysis code</li>
		</ul>
	</Todo>

	<div class="gap"></div>

	<Todo title="AI-use note">
		<p>An honest note on how AI was used. Not written yet: the user writes it.</p>
	</Todo>
</section>

<style>
	/* No rule above: space and a heading in the display face mark the end matter. */
	.methods {
		padding-block: var(--section-gap) calc(var(--section-gap) * 1.25);
	}

	h2 {
		font-family: var(--font-display);
		font-size: var(--step-3);
		line-height: 1.05;
		letter-spacing: -0.01em;
		margin-bottom: 1.25rem;
	}

	.gap {
		height: 1rem;
	}
</style>
