<script>
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import { watchViewport } from '#lib/viewport.svelte.js';
	import { onMount } from 'svelte';

	let { children } = $props();

	onMount(watchViewport);
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
