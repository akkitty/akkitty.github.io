// The hand-over to the flowchart: four real buttons for the favourite part of the chosen game, hanging from
// the game's bubble (Chosen.jsx draws the lines). The user's line (DETAILS.handover) is the group's
// accessible name only (user, round 4: remove the visible sentence). The pick goes to useStory().setFavouritePart, and the page then moves on
// to the flowchart chapter (#flowchart), which starts from that part.
import { DETAILS } from '../../copy.js';
import { useStory } from '../../lib/story.jsx';
import { getLenis, reducedMotion } from '../../lib/smooth.js';

/** Scroll to the flowchart chapter (a short beat first, so the pressed button registers). */
function toFlowchart() {
	const target = document.getElementById('flowchart');
	if (!target) return;
	setTimeout(() => {
		const lenis = getLenis();
		if (lenis && !reducedMotion()) lenis.scrollTo(target, { duration: 1.2, force: true });
		else target.scrollIntoView({ block: 'start' });
		// keyboard and screen readers follow: focus the chapter's heading
		document.getElementById('fc-heading')?.focus({ preventScroll: true });
	}, 250);
}

const PARTS = [
	['mechanics', DETAILS.labels.mechanics],
	['theme', DETAILS.labels.theme],
	['complexity', DETAILS.labels.complexity],
	['time', DETAILS.labels.time]
];

export function PartButtons() {
	const { favouritePart, setFavouritePart } = useStory();
	return (
		<div className="ch-parts">
			<div className="ch-parts-grid" role="group" aria-label={DETAILS.handover}>
				{PARTS.map(([key, label]) => (
					<button
						key={key}
						type="button"
						className="ch-part"
						data-part
						aria-pressed={favouritePart === key}
						onClick={() => {
							setFavouritePart(key);
							toFlowchart();
						}}
					>
						<span className="cap">{label}</span>
					</button>
				))}
			</div>
		</div>
	);
}
