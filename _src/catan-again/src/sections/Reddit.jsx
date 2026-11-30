// Chapter 2: Reddit findings (field: blue). Text boxes on the left, stacking up as you scroll (the user:
// "have the textboxes rise to meet the I scraped reddit textbox"); the graph on the right morphs through
// the phases in reddit/layout.js. Box 3 plays the ranking axis, the zoom out and the yellow lines by itself.
import { useEffect, useState } from 'react';
import Chapter from '../components/Chapter.jsx';
import Rich from '../components/Rich.jsx';
import { REDDIT, REDDIT_HEADING } from '../copy.js';
import { ScrollTrigger } from '../lib/smooth.js';
import RedditGraphic from './reddit/RedditGraphic.jsx';
import VantaField from './reddit/VantaField.jsx';
import './reddit/reddit.css';

const PHONE = '(max-width: 859px)'; // Chapter's breakpoint

// Step i -> phase. Box 3 ("However...") is one stop: arriving at it plays the ranking axis, the zoom
// out and the yellow lines on their own, in order (the user, 2026-11-30: "should happen automatically
// after I click to the ... textbox"); RedditGraphic plays every phase in between. Box 4 is the hand-off.
function phaseOf(i) {
	if (i === 0) return 0;
	if (i === 1) return 1;
	if (i === 2) return 4;
	return 5;
}

export default function Reddit() {
	const [phase, setPhase] = useState('pre');
	const [phone, setPhone] = useState(() => window.matchMedia(PHONE).matches);

	useEffect(() => {
		const mq = window.matchMedia(PHONE);
		const on = () => setPhone(mq.matches);
		mq.addEventListener('change', on);
		return () => mq.removeEventListener('change', on);
	}, []);

	// Same windows as Chapter's: desktop, each (spacer) step crossing 60% of the screen; phone, the box's
	// centre between 88% and 50% (the lower half, where the box shows).
	useEffect(() => {
		const steps = [...document.querySelectorAll('#reddit [data-step]')];
		const triggers = steps.map((el, i) =>
			ScrollTrigger.create({
				trigger: phone ? el.firstElementChild || el : el,
				start: phone ? 'center 88%' : 'top 60%',
				end: phone ? 'center 50%' : 'bottom 60%',
				onUpdate: (self) => self.isActive && setPhase(phaseOf(i)),
				onToggle: (self) => self.isActive && setPhase(phaseOf(i)),
				onLeave: i === steps.length - 1 ? () => setPhase(5) : undefined,
				onLeaveBack: i === 0 ? () => setPhase('pre') : undefined
			})
		);
		// Phone: the heading scrolls over the chart too, so (like the boxes) it shows only in the lower part.
		const heading = document.querySelector('#reddit .chapter-heading');
		if (phone && heading)
			triggers.push(
				ScrollTrigger.create({
					trigger: heading,
					start: 'top bottom',
					end: 'bottom 58%',
					toggleClass: { targets: heading, className: 'rd-shown' }
				})
			);
		return () => triggers.forEach((t) => t.kill());
	}, [phone]);

	return (
		<Chapter
			id="reddit"
			field="reddit"
			label="Reddit findings"
			layout="reverse"
			stack
			beats={[1, 1, 1, 1]}
			heading={<h2 className="reddit-heading plate">{REDDIT_HEADING}</h2>}
			steps={REDDIT.map((p, i) => (
				<p key={i}>
					<Rich parts={p} />
				</p>
			))}
			graphic={() => (
				<>
					<VantaField />
					<RedditGraphic phase={phase} />
				</>
			)}
		/>
	);
}
