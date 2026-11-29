<!--
	Section 4 · Gateway. Opening line and definition are the user's, as written (storyboard section 4).
	Stats, the stone arch, the gems and the scroll steps are TODO.
-->
<script>
	import StickyScrolly from './StickyScrolly.svelte';
	import Todo from './Todo.svelte';
</script>

{#snippet opening()}
	<p class="lead">to get someplace we need to start somewhere, why not start at the entrance</p>
{/snippet}

{#snippet definition()}
	<p>
		gateway games are the games most recommended frequently for beginners. appealing theme,
		approachable mechanics (not too complex for beginners). it is a game that works to make people
		who don't enjoy board games realize that there's more to this hobby than just monopoly (we don't
		speak of monopoly). Gateway games are frequently very popular, but not always the best in the
		genre.
	</p>
{/snippet}

{#snippet stats()}
	<Todo title="Gateway stats">
		<p>"Stats will be displayed". Which stats and which chart: the user decides.</p>
	</Todo>
{/snippet}

<section class="gateway" id="gateway">
	<StickyScrolly steps={[opening, definition, stats]}>
		{#snippet graphic(active)}
			<Todo title="Stone gateway (step {active === null ? '–' : active + 1} of 3)" fill>
				<p>
					A stone medieval gateway with slots in the corners for gems. Games from the bubble map fly
					down to form a circle in its centre.
				</p>
				<p>
					Gateway games: Catan, Carcassonne, Ticket to Ride: Europe, Pandemic, Splendor, Azul,
					Codenames, Sushi Go!, Love Letter.
				</p>
				<ul>
					<li>On scroll: Catan enlarges; the other 8 shrink, swirl and turn into gems on the arch</li>
					<li>Gem colours and sparkle effects</li>
					<li>Sketch; phone layout; reduced-motion version</li>
				</ul>
			</Todo>
		{/snippet}
	</StickyScrolly>
</section>

<style>
	.lead {
		font-size: var(--step-1);
		line-height: 1.35;
	}
</style>
