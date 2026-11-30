<!--
	A whole section that is still a TODO: a dashed box saying what the section will do.
	Used by sections 6–9 and Methods until they are built.
-->
<script>
	import Todo from './Todo.svelte';

	let { id, title, children } = $props();
</script>

<section class="todo-section wrap" {id}>
	<Todo {title} heading="h2">
		{@render children()}
	</Todo>
</section>

<style>
	/* Normal section rhythm instead of a 60%-of-the-screen band around each box. */
	.todo-section {
		display: flex;
		align-items: center;
		padding-block: calc(var(--section-gap) / 2);
	}
</style>
