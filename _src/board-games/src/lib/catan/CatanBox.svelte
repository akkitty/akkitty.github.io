<!--
	The 3D Catan box (section 5), textured with the user's photos.
	- Three.js is imported only when the box comes within ~1 screen of the viewport.
	- Renders only while on screen; pixel ratio capped at 2.
	- Reduced motion: a still 3/4 view (still draggable).
	- No WebGL, or a texture fails: the flat front photo stays.
	The canvas is decorative (aria-hidden); `description` is read to screen readers instead.
-->
<script>
	import { onMount } from 'svelte';
	import { asset } from '$app/paths';
	import { prefersReducedMotion } from 'svelte/motion';

	let { description = '' } = $props();

	// Proportions measured from the photos (static/images/catan/box.json, written by the script).
	const SIZE = { width: 0.8, height: 1, depth: 0.26 };
	const url = (face) => asset(`images/catan/${face}.webp`);

	let el = $state();
	let canvas = $state();
	let ready = $state(false);
	let failed = $state(false);
	let box = null;

	onMount(() => {
		let destroyed = false;
		let visible = false;

		// Load early (one screen ahead), animate only while visible.
		const near = new IntersectionObserver(
			(entries) => {
				if (!entries.some((e) => e.isIntersecting)) return;
				near.disconnect();
				start();
			},
			{ rootMargin: '100% 0px' }
		);
		const onScreen = new IntersectionObserver((entries) => {
			visible = entries[entries.length - 1].isIntersecting;
			box?.setActive(visible);
		});
		near.observe(el);
		onScreen.observe(el);

		async function start() {
			try {
				const { createBox } = await import('./box3d.js');
				if (destroyed) return;
				const b = await createBox(canvas, { url, size: SIZE, reduced: prefersReducedMotion.current });
				if (destroyed) return b.destroy();
				box = b;
				box.setActive(visible);
				ready = true;
			} catch (e) {
				console.warn('Catan box: showing the flat image instead.', e);
				failed = true;
			}
		}

		return () => {
			destroyed = true;
			near.disconnect();
			onScreen.disconnect();
			box?.destroy();
			box = null;
		};
	});

	$effect(() => {
		const reduced = prefersReducedMotion.current;
		if (ready) box?.setReduced(reduced);
	});
</script>

<div class="catan-box" bind:this={el}>
	{#if description}<p class="sr-only">{description}</p>{/if}
	<img class="flat" class:hidden={ready} src={url('front')} alt="" aria-hidden="true" width="819" height="1024" loading="lazy" decoding="async" />
	{#if !failed}
		<canvas bind:this={canvas} class:ready aria-hidden="true"></canvas>
	{/if}
</div>

<style>
	.catan-box {
		position: relative;
		width: 100%;
		height: 100%;
	}

	/* The flat photo: shown while Three.js loads, and kept if WebGL fails. Sized explicitly (not by the
	   global max-width rule) so it can't collapse to 0 px. */
	.flat {
		position: absolute;
		inset: 0;
		margin: auto;
		height: 78%;
		width: auto;
		max-width: 78%;
		object-fit: contain;
		transform: rotate(-3deg);
		box-shadow: 0 10px 24px rgb(60 30 20 / 0.28);
		transition: opacity 400ms ease;
	}
	.flat.hidden {
		opacity: 0;
	}

	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		max-width: none;
		opacity: 0;
		transition: opacity 400ms ease;
		/* One finger scrolls the page; a sideways drag spins the box. */
		touch-action: pan-y;
		cursor: grab;
	}
	canvas:active {
		cursor: grabbing;
	}
	canvas.ready {
		opacity: 1;
	}
</style>
