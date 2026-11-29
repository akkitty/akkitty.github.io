<!--
	Scrollama wrapper. Any element inside with a `data-step` attribute is a step.

	<Scrolly bind:active bind:progress offset={0.5}>
		<div data-step>…</div>
		<div data-step>…</div>
	</Scrolly>

	active:   index of the step currently crossing the trigger line, or null before the first step
	progress: 0–1 progress through the active step (for scrubbed animations)
	offset:   where the trigger line sits, as a fraction of the viewport height from the top
-->
<script>
	let {
		active = $bindable(null),
		progress = $bindable(0),
		offset = 0.5,
		onenter = undefined,
		children
	} = $props();

	let container;

	$effect(() => {
		let scroller;
		let cancelled = false;

		import('scrollama').then(({ default: scrollama }) => {
			if (cancelled) return;
			const steps = [...container.querySelectorAll('[data-step]')];
			if (!steps.length) return;
			scroller = scrollama();
			scroller
				.setup({ step: steps, offset, progress: true })
				.onStepEnter(({ index, direction }) => {
					active = index;
					onenter?.({ index, direction });
				})
				.onStepExit(({ index, direction }) => {
					// Scrolling back up past the first step: no step is active.
					if (index === 0 && direction === 'up') active = null;
				})
				.onStepProgress(({ index, progress: p }) => {
					if (index === active) progress = p;
				});
		});

		return () => {
			cancelled = true;
			scroller?.destroy();
		};
	});
</script>

<div bind:this={container}>
	{@render children?.()}
</div>
