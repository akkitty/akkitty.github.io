// One chapter of the story: a full-bleed flat field (its own colour) with the graphic in the left
// column (sticky) and the text boxes in the right column (the user's sketch). Each text box is a step;
// the graphic gets the active step and the progress through the chapter.
//
// <Chapter id field="reddit" heading={...} steps={[node, node]} graphic={(step, progress) => node} />
// - field: 'intro' | 'reddit' | 'gateway' | 'chosen' (colours in tokens.css)
// - heading: the chapter's h2 (or h1 for the intro), shown above the first text box
// - layout: 'split' (default: graphic left, text right) | 'reverse' (text left, graphic right) |
//   'overlay' (the graphic takes the full width; the text boxes float over it, on the right)
// - stack (desktop only): the boxes don't scroll away; each new box rises to sit under the ones before
//   it, so several are on screen at once (the scroll length still comes from one spacer per step)
// - beats: stops per step for the pager, e.g. [1, 1, 3, 1] when step 2's graphic plays three states
// - keepLast (phones): the last box stays shown after it is scrolled past (for the page's last chapter)
// Phones (< 860px): the graphic sticks behind as a full screen and the text boxes scroll over it, one at
// a time, shown only in the lower half (whatever the layout or stack).
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ScrollTrigger } from '../lib/smooth.js';
import { registerStep } from '../lib/pager.js';
import './Chapter.css';

export default function Chapter({
	id,
	field,
	heading,
	steps,
	graphic,
	label,
	stepMinHeight = '85svh',
	layout = 'split',
	stack = false,
	keepLast = false,
	beats = null
}) {
	const root = useRef(null);
	const [step, setStep] = useState(0);
	const [progress, setProgress] = useState(0);
	const [shown, setShown] = useState(-1); // the box whose trigger is live (phones show only this one)
	const [phone, setPhone] = useState(() => window.matchMedia('(max-width: 859px)').matches);

	useEffect(() => {
		const mq = window.matchMedia('(max-width: 859px)');
		const on = () => setPhone(mq.matches);
		mq.addEventListener('change', on);
		return () => mq.removeEventListener('change', on);
	}, []);

	useEffect(() => {
		const el = root.current;
		const boxes = [...el.querySelectorAll('[data-step]')];
		// Desktop: a step is active while its block crosses 60% of the screen. Phone: the graphic fills the
		// screen behind the text, so a box counts (and shows) only while it is in the lower half; it fades out
		// before it can cross the chart in the top half (CSS: .step:not(.is-active) .step-box).
		const triggers = boxes.map((box, i) =>
			ScrollTrigger.create({
				trigger: phone ? box.firstElementChild : box,
				start: phone ? 'center 88%' : 'top 60%',
				end: phone ? 'center 50%' : 'bottom 60%',
				onToggle: (self) => {
					if (self.isActive) {
						setStep(i);
						setShown(i);
					} else if (keepLast && i === boxes.length - 1 && self.direction === 1) {
						// the last box stays once reached (e.g. the page's last chapter, whose buttons must stay usable)
					} else setShown((v) => (v === i ? -1 : v));
				},
				// back above the first box (e.g. "Back to the top", or a jump to the page top): the graphic
				// returns to its first state instead of keeping the last step it showed
				onLeaveBack: i === 0 ? () => setStep(0) : undefined
			})
		);
		// every step is a stop for the pager (paged scrolling and the Next / Back buttons)
		const unregister = triggers.map((t, i) => registerStep(t, phone ? 'box' : 'block', beats?.[i] ?? 1, el));
		triggers.push(
			ScrollTrigger.create({
				trigger: el,
				start: 'top top',
				end: 'bottom bottom',
				onUpdate: (self) => setProgress(self.progress)
			})
		);
		return () => {
			unregister.forEach((u) => u());
			triggers.forEach((t) => t.kill());
		};
	}, [steps.length, phone, keepLast, beats?.join()]);

	const stacked = stack && !phone;

	// Stack fit: if the boxes shown so far run past the bottom of the screen, the stack slides up so the
	// newest box is fully on screen (older ones, and the heading, move up out of view).
	const stackRef = useRef(null);
	useLayoutEffect(() => {
		const st = stackRef.current;
		if (!st) return;
		const fit = () => {
			const items = st.querySelectorAll('.stack-item');
			const last = items[Math.min(step, items.length - 1)];
			if (!last) return;
			const top = parseFloat(getComputedStyle(st).top) || 0;
			const bottom = top + last.offsetTop + last.offsetHeight; // untransformed
			const room = window.innerHeight - 88; // clear of the Next / Back buttons
			st.style.setProperty('--stack-shift', `${-Math.max(0, bottom - room)}px`);
		};
		fit();
		window.addEventListener('resize', fit);
		return () => window.removeEventListener('resize', fit);
	}, [step, stacked]);

	return (
		<section
			id={id}
			ref={root}
			className={`chapter field-${field} layout-${layout}${stacked ? ' is-stacked' : ''}`}
			aria-label={label}
		>
			<div className="chapter-graphic" aria-hidden={graphic ? undefined : 'true'}>
				<div className="chapter-graphic-inner">{graphic?.(step, progress)}</div>
			</div>
			<div className="chapter-text">
				{stacked ? (
					<>
						<div className="chapter-stack" ref={stackRef}>
							{heading && <div className="chapter-heading">{heading}</div>}
							{steps.map((s, i) => (
								<div key={i} className={`stack-item${i <= step ? ' is-in' : ''}${i === step ? ' is-active' : ''}`}>
									<div className="step-box">{s}</div>
								</div>
							))}
						</div>
						{steps.map((_, i) => (
							<div key={i} data-step={i} className="step step-spacer" style={{ '--step-h': stepMinHeight }} aria-hidden="true" />
						))}
					</>
				) : (
					<>
						{heading && <div className="chapter-heading">{heading}</div>}
						{steps.map((s, i) => (
							<div
								key={i}
								data-step={i}
								className={`step${i === step ? ' is-active' : ''}${i === shown ? ' is-shown' : ''}`}
								style={{ '--step-h': stepMinHeight }}
							>
								<div className="step-box">{s}</div>
							</div>
						))}
					</>
				)}
			</div>
		</section>
	);
}
