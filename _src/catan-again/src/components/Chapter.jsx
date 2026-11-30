// One chapter of the story: a full-bleed flat field (its own colour) with the graphic in the left
// column (sticky) and the text boxes in the right column (the user's sketch). Each text box is a step;
// the graphic gets the active step and the progress through the chapter.
//
// <Chapter id field="reddit" heading={...} steps={[node, node]} graphic={(step, progress) => node} />
// - field: 'intro' | 'reddit' | 'gateway' | 'chosen' (colours in tokens.css)
// - heading: the chapter's h2 (or h1 for the intro), shown above the first text box
// - stepClass: optional class per step box
// Phones (< 860px): the graphic sticks behind as a full screen and the text boxes scroll over it.
import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from '../lib/smooth.js';
import './Chapter.css';

export default function Chapter({ id, field, heading, steps, graphic, label, stepMinHeight = '85svh' }) {
	const root = useRef(null);
	const [step, setStep] = useState(0);
	const [progress, setProgress] = useState(0);

	useEffect(() => {
		const el = root.current;
		const boxes = [...el.querySelectorAll('[data-step]')];
		const triggers = boxes.map((box, i) =>
			ScrollTrigger.create({
				trigger: box,
				start: 'top 60%',
				end: 'bottom 60%',
				onToggle: (self) => self.isActive && setStep(i)
			})
		);
		triggers.push(
			ScrollTrigger.create({
				trigger: el,
				start: 'top top',
				end: 'bottom bottom',
				onUpdate: (self) => setProgress(self.progress)
			})
		);
		return () => triggers.forEach((t) => t.kill());
	}, [steps.length]);

	return (
		<section id={id} ref={root} className={`chapter field-${field}`} aria-label={label}>
			<div className="chapter-graphic" aria-hidden={graphic ? undefined : 'true'}>
				<div className="chapter-graphic-inner">{graphic?.(step, progress)}</div>
			</div>
			<div className="chapter-text">
				{heading && <div className="chapter-heading">{heading}</div>}
				{steps.map((s, i) => (
					<div key={i} data-step={i} className={`step${i === step ? ' is-active' : ''}`} style={{ minHeight: stepMinHeight }}>
						<div className="step-box">{s}</div>
					</div>
				))}
			</div>
		</section>
	);
}
