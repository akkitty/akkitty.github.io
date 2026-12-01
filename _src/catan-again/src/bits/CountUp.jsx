// CountUp, from React Bits by David Haz (https://reactbits.dev), MIT + Commons Clause.
// Adapted for this site: count mode only, driven by GSAP instead of motion/react (not installed),
// counts when `start` turns true (not on view), restarts from 0 when `start` turns false again,
// tabular numerals, instant under prefers-reduced-motion. The final value is always in the DOM text
// for screen readers (the visible digits are aria-hidden while counting).
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

export default function CountUp({ to, from = 0, decimals = 0, duration = 1.1, delay = 0, start = true, prefix = '', suffix = '', className = '', style }) {
	const ref = useRef(null);
	const fmt = (v) => `${prefix}${v.toFixed(decimals)}${suffix}`;

	useEffect(() => {
		const el = ref.current;
		if (!el) return undefined;
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (!start) {
			el.textContent = fmt(from);
			return undefined;
		}
		if (reduce) {
			el.textContent = fmt(to);
			return undefined;
		}
		const o = { v: from };
		const tw = gsap.to(o, {
			v: to,
			duration,
			delay,
			ease: 'expo.out',
			onUpdate: () => (el.textContent = fmt(o.v)),
			onComplete: () => (el.textContent = fmt(to))
		});
		return () => tw.kill();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [start, to, from, decimals, duration, delay]);

	return (
		<span className={`cu ${className}`} data-final={fmt(to)} style={style}>
			<span ref={ref} className="cu-live" aria-hidden="true">
				{fmt(start ? to : from)}
			</span>
			<span className="sr-only">{fmt(to)}</span>
		</span>
	);
}
