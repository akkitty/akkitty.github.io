<!--
	A visible TODO box for anything not built or not written yet. Loud on purpose, so nothing
	unfinished ships by accident. Search the code for "<Todo" before submitting.

	<Todo title="Charts">Which charts, and what each shows: TODO</Todo>
-->
<script>
	let { title = '', fill = false, children } = $props();
</script>

<div class="todo" class:fill role="note">
	<p class="label"><span class="badge">TODO</span>{#if title}<span>{title}</span>{/if}</p>
	{#if children}
		<div class="body">{@render children()}</div>
	{/if}
</div>

<style>
	.todo {
		width: 100%;
		border: 2px dashed var(--todo);
		border-radius: 6px;
		background: repeating-linear-gradient(
				-45deg,
				transparent 0 12px,
				rgb(194 24 122 / 0.05) 12px 24px
			),
			var(--todo-bg);
		color: var(--ink);
		padding: 0.9rem 1rem;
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
		margin: 0 0 0.4rem;
		font-weight: 700;
		color: var(--todo);
	}

	.badge {
		background: var(--todo);
		color: #fff;
		border-radius: 3px;
		padding: 0.05rem 0.4rem;
		letter-spacing: 0.06em;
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
</style>
