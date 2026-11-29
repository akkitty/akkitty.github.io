<!--
	Section 6 · Exploration flowchart. Outline from the storyboard; branches, stats and wording are TODO.
	When built, it will use StickyScrolly.svelte for its scroll steps and read `story.preferences`.
-->
<script>
	import TodoSection from './TodoSection.svelte';
</script>

<TodoSection id="flowchart" title="Section 6 · Exploration flowchart">
	<p>
		A simplified flowchart, not yet fully shown, follows the reader as they choose what they like about
		Catan, in their order of preference (e.g. theme first, then which mechanics, then whether the length
		could be longer or shorter). Each choice shows statistics about that category.
	</p>
	<ul>
		<li>Branches and choices per category; stats per choice; how the flowchart is drawn and revealed</li>
		<li>
			The two example stats need care: complexity and dice rolling both dipped and then recovered
			(storyboard, "Data checks")
		</li>
	</ul>
</TodoSection>
