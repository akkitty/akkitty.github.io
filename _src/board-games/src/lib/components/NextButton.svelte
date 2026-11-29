<!--
	Click to continue: a small round button that scrolls to the next stop in the story (#lib/stops.js),
	so the reader can go through the page without scrolling by hand. It really scrolls (GSAP
	ScrollToPlugin, ~0.7–1.2 s), so the hand-offs, the section 4 scrub and the scroll steps all play on
	the way. Reduced motion: it jumps. Scrolling by hand (wheel, touch, keys) stops the glide.

	Bottom-centre on phones, bottom-right from 720 px. It moves up out of the way of the opening's
	controls and the section 4 chart panel when they are under it, and hides at the end of the page.
	Not the user's: the button, its look and its label (UI below).
-->
<script>
	import { onMount } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import { computeStops, nextStop } from '#lib/stops.js';

	const UI = { label: 'Next part' }; // Claude's wording

	// Things on screen the button must not cover. On wide screens it first tries the bottom-left
	// corner (free beside the section 4 chart panel); otherwise it moves up just above them.
	const OBSTACLES = ['#opening .controls', '#gateway .chart-area.shown'];
	const EDGE = 24; // px from the screen edge on wide screens (matches the CSS below)

	let btn = $state();
	let stops = [];
	let hasNext = $state(false);
	let lift = $state(0);
	let dockLeft = $state(false);
	let gliding = $state(false);
	let gsap;
	let tween;
	let raf = 0;

	function refresh() {
		stops = computeStops({ reduced: prefersReducedMotion.current });
		update();
	}

	/** How far the button at [left, left + w] must move up to clear every obstacle on screen. */
	function clearance(left, w, bottom, h) {
		let need = 0;
		for (const sel of OBSTACLES) {
			const o = document.querySelector(sel)?.getBoundingClientRect();
			if (!o || o.height === 0 || o.bottom <= 0 || o.top >= window.innerHeight) continue;
			const overlapX = o.left < left + w + 8 && o.right > left - 8;
			const overlapY = o.top < bottom + 8 && o.bottom > bottom - h - 8;
			if (overlapX && overlapY) need = Math.max(need, bottom - o.top + 8);
		}
		return need;
	}

	function update() {
		raf = 0;
		hasNext = !!nextStop(stops, window.scrollY);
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

	async function go() {
		refresh();
		const to = nextStop(stops, window.scrollY);
		if (!to) return;
		if (prefersReducedMotion.current) {
			window.scrollTo({ top: to.y, behavior: 'instant' });
			return;
		}
		if (!gsap) {
			const [m, { ScrollToPlugin }] = await Promise.all([import('gsap'), import('gsap/ScrollToPlugin')]);
			gsap = m.gsap;
			gsap.registerPlugin(ScrollToPlugin);
		}
		tween?.kill();
		const dist = Math.abs(to.y - window.scrollY) / window.innerHeight;
		gliding = true;
		tween = gsap.to(window, {
			duration: Math.min(1.2, Math.max(0.7, 0.6 + 0.2 * dist)),
			ease: 'power2.inOut',
			scrollTo: { y: to.y, autoKill: true },
			onComplete: settle(to.name),
			onInterrupt: () => (gliding = false)
		});
	}

	// Content above can still change height during the glide (lazy 3D, images): if the stop moved,
	// finish with a short correction.
	const settle = (name) => () => {
		refresh();
		const s = stops.find((t) => t.name === name);
		if (s && Math.abs(s.y - window.scrollY) > 2) {
			tween = gsap.to(window, {
				duration: 0.3,
				ease: 'power1.out',
				scrollTo: { y: s.y, autoKill: true },
				onComplete: () => (gliding = false),
				onInterrupt: () => (gliding = false)
			});
		} else gliding = false;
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
			cancelAnimationFrame(raf);
			tween?.kill();
		};
	});
</script>

<button
	type="button"
	class="next"
	class:hidden={!hasNext}
	class:gliding
	class:dock-left={dockLeft}
	bind:this={btn}
	style:--lift="{lift}px"
	aria-label={UI.label}
	title={UI.label}
	onclick={go}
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
	.next:hover {
		background: var(--paper-deep);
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
			right: 1.5rem;
			bottom: 1.5rem;
		}
		.next.dock-left {
			left: 1.5rem;
			right: auto;
		}
	}
</style>
