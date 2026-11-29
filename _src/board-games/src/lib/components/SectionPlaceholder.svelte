<!--
	Stand-in for a section that another branch is building (1 Opening, 3 Landscape).
	+page.svelte imports this file under the real component's name, so swapping in the real section
	is a one-line import change. The real component simply ignores the `placeholderFor` prop.
-->
<script>
	import Todo from './Todo.svelte';

	let { placeholderFor = '' } = $props();

	const sections = {
		opening: {
			title: 'Section 1 · Opening (Opening.svelte, on the opening branch)',
			note: 'Short animated scrapbook story: a meeple picks 4 games from the shelf, walks to the table, a friend suggests Catan, the meeple is distraught, and the words turn into the title.'
		},
		landscape: {
			title: 'Section 3 · Landscape (Landscape.svelte, on the bubble-map branch)',
			note: '"If not catan, then what?" above a bubble map of 200 games clustered by 9 themes.'
		}
	};

	const info = $derived(
		sections[placeholderFor] ?? { title: 'Section placeholder', note: 'Not built yet.' }
	);
</script>

<div class="placeholder wrap">
	<Todo title={info.title}>
		<p>{info.note}</p>
		<p>Shown until that branch is merged.</p>
	</Todo>
</div>

<style>
	.placeholder {
		min-height: var(--viewport-height);
		display: flex;
		align-items: center;
	}
</style>
