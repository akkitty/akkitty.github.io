<!--
	Preview of the opening on its own: /dev/opening
	?reduced=1 forces reduced motion, ?reduced=0 forces full motion, ?auto=1 starts with auto-play.
	The log below shows what the opening emits.
-->
<script>
	import { page } from '$app/state';
	import { browser } from '$app/env';
	import Opening from '#lib/components/Opening.svelte';

	let log = $state([]);
	const q = (k) => (browser ? page.url.searchParams.get(k) : null);
	let reduced = $derived(q('reduced') === '1' ? true : q('reduced') === '0' ? false : null);
	let auto = $derived(q('auto') === '1');
	const push = (name, detail) => {
		const { element, ...rest } = detail;
		log = [`${name} ${JSON.stringify(rest)}`, ...log].slice(0, 8);
		if (browser) window.__openingLog = [...(window.__openingLog ?? []), { name, ...rest }];
	};
</script>

<svelte:head>
	<title>Opening preview | work in progress</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<Opening
	reducedMotion={reduced}
	autoplay={auto}
	onchoose={(d) => push('choose', d)}
	onstep={(d) => push('step', d)}
	onfinish={(d) => push('finish', d)}
/>

<pre class="log" aria-label="Event log">{log.join('\n')}</pre>

<style>
	:global(body) {
		margin: 0;
		font-family: system-ui, sans-serif;
		background: #e7dfd0;
		color: #1a1a1a;
	}
	.log {
		max-width: 40rem;
		margin: 1rem auto;
		padding: 0 1rem;
		font-size: 0.75rem;
		white-space: pre-wrap;
		word-break: break-all;
	}
</style>
