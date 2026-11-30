<!--
	A visible TODO box for anything not built or not written yet. Loud on purpose, so nothing
	unfinished ships by accident. Search the code for "<Todo" before submitting.

	<Todo title="Charts">Which charts, and what each shows: TODO</Todo>
-->
<script>
	// heading: render the title line as a heading (e.g. 'h2' for a whole TODO section), so the page
	// outline has an entry for it. Looks the same.
	let { title = '', fill = false, heading = null, children } = $props();
</script>

<div class="todo" class:fill role="note">
	<svelte:element this={heading ?? 'p'} class="label"
		><span class="badge">TODO</span>{#if title}<span>{title}</span>{/if}</svelte:element
	>
	{#if children}
		<div class="body">{@render children()}</div>
	{/if}
</div>

<style>
	.todo {
		width: 100%;
		border: 2px dashed var(--todo);
		border-radius: 6px;
		background: var(--todo-bg);
		color: var(--ink);
		padding: 1rem 1.15rem;
		font-family: var(--font-ui);
		font-size: var(--step--1);
		line-height: 1.45;
	}

	.fill {
		height: 100%;
		display: flex;
		flex-direction: column;
		justify-content: center;
	}

	.label {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		margin: 0 0 0.5rem;
		font-family: inherit;
		font-size: inherit;
		font-weight: 700;
		line-height: 1.3;
		color: var(--todo);
	}

	.badge {
		background: var(--todo);
		color: #fff;
		border-radius: 3px;
		padding: 0.1rem 0.45rem;
		letter-spacing: 0.04em;
		font-size: 0.8em;
	}

	.body :global(p),
	.body :global(ul) {
		margin: 0 0 0.5em;
	}

	.body :global(:last-child) {
		margin-bottom: 0;
	}

	.body :global(ul) {
		padding-left: 1.2em;
	}
	.body :global(li + li) {
		margin-top: 0.2em;
	}
	.body {
		max-width: 40rem;
	}
</style>
