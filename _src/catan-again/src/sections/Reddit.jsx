// Chapter 2: Reddit findings (field: blue). The graphic morphs through the phases in
// reddit/layout.js; the phase comes from where the reader is inside each step box, so step 2 shows
// the mark first and then zooms into the bars, and step 3 shows the pair first and then zooms out.
import { useEffect, useState } from 'react';
import Chapter from '../components/Chapter.jsx';
import Rich from '../components/Rich.jsx';
import { REDDIT, REDDIT_HEADING } from '../copy.js';
import { ScrollTrigger } from '../lib/smooth.js';
import RedditGraphic from './reddit/RedditGraphic.jsx';
import VantaField from './reddit/VantaField.jsx';
import './reddit/reddit.css';

// Step box i, progress p through it (same window as Chapter's: top 60% to bottom 60%) -> phase.
function phaseOf(i, p) {
	if (i === 0) return 0;
	if (i === 1) return p < 0.5 ? 1 : 2;
	if (i === 2) return p < 0.5 ? 3 : 4;
	if (i === 3) return 5;
	return 6;
}

export default function Reddit() {
	const [phase, setPhase] = useState(0);

	useEffect(() => {
		const boxes = [...document.querySelectorAll('#reddit [data-step]')];
		const triggers = boxes.map((box, i) =>
			ScrollTrigger.create({
				trigger: box,
				start: 'top 60%',
				end: 'bottom 60%',
				onUpdate: (self) => self.isActive && setPhase(phaseOf(i, self.progress)),
				onToggle: (self) => self.isActive && setPhase(phaseOf(i, self.progress)),
				onLeave: i === boxes.length - 1 ? () => setPhase(6) : undefined,
				onLeaveBack: i === 0 ? () => setPhase(0) : undefined
			})
		);
		return () => triggers.forEach((t) => t.kill());
	}, []);

	return (
		<Chapter
			id="reddit"
			field="reddit"
			label="Reddit findings"
			heading={<h2 className="reddit-heading">{REDDIT_HEADING}</h2>}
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
