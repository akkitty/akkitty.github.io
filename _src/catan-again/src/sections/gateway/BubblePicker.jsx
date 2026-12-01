// "Do you have a favorite?": the nine game bubbles that float round the arch fly over to the choosing area
// beside the question and become the choices there (user, round 3: "let the game bubbles around the arch
// fly to the choosing section and let them be clickable"). They are real buttons (name as the accessible
// label, shown on hover and focus); the 3D bubbles hide while these are out.
// - open: the scene's bubbles are first let out of the gems (if a game was in the arch), then each HTML
//   bubble starts at its 3D bubble's screen position and moves to its slot (FLIP with the Web Animations API).
// - pick: the picked bubble flies into the archway, the others back to their places in the ring; then the
//   3D scene takes over (the pick starts in the archway, the others swirl into the sockets as gems).
// - closed by scrolling away: all fly back to the ring, the 3D bubbles come back.
// Reduced motion (or no 3D scene): they fade in and out in place.
//
// <BubblePicker games open chosen scene={ref to the scene API} canvas={ref to the canvas}
//   onGathered={() => ...} onReleased={(pickedId | null) => ...} />
import { useEffect, useRef, useState } from 'react';
import { reducedMotion } from '../../lib/smooth.js';
import Magnet from '../../bits/Magnet.jsx';
import { CATAN } from './games.js';

const tiltOf = (id) => ((id * 37) % 13) - 6; // degrees, the bubble map's sticker tilt

// The cluster (user, 2026-11-30: "catan to be larger and in the centre, and the rest clustered around
// catan"): Catan large in the middle of a 340 x 300 box, the other eight on a loose ellipse round it (a
// little jitter in angle, distance and size so it stays relaxed, not a clock face). Checked: no two
// bubbles closer than their radii plus ~14 px, which leaves room for the drift.
// x, y = centre, d = diameter, r = tilt (deg), t = drift period (s).
const CENTRE = { x: 170, y: 150, d: 112, r: 0, t: 9.4 };
const RING = [
	{ a: -100, k: 1.0, d: 74, r: -4, t: 7.2 },
	{ a: -52, k: 1.03, d: 68, r: 5, t: 8.4 },
	{ a: -8, k: 0.97, d: 72, r: -2, t: 6.6 },
	{ a: 38, k: 1.02, d: 70, r: 3, t: 9.1 },
	{ a: 82, k: 0.99, d: 74, r: -5, t: 7.8 },
	{ a: 130, k: 1.02, d: 68, r: 4, t: 6.9 },
	{ a: 176, k: 0.97, d: 72, r: -3, t: 8.8 },
	{ a: 220, k: 1.03, d: 70, r: 6, t: 7.4 }
].map(({ a, k, ...o }) => {
	const t = (a * Math.PI) / 180;
	return { ...o, x: Math.round(CENTRE.x + 125 * k * Math.cos(t)), y: Math.round(CENTRE.y + 108 * k * Math.sin(t)) };
});
/** Slot per game: Catan in the centre, the rest round it in their given order. */
function slotsFor(games) {
	const out = new Map();
	let n = 0;
	for (const g of games) out.set(g.id, g.id === CATAN ? CENTRE : RING[n++ % RING.length]);
	return out;
}
const IN_MS = 700;
const OUT_MS = 520;
// non-uniform stagger, gaps shrinking (Emil: no metronome staggers)
const delayOf = (i) => Math.round(150 * Math.sqrt(i));

export default function BubblePicker({ games, open, chosen, scene, canvas, onGathered, onReleased }) {
	const [phase, setPhase] = useState('closed'); // closed | gathering | open | leaving
	const root = useRef(null);
	const buttons = useRef(new Map());
	const run = useRef(0); // bumps on each transition so a stale one stops

	// Screen positions of the 3D bubbles, in page (client) px, keyed by game id.
	const sources = () => {
		const s = scene.current;
		const c = canvas.current;
		if (!s || !c) return null;
		const rect = c.getBoundingClientRect();
		const map = new Map();
		for (const b of s.bubbleScreens()) map.set(b.id, { x: rect.left + b.x, y: rect.top + b.y, r: b.r });
		const home = s.homeScreen();
		return { map, home: home && { x: rect.left + home.x, y: rect.top + home.y, r: home.r } };
	};

	const transformTo = (el, p) => {
		const b = el.getBoundingClientRect();
		const r = b.width / 2;
		const dx = p.x - (b.left + r);
		const dy = p.y - (b.top + r);
		return `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${(p.r / r).toFixed(3)})`;
	};

	// ---- open / close, driven by `open`
	useEffect(() => {
		const id = ++run.current;
		const still = () => id !== run.current;
		const flat = reducedMotion() || !scene.current;

		if (open && (phase === 'closed' || phase === 'leaving')) {
			setPhase('gathering');
			(async () => {
				// let the gems out first (the scene sends them back to bubbles in ~0.7 s)
				const t0 = performance.now();
				while (!flat && scene.current && scene.current.gemLevel() > 0 && performance.now() - t0 < 1500) {
					await new Promise((r) => requestAnimationFrame(r));
					if (still()) return;
				}
				const src = flat ? null : sources();
				onGathered();
				setPhase('open');
				await new Promise((r) => requestAnimationFrame(r));
				if (still()) return;
				games.forEach((g, i) => {
					const el = buttons.current.get(g.id);
					const from = src?.map.get(g.id);
					if (!el) return;
					el.getAnimations().forEach((a) => a.cancel());
					if (!from)
						el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease', fill: 'backwards' });
					else
						el.animate([{ transform: transformTo(el, from) }, { transform: 'none' }], {
							duration: IN_MS,
							delay: delayOf(i),
							easing: 'cubic-bezier(0.77, 0, 0.175, 1)',
							fill: 'backwards'
						});
				});
			})();
		} else if (!open && (phase === 'open' || phase === 'gathering')) {
			leave(null);
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open]);

	async function leave(picked) {
		const id = ++run.current;
		const flat = reducedMotion() || !scene.current;
		setPhase('leaving');
		const src = flat ? null : sources();
		const anims = games.map((g, i) => {
			const el = buttons.current.get(g.id);
			if (!el) return null;
			const to = picked === g.id ? src?.home : src?.map.get(g.id);
			const from = getComputedStyle(el).transform;
			el.getAnimations().forEach((a) => a.cancel());
			if (!to)
				return el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease', fill: 'forwards' });
			return el.animate(
				[{ transform: from === 'none' ? 'none' : from }, { transform: transformTo(el, to) }],
				{
					duration: picked === g.id ? OUT_MS + 120 : OUT_MS,
					delay: picked === g.id ? 0 : delayOf(i) * 0.4,
					easing: 'cubic-bezier(0.77, 0, 0.175, 1)',
					fill: 'forwards'
				}
			);
		});
		await Promise.all(anims.map((a) => a?.finished.catch(() => {})));
		if (id !== run.current) return;
		setPhase('closed');
		onReleased(picked);
		requestAnimationFrame(() => buttons.current.forEach((el) => el.getAnimations().forEach((a) => a.cancel())));
	}

	const out = phase === 'open' || phase === 'gathering' || phase === 'leaving';
	const slots = slotsFor(games);
	return (
		<>
			{/* the subtitle under the question, in the same box (user, 2026-12-01) */}
			<p className="gw-sub">Pick one</p>
		<div
			ref={root}
			className={`gw-choices is-${phase}`}
			role="group"
			aria-label="Gateway games"
			hidden={!out}
		>
			{games.map((g, i) => {
				const c = slots.get(g.id);
				return (
				<Magnet
					key={g.id}
					padding={18}
					magnetStrength={8}
					maxOffset={5}
					disabled={phase !== 'open'}
					wrapperClassName="gw-slot"
					style={{
						position: 'absolute',
						'--x': c.x,
						'--y': c.y,
						'--d': c.d,
						rotate: `${c.r}deg`,
						animationDuration: `${c.t}s`,
						animationDelay: `${-i * 1.3}s`
					}}
				>
					<button
						ref={(el) => (el ? buttons.current.set(g.id, el) : buttons.current.delete(g.id))}
						type="button"
						className="gw-bubble"
						aria-label={g.name}
						aria-pressed={chosen === g.id}
						disabled={phase !== 'open'}
						onClick={() => phase === 'open' && leave(g.id)}
						style={{ '--fill': g.fill }}
					>
						<span className="gw-bubble-sticker" style={{ transform: `rotate(${tiltOf(g.id)}deg)` }}>
							<img src={g.src} alt="" width={g.w} height={g.h} decoding="async" />
						</span>
						<span className="gw-bubble-name" aria-hidden="true" translate="no">
							{g.name}
						</span>
					</button>
				</Magnet>
				);
			})}
		</div>
		</>
	);
}
