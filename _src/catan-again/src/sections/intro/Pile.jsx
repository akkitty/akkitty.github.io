// A small pile of the user's boxes, lying flat on the top edge of the shelf text box: their real side
// photos (public/images/shelf, the `side` file in shelf-boxes.json), at their real sizes (box_cm) on
// one scale. Which four, and how they lie, is Claude's choice (they read well side-on).
// Catan has no shelf photo, so it is not in the pile.
import { memo } from 'react';

const BASE = import.meta.env.BASE_URL;

// bottom of the pile first. `face`: which measured side the photo shows (length x thickness, cm).
// `turn`: how to turn the photo so the box lies flat with its title the right way up.
// `dx`: offset from the pile's left edge (cm), `tilt`: a hair off straight (deg).
const PILE = [
	{ slug: 'wingspan', face: ['w', 'd'], turn: 180, dx: 0, tilt: 0 },
	{ slug: 'everdell', face: ['w', 'd'], turn: -90, dx: 1.6, tilt: -0.8 },
	{ slug: 'codenames', face: ['h', 'd'], turn: 180, dx: 4.2, tilt: 0.6 },
	{ slug: 'sky-team', face: ['h', 'd'], turn: 0, dx: 2.4, tilt: -1.1 }
];

function Pile({ shelf }) {
	if (!shelf) return null;
	const bySlug = new Map(shelf.map((b) => [b.slug, b]));
	const boxes = PILE.map((p) => ({ ...p, b: bySlug.get(p.slug) })).filter((p) => p.b?.box_cm && p.b.side);
	return (
		<div className="intro-pile" aria-hidden="true">
			{boxes
				.slice()
				.reverse()
				.map((p, k) => {
					const i = boxes.length - 1 - k; // 0 = bottom
					const L = p.b.box_cm[p.face[0]];
					const T = p.b.box_cm[p.face[1]];
					const sideways = Math.abs(p.turn) === 90;
					return (
						<span
							key={p.slug}
							className="ip-box"
							style={{
								width: `calc(var(--cm) * ${L})`,
								height: `calc(var(--cm) * ${T})`,
								marginLeft: `calc(var(--cm) * ${p.dx})`,
								'--tilt': `${p.tilt}deg`,
								'--i': i
							}}
						>
							<img
								src={BASE + p.b.side.src}
								alt=""
								width={p.b.side.w}
								height={p.b.side.h}
								loading="lazy"
								decoding="async"
								draggable="false"
								style={
									sideways
										? {
												width: `calc(var(--cm) * ${T})`,
												height: `calc(var(--cm) * ${L})`,
												transform: `translate(-50%, -50%) rotate(${p.turn}deg)`
											}
										: { width: '100%', height: '100%', transform: `translate(-50%, -50%) rotate(${p.turn}deg)` }
								}
							/>
						</span>
					);
				})}
		</div>
	);
}

export default memo(Pile);
