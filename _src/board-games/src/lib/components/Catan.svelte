<!--
	Section 5 · Catan. The paragraph and the question are the user's, as written (storyboard section 5).
	A 3D Catan box (the user's photos, Three.js) floats with the four categories around it; the reader picks
	one. The other three go away and the pick stays as the start of the flowchart (section 6).

	Hand-off to section 6: the pick is `story.preferences[0]` (a category id from #lib/catan/categories.js);
	picking again or "Change" resets `story.preferences`, so later steps start over.

	Not the user's (Claude's, marked so the user can change them): the icons, the "Change" button label,
	the live-region and screen-reader sentences (UI below), the thread line under the pick.
-->
<script>
	import CatanStats from '#lib/catan/CatanStats.svelte';
	import CatanBox from '#lib/catan/CatanBox.svelte';
	import CategoryIcon from '#lib/catan/CategoryIcon.svelte';
	import { CATEGORIES } from '#lib/catan/categories.js';
	import { story } from '#lib/story.svelte.js';

	// Claude's UI wording (not the user's).
	const UI = {
		box: 'A Catan box, turning slowly in the air.',
		picked: (label) => `You picked ${label}.`,
		cleared: 'Pick cleared. Choose a category.',
		change: 'Change'
	};

	let pick = $derived(story.preferences[0] ?? null);
	let announcement = $state('');

	function choose(id) {
		if (pick === id) return clear();
		story.preferences = [id];
		announcement = UI.picked(CATEGORIES.find((c) => c.id === id)?.label ?? id);
	}

	function clear() {
		story.preferences = [];
		announcement = UI.cleared;
	}
</script>

<section class="catan" id="catan" aria-labelledby="catan-heading">
	<h2 class="sr-only" id="catan-heading">Catan</h2>
	<div class="intro wrap">
		<div class="paper-shadow">
			<div class="paper torn">
				<p>
					Catan has taken the world by storm, the quintessential modern board game even my parents
					have heard about. But if you’ve actually played catan, and been victim to one-too-many games
					when you could have played something else… what kept you coming back? Choose a category
					and pull on the thread to find what else might match your tastes. If you’ve never played
					Catan, feel free to choose randomly.
				</p>
			</div>
		</div>

		<CatanStats />
	</div>

	<div class="stage">
		<div class="question paper-shadow tilt-l">
			<h2 class="paper torn" id="catan-question">
				what do you like most about catan? the mechanics, themes, complexity, or length?
			</h2>
		</div>

		<div class="arena" class:picked={pick}>
			<div class="box-slot">
				<CatanBox description={UI.box} />
			</div>

			<div class="options" role="group" aria-labelledby="catan-question">
				{#each CATEGORIES as c, i (c.id)}
					<button
						type="button"
						class="option pos-{i}"
						class:chosen={pick === c.id}
						class:gone={pick && pick !== c.id}
						aria-pressed={pick === c.id}
						onclick={() => choose(c.id)}
					>
						<CategoryIcon name={c.id} />
						<span>{c.label}</span>
					</button>
				{/each}
			</div>
		</div>

		<div class="after" class:shown={pick}>
			<!-- The thread down to the flowchart (section 6 starts from story.preferences[0]). -->
			<span class="thread" aria-hidden="true"></span>
			{#if pick}
				<button type="button" class="change" onclick={clear}>{UI.change}</button>
			{/if}
		</div>

		<p class="sr-only" aria-live="polite">{announcement}</p>
	</div>
</section>

<style>
	.catan {
		padding-block: calc(var(--section-gap) / 2) 2rem;
		overflow-x: clip;
	}

	.intro {
		display: grid;
		gap: 1.25rem;
		margin-bottom: 2.5rem;
	}
	.intro p {
		margin: 0;
	}

	/* ---------- question stage (phone first) ---------- */
	.stage {
		min-height: var(--viewport-height);
		max-width: 64rem;
		margin-inline: auto;
		padding-inline: var(--gutter);
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 0.75rem;
	}

	.question {
		max-width: 34rem;
		margin-inline: auto;
	}
	h2 {
		font-size: var(--step-1);
		margin: 0;
		text-align: center;
	}

	.arena {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: 0.75rem;
	}

	.box-slot {
		height: clamp(230px, calc(var(--viewport-height) * 0.4), 420px);
	}

	.options {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.option {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.6rem;
		min-height: 48px;
		padding: 0.5rem 1rem;
		border: 2px solid var(--ink);
		border-radius: 8px;
		background: var(--card);
		color: var(--ink);
		font-family: var(--font-ui);
		font-weight: 700;
		font-size: var(--step-0);
		cursor: pointer;
		box-shadow: 0 2px 0 var(--ink);
		transition:
			opacity 250ms ease,
			transform 250ms ease,
			background-color 150ms ease,
			translate 450ms cubic-bezier(0.3, 0.7, 0.2, 1);
	}
	@media (hover: hover) {
		.option:hover {
			background: var(--paper-deep);
		}
	}
	.option:active {
		transform: translateY(1px);
		box-shadow: 0 1px 0 var(--ink);
	}
	.option:focus-visible {
		outline: 3px solid var(--focus);
		outline-offset: 3px;
	}
	.option[aria-pressed='true'] {
		background: var(--catan-red);
		border-color: var(--catan-red);
		color: #fff;
		box-shadow: 0 2px 0 var(--ink);
	}

	/* The three not picked go away (and out of the tab order and accessibility tree). */
	.option.gone {
		display: none;
	}

	.after {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
		min-height: 3.5rem;
	}
	/* The thread unrolls downwards (scaleY, so only the compositor works). */
	.thread {
		width: 0;
		height: 3rem;
		border-left: 3px dashed var(--catan-red);
		transform: scaleY(0);
		transform-origin: top;
		transition: transform 400ms ease;
	}
	.after.shown .thread {
		transform: none;
	}
	.change {
		min-height: 44px;
		min-width: 44px;
		padding: 0.4rem 1rem;
		border: 0;
		background: none;
		font-family: var(--font-ui);
		font-size: var(--step--1);
		color: var(--ink-muted);
		text-decoration: underline;
		text-underline-offset: 0.2em;
		cursor: pointer;
	}
	@media (hover: hover) {
		.change:hover {
			color: var(--ink);
		}
	}

	/* ---------- wider screens: the options sit around the box ---------- */
	@media (min-width: 720px) {
		h2 {
			font-size: var(--step-2);
		}

		.arena {
			position: relative;
			display: block;
			height: clamp(380px, calc(var(--viewport-height) * 0.6), 560px);
			/* the options are placed in arena units (cqw / cqh) with `translate`, so moving one is a
			   transform, not a layout change */
			container-type: size;
		}

		.box-slot {
			position: absolute;
			inset: 0 24% 4rem;
			height: auto;
		}

		.options {
			display: block;
		}

		.option {
			position: absolute;
			left: 0;
			top: 0;
			width: 13.5rem;
			min-height: 56px;
			translate: var(--x) var(--y);
			transform: translate(-50%, -50%);
		}
		.option:active {
			transform: translate(-50%, calc(-50% + 1px));
		}
		.pos-0 {
			--x: 13cqw;
			--y: 28cqh;
			rotate: -2deg;
		}
		.pos-1 {
			--x: 87cqw;
			--y: 28cqh;
			rotate: 2deg;
		}
		.pos-2 {
			--x: 13cqw;
			--y: 72cqh;
			rotate: 1.5deg;
		}
		.pos-3 {
			--x: 87cqw;
			--y: 72cqh;
			rotate: -1.5deg;
		}

		/* The pick slides to the bottom centre, where the thread to the flowchart begins. */
		.option.chosen {
			--x: 50cqw;
			--y: calc(100cqh - 1.5rem);
			rotate: 0deg;
			z-index: 1;
		}
		.option.gone {
			display: flex;
			opacity: 0;
			visibility: hidden;
			transform: translate(-50%, -50%) scale(0.85);
			transition:
				opacity 250ms ease,
				transform 250ms ease,
				visibility 0s linear 250ms;
		}

		.after {
			margin-top: 0.5rem;
		}
	}
</style>
