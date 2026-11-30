// A key figure inside a text box (Rich's { n } parts: "21,894", "2.8%", "39 games"). When its box is
// shown it counts up from zero once (GSAP, exponential ease-out), keeping the figure's own format: the
// same decimals, the thousands commas when it has them, and the words after the number. Figures that do
// not start with a number ("thousands", "top 100") stay as they are.
// - No layout shift: the final text sits invisibly underneath and sets the width; the count is drawn over it.
// - Screen readers get the final text only.
// - Reduced motion, or no script: the final figure, no count.
// "Shown" is the box's own state from Chapter.jsx: a stack item that is in (desktop stacks), or a step
// that is active (desktop) or shown (phones). Outside a chapter it counts when it scrolls into view.
import { useLayoutEffect, useRef } from 'react';
import { gsap, ScrollTrigger, reducedMotion } from '../lib/smooth.js';

const NUM = /^(\d[\d,]*(?:\.\d+)?)(.*)$/s;

export default function Fig({ text }) {
	const live = useRef(null);

	useLayoutEffect(() => {
		const el = live.current;
		const m = NUM.exec(text);
		if (!el || !m || reducedMotion()) return undefined;
		const [, num, rest] = m;
		const target = parseFloat(num.replace(/,/g, ''));
		const decimals = num.includes('.') ? num.split('.')[1].length : 0;
		const nf = new Intl.NumberFormat('en', {
			minimumFractionDigits: decimals,
			maximumFractionDigits: decimals,
			useGrouping: num.includes(',')
		});
		const counter = { v: 0 };
		const paint = () => (el.textContent = nf.format(counter.v) + rest);
		// the true figure stays on until the count starts: a box the reader skips past never shows a 0

		let started = false;
		const ctx = gsap.context(() => {});
		const go = () => {
			if (started) return;
			started = true;
			paint();
			ctx.add(() =>
				gsap.to(counter, {
					v: target,
					duration: target < 100 ? 0.9 : 1.4,
					delay: 0.15, // after the box has begun to rise
					ease: 'expo.out',
					onUpdate: paint,
					onComplete: () => (el.textContent = text) // end on the exact original string
				})
			);
		};

		const box = el.closest('.stack-item, .step');
		const isShown = () => box.matches('.stack-item.is-in, .step.is-active, .step.is-shown');
		let mo = null;
		let st = null;
		if (box) {
			if (isShown()) go();
			else {
				mo = new MutationObserver(() => isShown() && (go(), mo.disconnect()));
				mo.observe(box, { attributes: true, attributeFilter: ['class'] });
			}
		} else {
			st = ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: go });
		}

		return () => {
			mo?.disconnect();
			st?.kill();
			ctx.revert();
			el.textContent = text;
		};
	}, [text]);

	return (
		<strong className="fig">
			<span className="fig-size" aria-hidden="true">
				{text}
			</span>
			<span className="fig-live" ref={live} aria-hidden="true">
				{text}
			</span>
			<span className="sr-only">{text}</span>
		</strong>
	);
}
