// Lenis smooth scrolling driven by GSAP's ticker, so ScrollTrigger and Lenis share one clock
// (the pattern from the Lenis README). Off under prefers-reduced-motion: native scrolling then.
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export const reducedMotion = () =>
	typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let lenis = null;

export function startSmoothScroll() {
	if (lenis || reducedMotion()) return () => {};
	lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 1, syncTouch: false });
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
export { gsap, ScrollTrigger };

if (import.meta.env.DEV && typeof window !== 'undefined') window.__ST = ScrollTrigger; // debugging aid (dev only)
