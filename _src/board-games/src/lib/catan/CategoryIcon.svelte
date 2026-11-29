<!--
	Placeholder icons for section 5's categories, drawn by Claude (the user may replace them).
	mechanics: a cog · themes: hills under a sun · complexity: a dial · length: an hourglass.
	Decorative: the button's text is the label.
-->
<script>
	let { name, size = 28 } = $props();
	const teeth = Array.from({ length: 8 }, (_, i) => i * 45);
</script>

<svg
	class="icon"
	viewBox="0 0 32 32"
	width={size}
	height={size}
	aria-hidden="true"
	focusable="false"
	fill="none"
	stroke="currentColor"
	stroke-width="2.2"
	stroke-linecap="round"
	stroke-linejoin="round"
>
	{#if name === 'mechanics'}
		{#each teeth as a}
			<rect x="14" y="3" width="4" height="6" rx="1" fill="currentColor" stroke="none" transform="rotate({a} 16 16)" />
		{/each}
		<circle cx="16" cy="16" r="8.5" />
		<circle cx="16" cy="16" r="3" />
	{:else if name === 'themes'}
		<circle cx="22" cy="9" r="3.5" />
		<path d="M3 26 11 14l5 7 4-5 9 10Z" />
	{:else if name === 'complexity'}
		<path d="M4.5 22a11.5 11.5 0 0 1 23 0" />
		<path d="M8 22h0M16 10.5v0M24 22h0M10 14.5v0M22 14.5v0" stroke-width="2.6" />
		<path d="M16 22 21.5 14" />
		<circle cx="16" cy="22" r="2" fill="currentColor" />
	{:else if name === 'length'}
		<path d="M8 3h16M8 29h16" />
		<path d="M10 3c0 7 6 8 6 13s-6 6-6 13M22 3c0 7-6 8-6 13s6 6 6 13" />
		<path d="M12.5 26.5h7l-3.5-3.5Z" fill="currentColor" stroke-width="1.2" />
	{/if}
</svg>

<style>
	/* Explicit size and no max-width, so the global `svg { max-width: 100% }` can't shrink it to 0. */
	.icon {
		flex: none;
		max-width: none;
	}
</style>
