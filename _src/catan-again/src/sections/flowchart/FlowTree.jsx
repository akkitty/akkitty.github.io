// The recommendation flowchart as a drawn tree (the user's sketch, chapter 5): the chosen gateway game's
// bubble at the top, then one node per question with its options as boxes (the gateway's own tags solid,
// tags NOT in the gateway dotted), the picked option highlighted and the path drawn down to the next
// question; at the end the tree branches into four games: the 3 best matches and something different.
// The reader can change any earlier answer; the path re-grows from there.
//
// React port of reuse/flowchart/FlowchartDraft.svelte. The logic (steps, order, matching, scoring, the
// opposite) is reuse/flowchart/*.js, used as is. All wording here is Claude's, from the draft (see README).
//
// <FlowTree gatewayKey="catan" first="mechanics" games={rows} bubble={{ fill, src, w, h }}
//   onCount={(n, of) => ...} />
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { start, CATEGORIES } from '../../reuse/flowchart/flow.js';
import { gameRange, stepOrder, normaliseCategory, singleTheme } from '../../reuse/flowchart/options.js';
import { recommend, opposite, matchesAll, eligible, nearVia, POINTS, FINAL_OPTIONS } from '../../reuse/flowchart/score.js';
import { ScrollTrigger, getLenis, reducedMotion } from '../../lib/smooth.js';
import { registerStep } from '../../lib/pager.js';
import RadarChart from './RadarChart.jsx';
import { asset } from './data.js';

const CAT_LABEL = { theme: 'Theme', mechanic: 'Mechanics', complexity: 'Complexity', time: 'Length' };
const MULTI = ['theme', 'mechanic'];
const plural = (cat) => (cat === 'theme' ? 'themes' : 'mechanics');
const nf = new Intl.NumberFormat('en');
const bgg = (g) => `https://boardgamegeek.com/boardgame/${g.bgg_id}`;
const themeVar = (s) => (s === 'party' ? 'var(--theme-party-solid)' : s ? `var(--theme-${s})` : 'var(--ink-muted)');
const fmtTime = (g) => {
	const [a, b] = gameRange(g);
	return a === b ? `${a} min` : `${a}–${b} min`;
};
const fmtPlayers = (g) => (g.min_players === g.max_players ? `${g.min_players}` : `${g.min_players}–${g.max_players}`);

export default function FlowTree({ gatewayKey, first, games, bubble, onCount }) {
	const flow = useMemo(() => start(gatewayKey, first), [gatewayKey, first]);
	const gw = flow.gateway;
	const steps = flow.steps;
	const pool = useMemo(() => eligible(games, gw), [games, gw]);
	const gwGame = useMemo(() => games.find((g) => g.bgg_id === gw.id) ?? null, [games, gw]);
	const given = flow.first;

	const [vals, setVals] = useState({});
	const [draft, setDraft] = useState({ theme: [], mechanic: [] });
	const moved = useRef(false); // the reader just answered: move focus and scroll to the new node

	const firstCat = given ?? normaliseCategory(vals.first);
	const ORDER = useMemo(
		() => [...(given ? [] : ['first']), ...(firstCat ? stepOrder(firstCat, gw) : [])],
		[given, firstCat, gw]
	);
	const catLabel = (id) => (id === 'theme' && singleTheme(gw) ? `Theme: ${gw.themes[0]}` : CAT_LABEL[id]);
	const answered = (k) => (k === 'first' ? firstCat != null : vals[k] != null);
	const current = firstCat ? (ORDER.find((k) => !answered(k)) ?? 'done') : 'first';
	const shown = current === 'done' ? ORDER : ORDER.slice(0, ORDER.indexOf(current) + 1);

	const choicesFrom = useCallback(
		(v) => ({
			first: firstCat,
			theme: v.theme ?? flow.preset.theme,
			mechanic: v.mechanic,
			players: v.players,
			complexity: v.complexity,
			time: v.time
		}),
		[firstCat, flow]
	);

	const countUpTo = (k) => {
		const v = {};
		for (const key of ORDER) {
			if (key !== 'first') v[key] = vals[key];
			if (key === k) break;
		}
		return pool.filter((g) => matchesAll(g, choicesFrom(v), steps, gw)).length;
	};
	const liveCount = useMemo(() => {
		const v = { ...vals };
		if (MULTI.includes(current) && draft[current].length) v[current] = draft[current];
		return pool.filter((g) => matchesAll(g, choicesFrom(v), steps, gw)).length;
	}, [vals, draft, current, pool, choicesFrom, steps, gw]);
	useEffect(() => onCount?.(liveCount, pool.length), [liveCount, pool.length, onCount]);

	const result = useMemo(() => {
		if (current !== 'done' || !pool.length) return null;
		const c = choicesFrom(vals);
		const top = recommend(games, c, steps, gw, FINAL_OPTIONS + 2);
		const finals = top.slice(0, FINAL_OPTIONS);
		return { finals, opp: opposite(games, c, steps, gw, top[0], finals) };
	}, [current, pool, choicesFrom, vals, games, steps, gw]);

	// ---- answers (same rules as the draft)
	const dropFrom = (key) => {
		const next = { ...vals };
		for (const k of ORDER.slice(ORDER.indexOf(key))) delete next[k];
		return next;
	};
	function answer(key, value) {
		moved.current = true;
		if (key === 'first') {
			setVals({ first: value }); // a new first category changes the whole order: start again
			setDraft({ theme: [], mechanic: [] });
		} else {
			const next = dropFrom(key);
			next[key] = value;
			setVals(next);
		}
	}
	function toggle(key, id) {
		const cur = draft[key];
		const picks = cur.includes(id) ? cur.filter((x) => x !== id) : cur.length < 2 ? [...cur, id] : [cur[1], id];
		setDraft({ ...draft, [key]: picks });
		if (vals[key] != null) setVals(dropFrom(key)); // editing a confirmed step re-opens it
	}
	function restart() {
		moved.current = true;
		setVals({});
		setDraft({ theme: [], mechanic: [] });
	}

	// ---- the tree's lines, measured from the laid-out nodes
	const tree = useRef(null);
	const [lines, setLines] = useState({ w: 0, h: 0, paths: [] });
	const layoutKey = `${shown.join(',')}|${JSON.stringify(vals)}|${JSON.stringify(draft)}|${result ? result.finals.length : 0}`;
	useLayoutEffect(() => {
		const root = tree.current;
		if (!root) return undefined;
		const measure = () => {
			const o = root.getBoundingClientRect();
			const box = (el) => {
				const r = el.getBoundingClientRect();
				return { cx: r.left - o.left + r.width / 2, top: r.top - o.top, bottom: r.bottom - o.top };
			};
			const elbow = (a, b, cls) => {
				const mid = a.bottom + (b.top - a.bottom) / 2;
				return { d: `M${a.cx} ${a.bottom} V${mid} H${b.cx} V${b.top}`, cls };
			};
			const paths = [];
			const nodes = [...root.querySelectorAll('[data-node]')];
			// the trunk: from the bottom of each node (under its options and count) down to the next question;
			// the picked options' own branches are drawn thick below, so the path reads through the tree
			for (let i = 1; i < nodes.length; i++) {
				const a = box(nodes[i - 1]);
				const b = box(nodes[i].querySelector('[data-q]'));
				paths.push({ d: `M${b.cx} ${a.bottom + 6} V${b.top}`, cls: 'is-path' });
			}
			for (const n of nodes) {
				const q = n.querySelector('[data-q]');
				if (!q || n.matches('[data-start]')) continue;
				const a = box(q);
				for (const opt of n.querySelectorAll('[data-opt]'))
					paths.push(elbow(a, box(opt), opt.dataset.picked === 'true' ? 'is-path' : 'is-branch'));
			}
			setLines({ w: root.offsetWidth, h: root.offsetHeight, paths });
		};
		measure();
		const ro = new ResizeObserver(measure);
		ro.observe(root);
		root.addEventListener('animationend', measure); // a new node measured mid-rise: measure again once it lands
		return () => {
			ro.disconnect();
			root.removeEventListener('animationend', measure);
		};
	}, [layoutKey]);

	// ---- after an answer: focus the new node's question and bring it on screen
	useEffect(() => {
		if (!moved.current) return;
		moved.current = false;
		const node = tree.current?.querySelector(`[data-node="${current}"]`);
		const q = node?.querySelector('[data-q]');
		if (!node) return;
		q?.focus({ preventScroll: true });
		const y = node.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.18;
		const lenis = getLenis();
		if (lenis && !reducedMotion()) lenis.scrollTo(y, { duration: 0.9 });
		else window.scrollTo({ top: y, behavior: 'instant' });
	}, [current, result]);

	// ---- pager: one stop per node (and per result card), so Next / Back walk the tree
	useEffect(() => {
		const els = [...tree.current.querySelectorAll('[data-node]:not([data-node="done"]), [data-card]')];
		const triggers = els.map((el) => ScrollTrigger.create({ trigger: el, start: 'top 60%', end: 'bottom 60%' }));
		const off = triggers.map((t) => registerStep(t, 'block'));
		return () => {
			off.forEach((u) => u());
			triggers.forEach((t) => t.kill());
		};
	}, [layoutKey]);

	const picked = (key, id) => (MULTI.includes(key) ? draft[key].includes(id) || vals[key]?.includes(id) : vals[key] === id);

	const option = (key, o, extra) => (
		<button
			key={o.id}
			type="button"
			data-opt
			data-picked={!!picked(key, o.id)}
			className={`fc-opt${o.dotted ? ' is-dotted' : ''}${o.highlight ? ' is-gw' : ''}`}
			aria-pressed={!!picked(key, o.id)}
			onClick={() => (MULTI.includes(key) ? toggle(key, o.id) : answer(key, o.id))}
		>
			<span className="fc-opt-label">
				{o.label}
				{o.dotted && <span className="sr-only"> (not in {gw.name})</span>}
			</span>
			{extra}
		</button>
	);

	return (
		<div className="fc-tree" ref={tree}>
			<svg className="fc-lines" width={lines.w} height={lines.h} aria-hidden="true">
				{lines.paths.map((p, i) => (
					<path key={i} d={p.d} className={p.cls} />
				))}
			</svg>

			<div className="fc-node fc-start" data-node="start" data-start>
				<div className="fc-bubble" data-q style={{ background: bubble?.fill ?? 'var(--meeple-blue)' }}>
					{bubble?.src && (
						<span className="fc-bubble-sticker">
							<img src={bubble.src} alt="" width={bubble.w} height={bubble.h} />
						</span>
					)}
				</div>
				<p className="fc-start-name" translate="no">
					{gw.name}
				</p>
				{given && <p className="fc-small">Starting from: {catLabel(given).toLowerCase()}</p>}
			</div>

			{shown.map((key) => {
				const isOpen = key === current;
				return (
					<section key={key} className={`fc-node fc-step${isOpen ? ' is-open' : ''}`} data-node={key}>
						{key === 'first' && (
							<>
								<h3 className="fc-q" data-q tabIndex={-1}>
									What do you want to start from?
								</h3>
								<div className="fc-opts">
									{CATEGORIES.map((id) => (
										<button
											key={id}
											type="button"
											data-opt
											data-picked={firstCat === id}
											className="fc-opt"
											aria-pressed={firstCat === id}
											onClick={() => answer('first', id)}
										>
											<span className="fc-opt-label">{catLabel(id)}</span>
										</button>
									))}
								</div>
							</>
						)}
						{MULTI.includes(key) && (
							<>
								<h3 className="fc-q" data-q tabIndex={-1}>
									Pick one or two {plural(key)}
									{steps[key].some((o) => o.dotted) && (
										<span className="fc-q-note">
											Solid: {steps.owner} {plural(key)}. Dotted: not in {gw.name}.
										</span>
									)}
								</h3>
								<div className="fc-opts">{steps[key].map((o) => option(key, o))}</div>
								{vals[key] == null && (
									<button
										type="button"
										className="fc-next"
										disabled={!draft[key].length}
										onClick={() => answer(key, [...draft[key]])}
									>
										Continue{draft[key].length ? ` with ${draft[key].length}` : ''}
									</button>
								)}
							</>
						)}
						{key === 'players' && (
							<>
								<h3 className="fc-q" data-q tabIndex={-1}>
									How many players?
								</h3>
								<div className="fc-opts">
									{steps.players.map((o) => option('players', o, o.note && <span className="fc-tag">{o.note}</span>))}
								</div>
							</>
						)}
						{key === 'complexity' && (
							<>
								<h3 className="fc-q" data-q tabIndex={-1}>
									How complex?
								</h3>
								<div className="fc-opts">
									{steps.complexity.map((o) =>
										option('complexity', o, <span className="fc-range">weight {o.lo.toFixed(1)}–{o.hi.toFixed(1)}</span>)
									)}
								</div>
							</>
						)}
						{key === 'time' && (
							<>
								<h3 className="fc-q" data-q tabIndex={-1}>
									How long?
								</h3>
								<div className="fc-opts">
									{steps.time.map((o) => option('time', o, o.note && <span className="fc-tag">{o.note}</span>))}
								</div>
							</>
						)}
						{key !== 'first' && vals[key] != null && <Count n={countUpTo(key)} of={pool.length} />}
						{isOpen && key !== 'first' && (
							<p className="fc-live" aria-hidden="true">
								{nf.format(liveCount)} of {nf.format(pool.length)} top-500 games match every choice
							</p>
						)}
					</section>
				);
			})}

			{result && (
				<section className="fc-node fc-results" data-node="done">
					<h3 className="fc-q" data-q tabIndex={-1}>
						Your games
					</h3>
					<ol className="fc-finals">
						{result.finals.map((best, rank) => (
							<li key={best.game.bgg_id} className="fc-card" data-opt data-card data-picked="false">
								<p className="fc-small">
									{rank + 1} of {result.finals.length}
								</p>
								<GameHead g={best.game} />
								<h5 className="fc-why-h">Why it matched</h5>
								<ul className="fc-why">
									<li>
										Themes:{' '}
										{best.matched.theme.length
											? best.matched.theme.join(', ')
											: best.matched.near.length
												? best.matched.near.map((t) => `not tagged ${t}, but close: ${nearVia(best.game, t, gw)}`).join('; ')
												: 'none of yours'}
									</li>
									<li>Mechanics: {best.matched.mechanic.length ? best.matched.mechanic.join(', ') : 'none of yours'}</li>
									<li>
										Players:{' '}
										{best.parts.players >= 7 ? 'fits' : best.parts.players > 0 ? 'fits, not a favourite count' : 'does not fit'}
									</li>
									<li>
										Weight:{' '}
										{best.parts.complexity >= POINTS.complexity + (firstCat === 'complexity' ? POINTS.first : 0)
											? 'in your range'
											: best.parts.complexity > 0
												? 'close to your range'
												: 'outside your range'}
									</li>
									<li>
										Time:{' '}
										{best.parts.time >= POINTS.time + (firstCat === 'time' ? POINTS.first : 0)
											? 'in your range'
											: best.parts.time > 0
												? 'close to your range'
												: 'outside your range'}
									</li>
								</ul>
								<RadarChart game={best.game} reference={gwGame} />
							</li>
						))}
						{result.opp && (
							<li className="fc-card is-opposite" data-opt data-card data-picked="false">
								<p className="fc-small">Something different</p>
								<GameHead g={result.opp.game} />
								<p className="fc-small fc-aimed">
									Aimed at: weight {result.opp.target.complexity.lo.toFixed(1)}–{result.opp.target.complexity.hi.toFixed(1)},{' '}
									{result.opp.target.time.label.toLowerCase()}; a different theme ({result.opp.game.story_themes.join(', ')})
									{result.opp.matched.mechanic.length ? `; shares ${result.opp.matched.mechanic.join(', ')}` : ''}.
								</p>
								<RadarChart game={result.opp.game} reference={gwGame} />
							</li>
						)}
					</ol>
					<button type="button" className="fc-next" onClick={restart}>
						Start over
					</button>
				</section>
			)}
		</div>
	);
}

function Count({ n, of }) {
	return (
		<p className={`fc-count${n === 0 ? ' is-zero' : ''}`}>
			{nf.format(n)} of {nf.format(of)} still match every choice so far
		</p>
	);
}

/** Box image (links to BGG), name, a facts line and the BGG link. */
function GameHead({ g }) {
	const [broken, setBroken] = useState(false);
	return (
		<div className="fc-game">
			<a className="fc-box" href={bgg(g)} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true">
				{g.box && !broken ? (
					<img src={asset(g.box)} width={g.box_w} height={g.box_h} alt="" loading="lazy" onError={() => setBroken(true)} />
				) : (
					<span className="fc-ph" style={{ background: themeVar(g.story_themes?.[0]) }}>
						<span>{g.name}</span>
					</span>
				)}
			</a>
			<div className="fc-game-text">
				<h4 className="fc-game-name">{g.name}</h4>
				<p className="fc-facts">
					{fmtPlayers(g)} players · {fmtTime(g)} · weight {g.weight.toFixed(1)}
				</p>
				<a className="fc-bgg" href={bgg(g)} target="_blank" rel="noopener noreferrer">
					{g.name} on BoardGameGeek<span className="sr-only"> (opens in a new tab)</span>
				</a>
			</div>
		</div>
	);
}
