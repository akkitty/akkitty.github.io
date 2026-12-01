// Chapter 5: the flowchart (field: paper, the story's first colour again). The user's sketch: left column
// "Flowchart" and their note on picking and dotted squares; right column the tree, growing downward as the
// reader picks (FlowTree). Starts from the chosen gateway game (story `chosen`; none = Catan) and the
// favourite part picked at the end of the details chapter (story `favouritePart`; none = the first
// question asks). The data and the tree load once the chapter is near. No count of remaining games is
// shown anywhere (the user, 2026-11-30).
import { useEffect, useRef, useState } from 'react';
import { useStory } from '../lib/story.jsx';
import { FLOWCHART } from '../copy.js';
import { gatewayKey, loadFlowGames } from './flowchart/data.js';
import { CATAN, loadGatewayGames } from './gateway/games.js';
import FlowTree from './flowchart/FlowTree.jsx';
import './flowchart/flowchart.css';

export default function Flowchart() {
	const { chosen, favouritePart } = useStory();
	const el = useRef(null);
	const [games, setGames] = useState(null);
	const [bubbles, setBubbles] = useState([]);

	useEffect(() => {
		let on = true;
		const io = new IntersectionObserver(
			(entries) => {
				if (!entries.some((e) => e.isIntersecting)) return;
				io.disconnect();
				loadFlowGames()
					.then((g) => on && setGames(g))
					.catch((e) => console.warn('Flowchart: no data.', e));
				loadGatewayGames()
					.then((b) => on && setBubbles(b))
					.catch(() => {});
			},
			{ rootMargin: '150% 0px' }
		);
		io.observe(el.current);
		return () => {
			on = false;
			io.disconnect();
		};
	}, []);

	const id = chosen ?? CATAN;
	const key = gatewayKey(id);
	const b = bubbles.find((g) => g.id === id);

	return (
		// data-native-scroll: the pager leaves wheel and keys alone here, so the reader can scroll the grown
		// tree freely and go back to any earlier choice
		<section id="flowchart" ref={el} className="fc-chapter" aria-labelledby="fc-heading" data-native-scroll>
			<div className="fc-aside">
				<h2 id="fc-heading" className="fc-heading plate" tabIndex={-1}>
					{FLOWCHART.heading}
				</h2>
				<p className="fc-note">{FLOWCHART.note}</p>
				<p className="fc-note fc-note-dotted">{FLOWCHART.noteDotted}</p>
			</div>
			<div className="fc-main">
				{games ? (
					<FlowTree
						key={`${key}|${favouritePart ?? ''}`}
						gatewayKey={key}
						first={favouritePart}
						games={games}
						bubble={b && { fill: b.fill, src: b.src, w: b.w, h: b.h }}
					/>
				) : (
					<p className="fc-small" role="status">
						Loading…
					</p>
				)}
			</div>
		</section>
	);
}
