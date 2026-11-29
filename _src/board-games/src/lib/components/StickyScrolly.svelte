<!--
	Sticky graphic + scrolling steps (The Pudding's pattern: CSS `position: sticky` pins the graphic,
	Scrollama only reports step changes).

	Phone: the graphic fills the screen and the step cards scroll over it.
	Wide screens (≥ 960 px): steps in a left column, graphic pinned on the right.

	<StickyScrolly steps={[stepOne, stepTwo]} bind:active>
		{#snippet graphic(active, progress)} … {/snippet}
	</StickyScrolly>

	steps:    array of snippets (each one step's content), or of data items rendered with the `step` snippet
	step:     optional snippet (item, index, isActive) to render data items
	graphic:  snippet (active, progress); active is null before the first step
	label:    optional accessible name for the graphic
-->
<script>
	import Scrolly from './Scrolly.svelte';

	let {
		steps = [],
		step = undefined,
		graphic,
		label = undefined,
		active = $bindable(null),
		progress = $bindable(0),
		offset = 0.6
	} = $props();
</script>

<div class="sticky-scrolly">
	<figure class="graphic" aria-label={label}>
		{@render graphic?.(active, progress)}
	</figure>

	<div class="steps">
		<Scrolly bind:active bind:progress {offset}>
			{#each steps as item, i}
				<div class="step" class:is-active={active === i} data-step>
					<div class="step-card paper-shadow">
						<div class="paper torn">
							{#if step}
								{@render step(item, i, active === i)}
							{:else}
								{@render item()}
							{/if}
						</div>
					</div>
				</div>
			{/each}
		</Scrolly>
	</div>
</div>

<style>
	.sticky-scrolly {
		position: relative;
	}

	.graphic {
		position: sticky;
		top: 0;
		height: var(--viewport-height);
		margin: 0;
		padding: var(--gutter);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 0;
	}

	/* Phone: steps scroll over the graphic. */
	.steps {
		position: relative;
		z-index: 1;
		margin-top: calc(-1 * var(--viewport-height));
		padding-block: calc(var(--viewport-height) * 0.6) calc(var(--viewport-height) * 0.4);
		/* Let taps reach the graphic between the cards. */
		pointer-events: none;
	}

	.step {
		min-height: calc(var(--viewport-height) * 0.85);
		display: flex;
		align-items: center;
		justify-content: center;
		padding-inline: var(--gutter);
	}

	.step-card {
		width: 100%;
		max-width: 30rem;
		pointer-events: auto;
	}

	.step-card :global(p:last-child) {
		margin-bottom: 0;
	}

	@media (min-width: 960px) {
		.sticky-scrolly {
			display: grid;
			grid-template-columns: minmax(20rem, 2fr) 3fr;
			gap: clamp(2rem, 4vw, 4rem);
			max-width: 76rem;
			margin-inline: auto;
			/* same side margins as the rest of the page's wide sections */
			padding-inline: clamp(var(--gutter), 4vw, 3rem);
		}

		.graphic {
			grid-column: 2;
			grid-row: 1;
			align-self: start;
		}

		.steps {
			grid-column: 1;
			grid-row: 1;
			margin-top: 0;
			padding-block: calc(var(--viewport-height) * 0.35);
			pointer-events: auto;
		}

		.step {
			padding-inline: 0;
		}

		.step-card {
			opacity: 0.5;
			transition: opacity 300ms ease;
		}

		.step.is-active .step-card {
			opacity: 1;
		}
	}
</style>
