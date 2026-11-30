// Chapter 1, Intro (field: paper). The title and the left graphic live in intro/IntroGraphic.jsx;
// the text boxes are the user's INTRO copy, one per step. Step 2 (the shelf) carries the sketch's blue
// dashed bracket down its left edge.
import { useCallback, useEffect, useMemo, useState } from 'react';
import Chapter from '../components/Chapter.jsx';
import Rich from '../components/Rich.jsx';
import { INTRO } from '../copy.js';
import IntroGraphic from './intro/IntroGraphic.jsx';
import './intro/intro.css';

const BASE = import.meta.env.BASE_URL;
const getJSON = (p) =>
	fetch(BASE + p).then((r) => {
		if (!r.ok) throw new Error(`${p}: ${r.status}`);
		return r.json();
	});

function useIntroData() {
	const [data, setData] = useState({ games: null, shelf: null, collection: null, names: null, bggGames: null });
	useEffect(() => {
		let off = false;
		Promise.all([getJSON('data/bubble-games.json'), getJSON('data/shelf-boxes.json'), getJSON('data/reddit-mentions.json'), getJSON('data/collection.json')])
			.then(([games, shelf, reddit, collection]) => {
				if (off) return;
				setData({ games, shelf, collection: collection.games, names: reddit.top.map((t) => t.name), bggGames: reddit.meta.bgg_games });
			})
			.catch((e) => console.error('Intro data failed to load', e));
		return () => {
			off = true;
		};
	}, []);
	return data;
}

export default function Intro() {
	const data = useIntroData();
	const graphic = useCallback((step) => <IntroGraphic step={step} data={data} />, [data]);
	const steps = useMemo(
		() =>
			INTRO.map((parts, i) =>
				i === 1 ? (
					<div key={i} className="intro-bracket">
						<p>
							<Rich parts={parts} />
						</p>
					</div>
				) : (
					<p key={i}>
						<Rich parts={parts} />
					</p>
				)
			),
		[]
	);
	return <Chapter id="intro" field="intro" label="Intro" steps={steps} graphic={graphic} />;
}
