// CountUp, from React Bits by David Haz, MIT + Commons Clause
// (https://github.com/DavidHaz/react-bits, src/content/TextAnimations/CountUp).
// Adapted for this site: only the "count" mode, driven by GSAP (already on the page) instead of
// motion/react, started by a prop instead of an in-view hook, and the final value is always in the
// accessibility tree (the animating digits are aria-hidden). Under reduced motion it shows the final
// value straight away.
import { useEffect, useRef } from 'react';
import { gsap, reducedMotion } from '../lib/smooth.js';

const fmt = (v, separator) => {
	const int = Math.round(v).toString();
	return separator ? int.replace(/\B(?=(\d{3})+(?!\d))/g, separator) : int;
};

export default function IntroCountUp({ to, from = 0, duration = 1.6, delay = 0, separator = ',', startWhen = true, className = '' }) {
	const text = useRef(null);
	const value = useRef({ v: from });

	useEffect(() => {
		const el = text.current;
		if (!el) return;
		if (!startWhen) return;
		if (reducedMotion()) {
			value.current.v = to;
			el.textContent = fmt(to, separator);
			return;
		}
		const tween = gsap.to(value.current, {
			v: to,
			duration,
			delay,
			ease: 'expo.out',
			onUpdate: () => (el.textContent = fmt(value.current.v, separator))
		});
		return () => tween.kill();
	}, [to, duration, delay, separator, startWhen]);

	return (
		<span className={`cu ${className}`} data-final={fmt(to, separator)}>
			<span aria-hidden="true" ref={text} className="cu-live">
				{fmt(from, separator)}
			</span>
			<span className="sr-only">{fmt(to, separator)}</span>
		</span>
	);
}
