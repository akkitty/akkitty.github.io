<!--
	Section 5 · Catan. The question is the user's, as written (storyboard section 5).
	Everything else is TODO: the popularity text, the stats, and how the question works.
	The four buttons are placeholders: they record picks in order in `story.preferences`.
-->
<script>
	import StickyScrolly from './StickyScrolly.svelte';
	import Todo from './Todo.svelte';
	import { story } from '#lib/story.svelte.js';

	const options = ['mechanics', 'themes', 'complexity', 'length'];

	function toggle(option) {
		const i = story.preferences.indexOf(option);
		if (i === -1) story.preferences.push(option);
		else story.preferences.splice(i, 1);
	}
</script>

{#snippet popularity()}
	<Todo title="Catan's popularity">
		<p>The user's wording for the part on Catan's popularity.</p>
	</Todo>
{/snippet}

{#snippet stats()}
	<Todo title="Catan stats">
		<p>
			Which stats appear. Available (2021 data): 107,141 ratings (3rd most rated), BGG rank 432,
			weight 2.31, publisher playtime 120 min, 10 mechanics.
		</p>
	</Todo>
{/snippet}

<section class="catan" id="catan">
	<StickyScrolly steps={[popularity, stats]}>
		{#snippet graphic(active)}
			<Todo title="Catan enlarged (step {active === null ? '–' : active + 1} of 2)" fill>
				<p>Catan enlarges and becomes the focus for the rest of the article.</p>
			</Todo>
		{/snippet}
	</StickyScrolly>

	<div class="question full-height wrap">
		<div class="paper-shadow">
			<div class="paper torn">
				<h2 id="catan-question">
					what do you like most about catan? the mechanics, themes, complexity, or length?
				</h2>
				<div class="options" role="group" aria-labelledby="catan-question">
					{#each options as option}
						{@const rank = story.preferences.indexOf(option) + 1}
						<button
							type="button"
							class="option"
							aria-pressed={rank > 0}
							onclick={() => toggle(option)}
						>
							{#if rank}<span class="rank" aria-hidden="true">{rank}</span>{/if}
							{option}
							{#if rank}<span class="sr-only">(pick {rank})</span>{/if}
						</button>
					{/each}
				</div>
				<Todo title="How the question works">
					<p>
						What it looks like (e.g. 4 buttons around the enlarged Catan box), and whether the reader
						ranks all 4 in order or picks one at a time. Option labels are placeholders taken from the
						question.
					</p>
				</Todo>
			</div>
		</div>
	</div>
</section>

<style>
	.question {
		display: flex;
		flex-direction: column;
		justify-content: center;
		padding-block: 3rem;
	}

	h2 {
		font-size: var(--step-2);
		margin-bottom: 1.25rem;
	}

	.options {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.75rem;
		margin-bottom: 1.25rem;
	}

	.option {
		position: relative;
		min-height: 3rem;
		padding: 0.6rem 0.8rem;
		border: 2px solid var(--ink);
		border-radius: 6px;
		background: var(--card);
		font-family: var(--font-ui);
		font-weight: 600;
		cursor: pointer;
	}

	.option:hover {
		background: var(--paper-deep);
	}

	.option[aria-pressed='true'] {
		background: var(--meeple-blue);
		border-color: var(--meeple-blue);
		color: #fff;
	}

	.rank {
		position: absolute;
		top: -0.6rem;
		left: -0.6rem;
		width: 1.5rem;
		height: 1.5rem;
		border-radius: 50%;
		background: var(--catan-red);
		color: #fff;
		font-size: 0.85rem;
		line-height: 1.5rem;
	}
</style>
