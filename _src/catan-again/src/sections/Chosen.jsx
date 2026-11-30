// Chapter 4: the chosen game's details (field: dark). Round 4 (the user, 2026-11-30):
// - all the stats appear at once as one panel ("no need to click through"), with the Reddit rank and the
//   game's radar chart (StatsPanel);
// - no hand-over sentence or arrow: the four "favourite part" buttons hang beneath the game's bubble, on
//   lines drawn from the bubble down to each button (PartButtons; a pick goes to the flowchart).
// Layout: desktop = bubble, lines and buttons on the left, the panel on the right, over flat dark hills;
// phones = bubble, lines and buttons, then the panel, in one column. One entrance when the chapter arrives
// (Emil: one entrance per container): the bubble floats down, the lines draw, the buttons and panel rise.
// Not a Chapter (no steps): it registers one pager stop at its top. No pick in chapter 3: Catan.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useStory } from '../lib/story.jsx';
import { ScrollTrigger } from '../lib/smooth.js';
import { registerStep } from '../lib/pager.js';
import { CATAN, loadGatewayGames } from './gateway/games.js';
import { loadGameStats } from './chosen/details.js';
import StatsPanel from './chosen/Stats.jsx';
import { PartButtons } from './chosen/Handover.jsx';
import './chosen/chosen.css';

const tiltOf = (id) => ((id * 37) % 13) - 6; // degrees, the same rule as the bubble map's stickers
const WIRE_H = 48; // px between the name and the buttons
/** A smooth S-curve from the top centre down to a button's centre. */
const wire = (cx, x) => `M${cx} 0 C${cx} ${WIRE_H * 0.6}, ${x} ${WIRE_H * 0.4}, ${x} ${WIRE_H}`;

export default function Chosen() {
	const { chosen } = useStory();
	const [games, setGames] = useState([]);
	const [stats, setStats] = useState(null);
	const [arrived, setArrived] = useState(false);
	const root = useRef(null);
	const hang = useRef(null);
	const [wires, setWires] = useState({ w: 0, xs: [] });

	// the buttons' centres, measured (one row of 4 on desktop, two rows of 2 on phones: wire the top row)
	useLayoutEffect(() => {
		const el = hang.current;
		if (!el) return undefined;
		const measure = () => {
			const o = el.getBoundingClientRect();
			const rs = [...el.querySelectorAll('.ch-part')].map((b) => b.getBoundingClientRect());
			const top = rs.length ? Math.min(...rs.map((r) => r.top)) : 0;
			const xs = rs.filter((r) => r.top - top < 4).map((r) => Math.round(r.left - o.left + r.width / 2));
			setWires((w) => (w.w === Math.round(o.width) && w.xs.join() === xs.join() ? w : { w: Math.round(o.width), xs }));
		};
		measure();
		const ro = new ResizeObserver(measure);
		ro.observe(el);
		return () => ro.disconnect();
	}, []);

	useEffect(() => {
		let on = true;
		loadGatewayGames()
			.then((g) => on && setGames(g))
			.catch((e) => console.warn('Chosen: no games.', e));
		loadGameStats()
			.then((s) => on && setStats(s))
			.catch((e) => console.warn('Chosen: no stats.', e));
		return () => {
			on = false;
		};
	}, []);

	useEffect(() => {
		const el = root.current;
		const arrive = ScrollTrigger.create({
			trigger: el,
			start: 'top 60%',
			onEnter: () => setArrived(true),
			onLeaveBack: () => setArrived(false)
		});
		if (arrive.progress > 0) setArrived(true);
		// one stop for the pager: the chapter's top
		const stop = ScrollTrigger.create({ trigger: el, start: 'top top', end: '+=4' });
		const off = registerStep(stop, 'block', 1, el);
		return () => {
			off();
			stop.kill();
			arrive.kill();
		};
	}, []);

	const id = chosen ?? CATAN;
	const game = games.find((g) => g.id === id);
	const g = stats?.get(id);

	return (
		<section
			id="chosen"
			ref={root}
			className={`chapter-details field-chosen${arrived ? ' is-arrived' : ''}`}
			aria-labelledby="ch-heading"
		>
			<svg className="ch-hills" viewBox="0 0 800 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
				<path d="M0 360 C 140 300, 260 290, 400 330 S 650 300, 800 340 V 600 H 0 Z" fill="#22352a" />
				<path d="M0 430 C 180 380, 330 400, 470 420 S 700 390, 800 410 V 600 H 0 Z" fill="#101a13" />
				<path d="M0 500 C 220 470, 420 480, 560 500 S 740 490, 800 495 V 600 H 0 Z" fill="#070b08" />
			</svg>
			<div className="ch-layout">
				<div className="ch-left">
					<figure className="ch-bubble" key={game?.id ?? 'none'}>
						<div className="ch-bubble-float">
							<div className="ch-disc" style={{ background: game?.fill ?? 'var(--meeple-blue)' }}>
								{game && (
									<span className="ch-sticker" style={{ transform: `rotate(${tiltOf(game.id)}deg)` }}>
										<img src={game.src} alt="" width={game.w} height={game.h} decoding="async" />
									</span>
								)}
							</div>
						</div>
						<h2 className="ch-heading" id="ch-heading" tabIndex={-1} translate="no">
							{game?.name ?? 'Catan'}
						</h2>
					</figure>
					<div className="ch-hang" ref={hang}>
						{/* curved lines from the bubble's name down to each button, drawn from the buttons' real
						    positions (a stretched viewBox broke the drawing of the outer two at some widths) */}
						<svg className="ch-lines" width={wires.w} height={WIRE_H} aria-hidden="true">
							{wires.xs.map((x) => (
								<path key={x} d={wire(wires.w / 2, x)} pathLength="1" />
							))}
						</svg>
						<PartButtons />
					</div>
				</div>
				<div className="ch-right">{g ? <StatsPanel g={g} /> : <p className="ch-wait">…</p>}</div>
			</div>
		</section>
	);
}
