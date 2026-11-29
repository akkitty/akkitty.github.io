<script>
	// DRAFT preview of the recommendation flowchart (sections 6-7). ?game=<key> switches the gateway game
	// (keys in #lib/flowchart/gateways.js), e.g. /dev/flowchart?game=azul. Only Catan is wired into the story.
	import { onMount } from 'svelte';
	import { asset } from '$app/paths';
	import FlowchartDraft from '#lib/flowchart/FlowchartDraft.svelte';
	import { GATEWAYS, DEFAULT_GATEWAY } from '#lib/flowchart/gateways.js';

	let games = $state([]);
	let key = $state(DEFAULT_GATEWAY);
	let error = $state('');

	onMount(() => {
		// Read the query on the client: the route is prerendered, so url.searchParams isn't available there.
		const q = new URLSearchParams(window.location.search).get('game');
		if (q && q in GATEWAYS) key = q;
		fetch(asset('data/flowchart-top500.json'))
			.then((r) => r.json())
			.then((d) => (games = d.games))
			.catch((e) => (error = String(e)));
	});
</script>

<svelte:head>
	<title>Preview: flowchart draft | work in progress</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<nav class="gw-nav" aria-label="Gateway game">
	<span>Gateway:</span>
	{#each Object.entries(GATEWAYS) as [k, g] (k)}
		<a href="?game={k}" aria-current={k === key ? 'page' : undefined} data-sveltekit-reload>{g.name}</a>
	{/each}
</nav>

{#if error}
	<p class="wrap">Could not load data: {error}</p>
{:else if games.length}
	{#key key}
		<FlowchartDraft gatewayKey={key} {games} />
	{/key}
{:else}
	<p class="wrap small">Loading…</p>
{/if}

<style>
	.gw-nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem 0.8rem;
		padding: 0.6rem var(--gutter);
		font-family: var(--font-ui);
		font-size: var(--step--1);
		border-bottom: 1px solid var(--rule);
	}
	.gw-nav span {
		color: var(--ink-muted);
	}
	.gw-nav a[aria-current='page'] {
		font-weight: 700;
		color: var(--ink);
		text-decoration: none;
	}
</style>
