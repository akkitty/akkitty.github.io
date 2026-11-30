// The hand-over to the flowchart: the user's line (DETAILS.handover) and four real buttons for the
// favourite part of the chosen game. The pick goes to useStory().setFavouritePart. The flowchart itself is
// not built here (the user is revising it); after a pick a quiet todo line says it comes next.
import { DETAILS } from '../../copy.js';
import { useStory } from '../../lib/story.jsx';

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
						aria-pressed={favouritePart === key}
						onClick={() => setFavouritePart(key)}
					>
						<span className="cap">{label}</span>
					</button>
				))}
			</div>
			<p className="ch-next" aria-live="polite">
				{favouritePart && (
					<span className="todo" title="To fill in">
						next: the flowchart
					</span>
				)}
			</p>
		</div>
	);
}

export const HandoverText = () => <p className="ch-handover">{DETAILS.handover}</p>;
