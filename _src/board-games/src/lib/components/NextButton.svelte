<!--
	Click to continue: a small round button that scrolls to the next stop in the story (#lib/stops.js),
	so the reader can go through the page without scrolling by hand. It really scrolls (GSAP
	ScrollToPlugin, ~0.7–1.1 s, shared with wheel / swipe / key paging in #lib/pager.svelte.js), so the
	hand-offs, the section 4 scrub and the scroll steps all play on the way. Reduced motion: it jumps.
	Hidden while the unfinished opening is on screen (the opening has its own Next).

	Bottom-centre on phones, bottom-right from 720 px. It moves up out of the way of the opening's
	controls and the section 4 chart panel when they are under it, and hides at the end of the page.
	Not the user's: the button, its look and its label (UI below).
-->
<script>
	import { onMount } from 'svelte';
	import { nextStop } from '#lib/stops.js';
	import { pager, page, refreshStops, getStops } from '#lib/pager.svelte.js';

	// hold: the opening is unfinished; while it is on screen the button stays hidden, so phones
	// don't show two "next"s (the opening has its own Next).
	let { hold = false } = $props();

	const UI = { label: 'Next part' }; // Claude's wording

	// Things on screen the button must not cover. On wide screens it first tries the bottom-left
	// corner (free beside the section 4 chart panel); otherwise it moves up just above them.
	// Also the map's key line and the Catan stats' source line (small text the button would hide on a phone).
	const OBSTACLES = ['#opening .controls', '#gateway .chart-area.shown', '.landscape > .note', '#catan .stats .source', '.landscape .popup'];
	const EDGE = 24; // px from the screen edge on wide screens (matches the CSS below)

	let btn = $state();
	let hasNext = $state(false);
	let inOpening = $state(true);
	let lift = $state(0);
	let dockLeft = $state(false);
	let raf = 0;

	function refresh() {
		refreshStops();
		update();
	}

	/** How far the button at [left, left + w] must move up to clear every obstacle on screen. */
	function clearance(left, w, bottom, h) {
		// Moving up past one obstacle can land on another (the map key, then an open pop-up above it):
		// repeat from the new spot until it is clear.
		let lift = 0;
		for (let i = 0; i < 4; i++) {
			const more = clearOnce(left, w, bottom - lift, h);
			if (!more) break;
			lift += more;
		}
		return lift;
	}
	function clearOnce(left, w, bottom, h) {
		let need = 0;
		for (const sel of OBSTACLES) {
			const el = document.querySelector(sel);
			if (!el || getComputedStyle(el).visibility === 'hidden' || Number(getComputedStyle(el).opacity) < 0.05) continue;
			const o = el.getBoundingClientRect();
			if (o.height === 0 || o.bottom <= 0 || o.top >= window.innerHeight) continue;
			const overlapX = o.left < left + w + 8 && o.right > left - 8;
			const overlapY = o.top < bottom + 8 && o.bottom > bottom - h - 8;
			if (overlapX && overlapY) need = Math.max(need, bottom - o.top + 8);
		}
		return need;
	}

	function update() {
		raf = 0;
		hasNext = !!nextStop(getStops(), window.scrollY);
		const op = document.querySelector('#opening')?.getBoundingClientRect();
		inOpening = !!op && op.bottom > window.innerHeight * 0.5;
		if (!btn) return;
		// Its own place, without the lift (offset* ignore transforms; the dock only moves it sideways).
		const w = btn.offsetWidth;
		const h = btn.offsetHeight;
		const bottom = btn.offsetTop + h;
		const vw = document.documentElement.clientWidth;
		const wide = matchMedia('(min-width: 720px)').matches;
		const home = wide ? vw - EDGE - w : (vw - w) / 2;
		const atHome = clearance(home, w, bottom, h);
		if (wide && atHome && !clearance(EDGE, w, bottom, h)) {
			dockLeft = true;
			lift = 0;
		} else {
			dockLeft = false;
			lift = Math.round(atHome);
		}
	}
	const schedule = () => {
		if (!raf) raf = requestAnimationFrame(update);
	};

	onMount(() => {
		refresh();
		let t;
		const later = () => {
			clearTimeout(t);
			t = setTimeout(refresh, 150);
		};
		const ro = new ResizeObserver(later);
		ro.observe(document.body);
		window.addEventListener('resize', later);
		window.addEventListener('scroll', schedule, { passive: true });
		// pop-ups open and close on taps, clicks and keys without a scroll
		// (capture: the map's bubbles stop their clicks from bubbling)
		const cap = { capture: true, passive: true };
		window.addEventListener('click', schedule, cap);
		window.addEventListener('keyup', schedule, cap);
		window.addEventListener('pointerover', schedule, cap);
		document.fonts?.ready.then(refresh);
		// The chart panel shows and hides by class (after the scroll that caused it), so watch it too.
		const mo = new MutationObserver(schedule);
		for (const el of document.querySelectorAll('#gateway .chart-area, #opening .controls'))
			mo.observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
		return () => {
			mo.disconnect();
			clearTimeout(t);
			ro.disconnect();
			window.removeEventListener('resize', later);
			window.removeEventListener('scroll', schedule);
			window.removeEventListener('click', schedule, cap);
			window.removeEventListener('keyup', schedule, cap);
			window.removeEventListener('pointerover', schedule, cap);
			cancelAnimationFrame(raf);
		};
	});
</script>

<button
	type="button"
	class="next"
	class:hidden={!hasNext || (hold && inOpening)}
	class:gliding={pager.gliding}
	class:dock-left={dockLeft}
	bind:this={btn}
	style:--lift="{lift}px"
	aria-label={UI.label}
	title={UI.label}
	onclick={() => page(1)}
>
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
		<path d="M12 5v13M6 12.5l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" />
	</svg>
</button>

<style>
	/* Same round ink-outline button as the opening's controls and the map's zoom buttons. */
	.next {
		position: fixed;
		z-index: 50;
		left: calc(50% - 1.5rem);
		bottom: calc(var(--gutter) + env(safe-area-inset-bottom));
		width: 3rem;
		height: 3rem;
		padding: 0;
		display: grid;
		place-items: center;
		border: 1.5px solid var(--ink);
		border-radius: 999px;
		background: var(--card);
		color: var(--ink);
		box-shadow: 0 2px 8px rgb(33 28 23 / 0.18);
		cursor: pointer;
		transform: translateY(calc(-1 * var(--lift, 0px)));
		transition:
			transform 250ms ease,
			opacity 250ms ease,
			visibility 0s linear 0s,
			background-color 150ms ease;
	}
	@media (hover: hover) {
		.next:hover {
			background: var(--paper-deep);
		}
	}
	.next:active {
		transform: translateY(calc(-1 * var(--lift, 0px))) scale(0.95);
	}
	.next:focus-visible {
		outline: 3px solid var(--focus);
		outline-offset: 2px;
	}
	.next svg {
		max-width: none;
	}
	.next.gliding svg {
		opacity: 0.55;
	}
	.next.hidden {
		opacity: 0;
		visibility: hidden;
		pointer-events: none;
		transition:
			opacity 250ms ease,
			visibility 0s linear 250ms;
	}

	@media (min-width: 720px) {
		.next {
			left: auto;
			right: calc(1.5rem + env(safe-area-inset-right, 0px));
			bottom: calc(1.5rem + env(safe-area-inset-bottom, 0px));
		}
		.next.dock-left {
			left: calc(1.5rem + env(safe-area-inset-left, 0px));
			right: auto;
		}
	}
</style>
