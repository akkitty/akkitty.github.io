// Chapter 1, Intro (field: paper), overlay layout: the title and the bubble map take the full width
// (intro/IntroGraphic.jsx) and the user's INTRO boxes float over the map. The shelf box (1) carries the
// sketch's blue dashed bracket and a small pile of the user's boxes lying on its top edge.
// Desktop: a box fades out before it can reach the title (the title stays clear).
import { useCallback, useEffect, useMemo, useState } from 'react';
import Chapter from '../components/Chapter.jsx';
import Rich from '../components/Rich.jsx';
import { INTRO } from '../copy.js';
import { ScrollTrigger } from '../lib/smooth.js';
import IntroGraphic from './intro/IntroGraphic.jsx';
import Pile from './intro/Pile.jsx';
import Gems from './intro/Gems.jsx';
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

// Desktop: each box (and the pile on box 1) fades once its top would cross the bottom of the title.
function useClearTitle(ready) {
	useEffect(() => {
		if (!ready) return;
		const mq = window.matchMedia('(min-width: 860px)');
		let triggers = [];
		const setup = () => {
			triggers.forEach((t) => t.kill());
			triggers = [];
			if (!mq.matches) return;
			const root = document.getElementById('intro');
			const head = root?.querySelector('.ig-head');
			const inner = root?.querySelector('.chapter-graphic-inner');
			if (!head || !inner) return;
			// the title's bottom in the sticky graphic, without its transform (it shrinks in later steps)
			const limit = (box) => {
				const g = inner.getBoundingClientRect();
				const h = head.getBoundingClientRect();
				const k = Number(head.dataset.k) || 1; // boxes only show once the title is compact
				const extra = box.querySelector('.intro-pile, .intro-gems');
				return Math.round(h.top - g.top + head.offsetHeight * k + 16 + (extra ? extra.offsetHeight : 0));
			};
			triggers = [...root.querySelectorAll('.step-box')].map((box) =>
				ScrollTrigger.create({
					trigger: box,
					start: () => `top ${limit(box)}px`,
					end: 'max',
					invalidateOnRefresh: true,
					toggleClass: { targets: box, className: 'is-past' }
				})
			);
		};
		setup();
		mq.addEventListener('change', setup);
		return () => {
			mq.removeEventListener('change', setup);
			triggers.forEach((t) => t.kill());
		};
	}, [ready]);
}

export default function Intro() {
	const data = useIntroData();
	const graphic = useCallback((step) => <IntroGraphic step={step} data={data} />, [data]);
	const steps = useMemo(
		() =>
			INTRO.map((parts, i) =>
				i === 1 || i === INTRO.length - 1 ? (
					<div key={i} className="intro-holder">
						{i === 1 ? <Pile shelf={data.shelf} /> : <Gems shelf={data.shelf} />}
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
		[data.shelf]
	);
	useClearTitle(!!data.shelf);
	return <Chapter id="intro" field="intro" label="Intro" layout="overlay" stepMinHeight="72svh" steps={steps} graphic={graphic} />;
}
