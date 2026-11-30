// Chapter 4: the chosen game (field: dark). Left: the reader's pick from chapter 3 as a single bubble that
// floats down from the top when the chapter arrives and settles over flat dark hills; the gateway's arch
// stands small on the far hill behind, the way you came. Right: the user's placeholder text ("yet to do",
// kept visible). No pick: Catan.
import { useEffect, useRef, useState } from 'react';
import Chapter from '../components/Chapter.jsx';
import Rich from '../components/Rich.jsx';
import { CHOSEN } from '../copy.js';
import { useStory } from '../lib/story.jsx';
import { ScrollTrigger } from '../lib/smooth.js';
import { CATAN, loadGatewayGames } from './gateway/games.js';
import './chosen/chosen.css';

export default function Chosen() {
	const { chosen } = useStory();
	const [games, setGames] = useState([]);

	useEffect(() => {
		let on = true;
		loadGatewayGames()
			.then((g) => on && setGames(g))
			.catch((e) => console.warn('Chosen: no games.', e));
		return () => {
			on = false;
		};
	}, []);

	const game = games.find((g) => g.id === (chosen ?? CATAN));

	return (
		<Chapter
			id="chosen"
			field="chosen"
			label="Chosen game"
			heading={
				<h2 className="ch-heading" translate="no">
					{game?.name ?? 'Catan'}
				</h2>
			}
			steps={CHOSEN.map((p, i) => (
				<p key={i}>
					<Rich parts={p} />
				</p>
			))}
			graphic={() => <ChosenGraphic game={game} />}
		/>
	);
}

const tiltOf = (id) => ((id * 37) % 13) - 6; // degrees, the same rule as the bubble map's stickers

function ChosenGraphic({ game }) {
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
			<svg className="ch-hills" viewBox="0 0 800 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
				<path d="M0 360 C 140 300, 260 290, 400 330 S 650 300, 800 340 V 600 H 0 Z" fill="#22352a" />
				{/* the gateway, small on the far hill: where the reader came from (left of the bubble on desktop;
				    cropped away on narrow phones) */}
				<g fill="#22352a" transform="translate(104 282)">
					<path d="M0 50 V 22 A 18 18 0 0 1 36 22 V 50 H 27 V 24 A 9 9 0 0 0 9 24 V 50 Z" />
				</g>
				<path d="M0 430 C 180 380, 330 400, 470 420 S 700 390, 800 410 V 600 H 0 Z" fill="#101a13" />
				<path d="M0 500 C 220 470, 420 480, 560 500 S 740 490, 800 495 V 600 H 0 Z" fill="#070b08" />
			</svg>
			{game && (
				<figure className="ch-bubble" key={game.id}>
					<div className="ch-bubble-float">
						<div className="ch-disc" style={{ background: game.fill }}>
							<span className="ch-sticker" style={{ transform: `rotate(${tiltOf(game.id)}deg)` }}>
								<img src={game.src} alt={game.name} width={game.w} height={game.h} decoding="async" />
							</span>
						</div>
					</div>
				</figure>
			)}
		</div>
	);
}
