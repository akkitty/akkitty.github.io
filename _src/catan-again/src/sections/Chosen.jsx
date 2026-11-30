// Chapter 4: the chosen game's details (field: dark). The user's sketch:
// - Left (graphic): the chosen game's bubble floats down and settles over flat dark hills, with a box beside
//   it (the game's name, the chapter's heading); a second box over the hills holds the four "favourite part"
//   buttons, and under the band the user's hand-over line points up at it (an arrow). Desktop only: on
//   phones the hand-over is the last text box instead, since the graphic sits behind the text there.
// - Right (text): the stats, one box per group, stacking up as you scroll (Chapter's `stack`).
// No pick in chapter 3: Catan.
import { useEffect, useRef, useState } from 'react';
import Chapter from '../components/Chapter.jsx';
import { useStory } from '../lib/story.jsx';
import { ScrollTrigger } from '../lib/smooth.js';
import { CATAN, loadGatewayGames } from './gateway/games.js';
import { loadGameStats } from './chosen/details.js';
import { statSteps } from './chosen/Stats.jsx';
import { HandoverText, PartButtons } from './chosen/Handover.jsx';
import './chosen/chosen.css';

const PHONE = '(max-width: 859px)'; // Chapter's breakpoint

export default function Chosen() {
	const { chosen } = useStory();
	const [games, setGames] = useState([]);
	const [stats, setStats] = useState(null);
	const [phone, setPhone] = useState(() => window.matchMedia(PHONE).matches);

	useEffect(() => {
		let on = true;
		loadGatewayGames()
			.then((g) => on && setGames(g))
			.catch((e) => console.warn('Chosen: no games.', e));
		loadGameStats()
			.then((s) => on && setStats(s))
			.catch((e) => console.warn('Chosen: no stats.', e));
		const mq = window.matchMedia(PHONE);
		const onMq = () => setPhone(mq.matches);
		mq.addEventListener('change', onMq);
		return () => {
			on = false;
			mq.removeEventListener('change', onMq);
		};
	}, []);

	const id = chosen ?? CATAN;
	const game = games.find((g) => g.id === id);
	const g = stats?.get(id);

	const steps = g ? statSteps(g) : [<p key="wait">…</p>];
	if (g && phone)
		steps.push(
			<div key="handover">
				<HandoverText />
				<PartButtons />
			</div>
		);

	return (
		<Chapter
			id="chosen"
			field="chosen"
			label={game ? `${game.name}: details` : 'Chosen game'}
			steps={steps}
			stack
			keepLast
			stepMinHeight="60svh"
			graphic={(step) => (
				<ChosenGraphic game={game} desktopHandover={!phone} showHandover={!!g && step >= steps.length - 1} />
			)}
		/>
	);
}

const tiltOf = (id) => ((id * 37) % 13) - 6; // degrees, the same rule as the bubble map's stickers

function ChosenGraphic({ game, desktopHandover, showHandover }) {
	const el = useRef(null);
	const [arrived, setArrived] = useState(false);

	useEffect(() => {
		const section = el.current.closest('section') ?? el.current;
		const st = ScrollTrigger.create({
			trigger: section,
			start: 'top 55%',
			onEnter: () => setArrived(true),
			onLeaveBack: () => setArrived(false)
		});
		if (st.progress > 0) setArrived(true);
		return () => st.kill();
	}, []);

	return (
		<div className={`ch-graphic${arrived ? ' is-arrived' : ''}`} ref={el}>
			<div className="ch-band">
				<svg className="ch-hills" viewBox="0 0 800 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
					<path d="M0 360 C 140 300, 260 290, 400 330 S 650 300, 800 340 V 600 H 0 Z" fill="#22352a" />
					{/* the gateway, small on the far hill (right of the bubble): where the reader came from */}
					<g fill="#22352a" transform="translate(420 282)">
						<path d="M0 50 V 22 A 18 18 0 0 1 36 22 V 50 H 27 V 24 A 9 9 0 0 0 9 24 V 50 Z" />
					</g>
					<path d="M0 430 C 180 380, 330 400, 470 420 S 700 390, 800 410 V 600 H 0 Z" fill="#101a13" />
					<path d="M0 500 C 220 470, 420 480, 560 500 S 740 490, 800 495 V 600 H 0 Z" fill="#070b08" />
				</svg>
				<div className="ch-top">
					{game && (
						<figure className="ch-bubble" key={game.id}>
							<div className="ch-bubble-float">
								<div className="ch-disc" style={{ background: game.fill }}>
									<span className="ch-sticker" style={{ transform: `rotate(${tiltOf(game.id)}deg)` }}>
										<img src={game.src} alt="" width={game.w} height={game.h} decoding="async" />
									</span>
								</div>
							</div>
						</figure>
					)}
					<div className="ch-namebox">
						<h2 className="ch-heading" translate="no">
							{game?.name ?? 'Catan'}
						</h2>
					</div>
				</div>
			</div>
			{desktopHandover && (
				<div className={`ch-handover-wrap${showHandover ? ' is-shown' : ''}`} inert={!showHandover}>
					<div className="ch-partbox">
						<PartButtons />
					</div>
					<HandoverText />
					<svg className="ch-arrow" viewBox="0 0 60 90" width="60" height="90" aria-hidden="true">
						<path d="M6 84 C 16 52, 32 30, 50 10" />
						<path d="M39 11 L51 8 L50 20" />
					</svg>
				</div>
			)}
		</div>
	);
}
