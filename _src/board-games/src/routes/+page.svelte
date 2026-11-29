<svelte:head>
	<title>Board games | work in progress</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main>
	<h1>A story about board games</h1>
	<p>Work in progress.</p>
</main>

<style>
	:global(body) {
		margin: 0;
		font-family: system-ui, sans-serif;
		line-height: 1.5;
		color: #1a1a1a;
		background: #fff;
	}

	/* Mobile first: single column with a 16px gutter, capped on wide screens. */
	main {
		max-width: 40rem;
		margin: 0 auto;
		padding: 3rem 1rem;
		overflow-wrap: break-word;
	}

	h1 {
		font-size: clamp(1.75rem, 7vw, 3rem);
		line-height: 1.15;
	}
</style>
