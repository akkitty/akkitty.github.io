<!--
	A whole section that is still a TODO: a dashed box saying what the section will do.
	Used by sections 6–9 and Methods until they are built.
-->
<script>
	import Todo from './Todo.svelte';

	let { id, title, children } = $props();
</script>

<section class="todo-section wrap" {id}>
	<Todo {title}>
		{@render children()}
	</Todo>
</section>

<style>
	.todo-section {
		min-height: calc(var(--viewport-height) * 0.6);
		display: flex;
		align-items: center;
		padding-block: 3rem;
	}
</style>
