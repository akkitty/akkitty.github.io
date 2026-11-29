<script>
	// Standalone preview of section 3 (bubble map), for checking it on its own.
	import Landscape from '#lib/components/Landscape.svelte';
</script>

<svelte:head>
	<title>Preview: bubble map | work in progress</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="page">
	<p class="tag">Preview: section 3</p>
	<Landscape />
	<p class="after">(Page continues here.)</p>
</div>

<style>
	:global(body) {
		margin: 0;
		font-family: system-ui, sans-serif;
		line-height: 1.5;
		color: #1a1a1a;
		background: #fff;
	}
	.page {
		padding: 2rem 0 40vh;
	}
	.tag,
	.after {
		text-align: center;
		color: #777;
		font-size: 0.8rem;
	}
</style>
