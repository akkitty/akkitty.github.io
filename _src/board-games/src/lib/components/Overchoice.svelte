<!--
	Section 3b · Overchoice. Text, footnote and citation are the user's, as written (storyboard 3b).
	X and Y wait for the Reddit scrape. Which text block goes with which scroll step is TODO;
	for now each block is one step.
-->
<script>
	import StickyScrolly from './StickyScrolly.svelte';
	import Todo from './Todo.svelte';
</script>

{#snippet one()}
	<p>
		There are over 2700 highly reputable<a
			class="fn-ref"
			href="#fn-reputable"
			id="fnref-reputable"
			aria-label="Footnote: highly reputable"
			aria-describedby="fn-reputable">*</a
		> board games out there, but the same <span class="todo-inline">[X]</span> games get recommended
		<span class="todo-inline">[Y]</span>% of the time.
	</p>
	<p class="small note" id="fn-reputable">
		* “highly reputable” means &gt;1000 ratings on BGG and in the top 50% of games by bayesian rating.
	</p>
{/snippet}

{#snippet two()}
	<p>
		Choice paralysis, or Overchoice, leads to people playing the same games over and over again. With
		too many options, we tend to scurry back to familiar holes even more than if there were only a
		couple things to choose from.
	</p>
	<p class="small note">
		Le Lec, F., Lumeau, M., &amp; Tarroux, B. (2022). How choice proliferation affects revealed
		preferences. <i>Theory and Decision</i>, 93(2), 331–358.
		<a href="https://doi.org/10.1007/s11238-021-09848-7">https://doi.org/10.1007/s11238-021-09848-7</a>
	</p>
{/snippet}

{#snippet three()}
	<p>
		How many people are missing out on a game they would love because they have too many options
		scaring them away from trying something new? Too many. Too many I tell you. Let’s fix that today.
		Let’s find you a game you’d like. But to get there, we gotta start someplace. And what better
		place to start than the gateway (beginning).
	</p>
{/snippet}

<section class="overchoice" id="overchoice" aria-labelledby="overchoice-heading">
	<h2 class="sr-only" id="overchoice-heading">Overchoice</h2>
	<StickyScrolly steps={[one, two, three]}>
		{#snippet graphic(active)}
			<Todo title="Overchoice graphic (step {active === null ? '–' : active + 1} of 3)" fill>
				<p>
					A meeple with a bunch of games circling around its head, visibly distressed. It shrinks and
					goes to the side as graphs and charts come up to prove the overchoice claim.
				</p>
				<ul>
					<li>Charts: which ones, and what each shows</li>
					<li>Which text block goes with which scroll step</li>
					<li>Phone layout; sketch</li>
					<li>Transition to section 4: a few games fly down into the stone gateway</li>
				</ul>
			</Todo>
		{/snippet}
	</StickyScrolly>
</section>

<style>
	.overchoice {
		padding-top: calc(var(--section-gap) / 2);
	}

	.fn-ref {
		font-size: 0.75em;
		vertical-align: super;
		line-height: 0;
		text-decoration: none;
		/* a bigger tap target than the asterisk itself */
		display: inline-block;
		padding: 0.35em 0.4em;
		margin: -0.35em -0.25em;
	}
	@media (hover: hover) {
		.fn-ref:hover {
			text-decoration: underline;
		}
	}

	.note {
		margin-top: 0.75rem;
	}

	.note a {
		overflow-wrap: anywhere;
	}
</style>
