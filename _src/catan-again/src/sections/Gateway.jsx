// Chapter 3: gateway games (field: meadow). Left: the 3D stone arch in a meadow (reused from the
// board-games site); the nine gateway games fall in as bubbles when the chapter arrives, and a flat
// snakes-and-ladders box turns up with the first text and is left behind. Right: the user's two text boxes;
// the second ("Do you have a favorite?") holds the picker: the chosen game settles in the archway and the
// other eight become gems. The pick goes to the shared story state (chapter 4 shows it).
// No pick when the reader scrolls on past the question: Catan (shown, not stored; chapter 4 falls back
// to Catan too).
import { useCallback, useEffect, useState } from 'react';
import Chapter from '../components/Chapter.jsx';
import Rich from '../components/Rich.jsx';
import { GATEWAY } from '../copy.js';
import { useStory } from '../lib/story.jsx';
import { CATAN, loadGatewayGames } from './gateway/games.js';
import GatewayScene from './gateway/GatewayScene.jsx';
import SnakeBox from './gateway/SnakeBox.jsx';
import Picker from './gateway/Picker.jsx';
import './gateway/gateway.css';

const clamp01 = (x) => Math.min(1, Math.max(0, x));
// Chapter progress where the camera's move ends: desktop, as the question comes into view; phones sooner,
// so the arch is up in the top part before the first text box scrolls over it.
const SCENE_END = 0.62;
const SCENE_END_PHONE = 0.32;
const phone = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 859px)').matches;
const PASSED = 0.93; // chapter progress after which "no pick" means Catan

export default function Gateway() {
	const { chosen, setChosen } = useStory();
	const [games, setGames] = useState([]);
	const [hover, setHover] = useState(null);
	const [passed, setPassed] = useState(false);
	const onPassed = useCallback(() => setPassed(true), []);

	useEffect(() => {
		let on = true;
		loadGatewayGames()
			.then((g) => on && setGames(g))
			.catch((e) => console.warn('Gateway: no games.', e));
		return () => {
			on = false;
		};
	}, []);

	const shown = chosen ?? (passed ? CATAN : null);

	const steps = [
		<p key="0">
			<Rich parts={GATEWAY[0]} />
		</p>,
		<div key="1">
			<p className="gw-question">
				<Rich parts={GATEWAY[1]} />
			</p>
			{games.length > 0 && <Picker games={games} chosen={shown} onPick={setChosen} onHover={setHover} />}
		</div>
	];

	return (
		<Chapter
			id="gateway"
			field="gateway"
			label="Gateway games"
			heading={<h2 className="gw-heading">Gateway games</h2>}
			steps={steps}
			graphic={(step, progress) => (
				<GatewayGraphic
					step={step}
					progress={progress}
					games={games}
					chosen={shown}
					hover={hover}
					onPick={setChosen}
					onPassed={onPassed}
				/>
			)}
		/>
	);
}

function GatewayGraphic({ step, progress, games, chosen, hover, onPick, onPassed }) {
	// "Passed" only after the reader has been at the question and then scrolled on (not on a jump or while
	// the page above is still settling its height).
	const [seen, setSeen] = useState(false);
	const atQuestion = step === 1 && progress > 0.4 && progress < PASSED;
	useEffect(() => {
		if (atQuestion) setSeen(true);
	}, [atQuestion]);
	const isPassed = seen && progress >= PASSED;
	useEffect(() => {
		if (isPassed) onPassed();
	}, [isPassed, onPassed]);
	return (
		<div className="gw-graphic">
			<GatewayScene progress={clamp01(progress / (phone() ? SCENE_END_PHONE : SCENE_END))} chosen={chosen} hover={hover} games={games} onPick={onPick} />
			<SnakeBox shown={progress > 0 || step > 0} leave={(progress - 0.3) / 0.25} />
		</div>
	);
}
