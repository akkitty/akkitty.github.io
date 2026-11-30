// Chapter 3: gateway games (field: meadow). The 3D stone arch in its meadow (reused from the board-games
// site) fills the whole chapter (layout "overlay": the sky and meadow run behind the text column too; the
// arch is framed in the left part). The nine gateway games fall in as bubbles when the chapter arrives.
// Right: the user's two text boxes. At "Do you have a favorite?" the bubbles fly over to the choosing area
// under the question and become the choices (BubblePicker); the pick flies into the archway and the other
// eight become gems. The pick goes to the shared story state (chapter 4 shows it).
// No pick when the reader scrolls on past the question: Catan (shown, not stored; chapter 4 falls back to
// Catan too).
import { useCallback, useEffect, useRef, useState } from 'react';
import Chapter from '../components/Chapter.jsx';
import Rich from '../components/Rich.jsx';
import { GATEWAY } from '../copy.js';
import { useStory } from '../lib/story.jsx';
import { getLenis, reducedMotion } from '../lib/smooth.js';
import { CATAN, loadGatewayGames } from './gateway/games.js';
import GatewayScene from './gateway/GatewayScene.jsx';
import BubblePicker from './gateway/BubblePicker.jsx';
import './gateway/gateway.css';

const clamp01 = (x) => Math.min(1, Math.max(0, x));
// Chapter progress where the camera's move ends: desktop, as the question comes into view; phones sooner,
// so the arch is up in the top part before the first text box scrolls over it.
const SCENE_END = 0.62;
const SCENE_END_PHONE = 0.32;
const PHONE = '(max-width: 859px)';
const PASSED = 0.93; // chapter progress after which "no pick" means Catan
const FRAME_X = 0.3;

/** Scroll to the details chapter and put keyboard focus on its heading. */
function toDetails() {
	const target = document.getElementById('chosen');
	if (!target) return;
	const lenis = getLenis();
	if (lenis && !reducedMotion()) lenis.scrollTo(target, { duration: 1.4, force: true });
	else target.scrollIntoView({ block: 'start' });
	document.getElementById('ch-heading')?.focus({ preventScroll: true });
} // desktop: the arch's centre, as a share of the chapter's width (text on the right)

export default function Gateway() {
	const { chosen, setChosen } = useStory();
	const [games, setGames] = useState([]);
	const [passed, setPassed] = useState(false);
	const [step, setStep] = useState(0);
	const [progress, setProgress] = useState(0);
	const [seen, setSeen] = useState(false); // reached the question at least once
	const [picked, setPicked] = useState(false); // picked during this visit to the question
	const [hidden, setHidden] = useState(false); // the 3D bubbles are out in the picker
	const [phone, setPhone] = useState(() => window.matchMedia(PHONE).matches);
	const scene = useRef(null);
	const canvas = useRef(null);
	const landed = useRef(false);

	useEffect(() => {
		let on = true;
		loadGatewayGames()
			.then((g) => on && setGames(g))
			.catch((e) => console.warn('Gateway: no games.', e));
		const mq = window.matchMedia(PHONE);
		const onMq = () => setPhone(mq.matches);
		mq.addEventListener('change', onMq);
		return () => {
			on = false;
			mq.removeEventListener('change', onMq);
		};
	}, []);

	const atQuestion = step === 1 && progress > 0.3 && progress < PASSED;
	// "Passed" only after the reader has been at the question and then scrolled on (not on a jump).
	useEffect(() => {
		if (atQuestion) setSeen(true);
		else setPicked(false); // leaving the question: the bubbles come back to choose again next time
	}, [atQuestion]);
	useEffect(() => {
		if (seen && progress >= PASSED) setPassed(true);
	}, [seen, progress]);

	const shown = chosen ?? (passed ? CATAN : null);
	const open = atQuestion && !picked && games.length > 0;
	const sceneChosen = open || hidden ? null : shown;

	// After a pick: once the gems have formed (~1.8 s in the scene), move on to the details chapter.
	const onward = useRef(0);
	useEffect(() => () => clearTimeout(onward.current), []);
	const onReleased = useCallback(
		(id) => {
			if (id != null) {
				landed.current = true;
				setPicked(true);
				setChosen(id);
				clearTimeout(onward.current);
				onward.current = setTimeout(toDetails, reducedMotion() ? 600 : 1900);
			}
			setHidden(false);
		},
		[setChosen]
	);
	const onGathered = useCallback(() => setHidden(true), []);
	const chosenName = games.find((g) => g.id === chosen)?.name;

	const steps = [
		<div key="0">
			{/* the heading rides in the first box, so no scroll stop can leave it cut off above the screen */}
			<h2 className="gw-heading plate">Gateway games</h2>
			<p>
				<Rich parts={GATEWAY[0]} />
			</p>
		</div>,
		<div key="1" className="gw-ask">
			<p className="gw-question">
				<Rich parts={GATEWAY[1]} />
			</p>
			{games.length > 0 && (
				<BubblePicker
					games={games}
					open={open}
					chosen={chosen}
					scene={scene}
					canvas={canvas}
					onGathered={onGathered}
					onReleased={onReleased}
				/>
			)}
			<p className="sr-only" aria-live="polite">
				{chosenName ? `${chosenName} settles in the archway; the other eight become gems.` : ''}
			</p>
		</div>
	];

	return (
		<Chapter
			id="gateway"
			field="gateway"
			label="Gateway games"
			layout="overlay"
			steps={steps}
			graphic={(s, p) => (
				<GatewayGraphic
					step={s}
					progress={p}
					onStep={setStep}
					onProgress={setProgress}
					phone={phone}
					games={games}
					chosen={sceneChosen}
					hidden={hidden}
					landed={landed}
					scene={scene}
					canvas={canvas}
					onPick={setChosen}
				/>
			)}
		/>
	);
}

// Chapter hands the step and progress to the graphic; they are lifted to Gateway for the picker.
function GatewayGraphic({ step, progress, onStep, onProgress, phone, games, chosen, hidden, landed, scene, canvas, onPick }) {
	useEffect(() => onStep(step), [step, onStep]);
	useEffect(() => onProgress(progress), [progress, onProgress]);
	return (
		<div className="gw-graphic">
			<GatewayScene
				progress={clamp01(progress / (phone ? SCENE_END_PHONE : SCENE_END))}
				chosen={chosen}
				hidden={hidden}
				landedRef={landed}
				games={games}
				onPick={onPick}
				api={scene}
				canvasRef={canvas}
				frameX={phone ? 0.5 : FRAME_X}
			/>
		</div>
	);
}
