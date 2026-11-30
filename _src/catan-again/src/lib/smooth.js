// Lenis smooth scrolling driven by GSAP's ticker, so ScrollTrigger and Lenis share one clock
// (the pattern from the Lenis README). Off under prefers-reduced-motion: native scrolling then.
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { pagerTakes } from './pager.js';

gsap.registerPlugin(ScrollTrigger);

export const reducedMotion = () =>
	typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let lenis = null;

export function startSmoothScroll() {
	if (lenis || reducedMotion()) return () => {};
	// Wheel input that the pager takes (pager.js) is left alone by Lenis: the pager moves one stop per gesture.
	lenis = new Lenis({
		lerp: 0.12,
		wheelMultiplier: 1,
		syncTouch: false,
		virtualScroll: (d) => !pagerTakes(d.event)
	});
	lenis.on('scroll', ScrollTrigger.update);
	const tick = (time) => lenis.raf(time * 1000);
	gsap.ticker.add(tick);
	gsap.ticker.lagSmoothing(0);
	return () => {
		gsap.ticker.remove(tick);
		lenis.destroy();
		lenis = null;
	};
}

export const getLenis = () => lenis;

/** Resolves once the web fonts are in (or after `cap` ms, so a slow font never holds the page back). */
export const fontsReady = (cap = 1500) =>
	typeof document === 'undefined' || !document.fonts
		? Promise.resolve()
		: Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, cap))]);

// The serif and the wide grotesk load from Google Fonts after the first layout. Every trigger measured before
// then is off by the text's change in height, so measure again once they are in (GSAP: refresh after fonts).
if (typeof document !== 'undefined' && document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
export { gsap, ScrollTrigger };

if (import.meta.env.DEV && typeof window !== 'undefined') window.__ST = ScrollTrigger; // debugging aid (dev only)
