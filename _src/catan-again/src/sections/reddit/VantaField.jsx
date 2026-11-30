// The chapter's "blue background": a slow, low-contrast Vanta FOG in the field's own blues.
// Runs only while the chapter is on screen; flat var(--field-reddit) under reduced motion, without
// WebGL, or if the effect fails to load.
import { useEffect, useRef, useState } from 'react';

function hasWebGL() {
	try {
		const c = document.createElement('canvas');
		return !!(c.getContext('webgl2') || c.getContext('webgl'));
	} catch {
		return false;
	}
}

export default function VantaField() {
	const host = useRef(null);
	const [ready, setReady] = useState(false);

	useEffect(() => {
		const el = host.current;
		if (!el) return undefined;
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !hasWebGL()) return undefined;
		let effect = null;
		let io = null;
		let cancelled = false;
		let running = true;
		// Span the section's full width (not 100vw, which counts the scrollbar and overflows).
		const section = el.closest('section') || el.parentElement;
		const fit = () => {
			const s = section.getBoundingClientRect();
			const p = el.parentElement.getBoundingClientRect();
			el.style.left = `${s.left - p.left}px`;
			el.style.width = `${section.clientWidth}px`;
			effect?.resize?.();
		};
		fit();
		const ro = new ResizeObserver(fit);
		ro.observe(section);

		const pause = () => {
			if (!effect || !running) return;
			running = false;
			window.cancelAnimationFrame(effect.req);
		};
		const resume = () => {
			if (!effect || running) return;
			running = true;
			effect.prevNow = performance.now();
			effect.animationLoop();
		};

		Promise.all([import('three-vanta'), import('vanta/dist/vanta.fog.min.js')])
			.then(([THREE, mod]) => {
				if (cancelled) return;
				// The UMD build arrives wrapped once or twice depending on the bundler's interop.
				const FOG = [mod?.default?.default, mod?.default, mod].find((f) => typeof f === 'function');
				if (!FOG) return;
				effect = FOG({
					el,
					THREE,
					mouseControls: false,
					touchControls: false,
					gyroControls: false,
					minHeight: 200,
					minWidth: 200,
					baseColor: 0x1f4f8f,
					lowlightColor: 0x1a4581,
					midtoneColor: 0x25599c,
					highlightColor: 0x3168ab,
					blurFactor: 0.7,
					speed: 0.45,
					zoom: 0.8
				});
				setReady(true);
				io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? resume() : pause()), { rootMargin: '100px 0px' });
				io.observe(section);
			})
			.catch(() => {
				/* flat field stays */
			});

		return () => {
			cancelled = true;
			io?.disconnect();
			ro.disconnect();
			try {
				effect?.destroy();
			} catch {
				/* already gone */
			}
		};
	}, []);

	return <div ref={host} className={`reddit-vanta${ready ? ' is-ready' : ''}`} aria-hidden="true" />;
}
