// The recommendation flowchart as a drawn tree (the user's sketch, chapter 5): the chosen gateway game's
// bubble at the top, then one node per question with its options as boxes (the gateway's own tags solid,
// tags NOT in the gateway dotted), the picked option highlighted and the path drawn down to the next
// question; at the end the tree branches into four games: the 3 best matches and something different.
// The reader can change any earlier answer; the path re-grows from there.
//
// React port of reuse/flowchart/FlowchartDraft.svelte. The logic (steps, order, matching, scoring, the
// opposite) is reuse/flowchart/*.js, used as is. All wording here is Claude's, from the draft (see README).
//
// No counts of remaining games are shown (the user, 2026-11-30).
// Lines: every connector is keyed by the node and option it joins, so a new one draws itself when it first
// appears (the trunk from the picked option down to the next question, then the branches out to its
// options); re-picking an earlier option gives the later nodes new keys, so the tree re-grows from there.
//
// <FlowTree gatewayKey="catan" first="mechanics" games={rows} bubble={{ fill, src, w, h }} />
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { start, CATEGORIES } from '../../reuse/flowchart/flow.js';
import { gameRange, stepOrder, normaliseCategory, singleTheme } from '../../reuse/flowchart/options.js';
import { recommend, opposite, eligible, nearVia, POINTS, FINAL_OPTIONS } from '../../reuse/flowchart/score.js';
import { ScrollTrigger, getLenis, reducedMotion } from '../../lib/smooth.js';
import { registerStep } from '../../lib/pager.js';
import RadarChart from './RadarChart.jsx';
import { asset } from './data.js';

const CAT_LABEL = { theme: 'Theme', mechanic: 'Mechanics', complexity: 'Complexity', time: 'Length' };
const MULTI = ['theme', 'mechanic'];
const plural = (cat) => (cat === 'theme' ? 'themes' : 'mechanics');
const bgg = (g) => `https://boardgamegeek.com/boardgame/${g.bgg_id}`;
const themeVar = (s) => (s === 'party' ? 'var(--theme-party-solid)' : s ? `var(--theme-${s})` : 'var(--ink-muted)');
const fmtTime = (g) => {
	const [a, b] = gameRange(g);
	return a === b ? `${a} min` : `${a}–${b} min`;
};
const fmtPlayers = (g) => (g.min_players === g.max_players ? `${g.min_players}` : `${g.min_players}–${g.max_players}`);

// where to settle a question when scrolling to it: a little above the middle, so its options show below
const Q_AT = 0.42;
function scrollToY(y) {
	const lenis = getLenis();
	if (lenis && !reducedMotion()) lenis.scrollTo(y, { duration: 0.9 });
	else window.scrollTo({ top: y, behavior: 'instant' });
}

export default function FlowTree({ gatewayKey, first, games, bubble }) {
	const flow = useMemo(() => start(gatewayKey, first), [gatewayKey, first]);
	const gw = flow.gateway;
	const steps = flow.steps;
	const pool = useMemo(() => eligible(games, gw), [games, gw]);
	const gwGame = useMemo(() => games.find((g) => g.bgg_id === gw.id) ?? null, [games, gw]);
	const given = flow.first;

	const [vals, setVals] = useState({});
	const [draft, setDraft] = useState({ theme: [], mechanic: [] });
	const [openCard, setOpenCard] = useState(null); // the suggestion whose full card is open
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

	// a node's identity: its step plus every answer above it (a changed earlier answer = a new node)
	const nodeId = (key) => {
		const i = ORDER.indexOf(key);
		const before = (i < 0 ? ORDER : ORDER.slice(0, i)).map((k) => (k === 'first' ? firstCat : JSON.stringify(vals[k])));
		return `${key}|${before.join('/')}`;
	};

	const result = useMemo(() => {
		if (current !== 'done' || !pool.length) return null;
		const c = choicesFrom(vals);
		const top = recommend(games, c, steps, gw, FINAL_OPTIONS + 2);
		const finals = top.slice(0, FINAL_OPTIONS);
		return { finals, opp: opposite(games, c, steps, gw, top[0], finals) };
	}, [current, pool, choicesFrom, vals, games, steps, gw]);
	// the results as small tiles (image, name, radar); a tile opens the full card
	const tiles = result
		? [
				...result.finals.map((best, i) => ({ id: String(best.game.bgg_id), best, label: `${i + 1} of ${result.finals.length}` })),
				...(result.opp ? [{ id: `opp-${result.opp.game.bgg_id}`, best: result.opp, label: 'Something different', opp: true }] : [])
			]
		: [];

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
	// the end: go again with the same game (back to the tree's start), or leave
	function restart() {
		setVals({});
		setDraft({ theme: [], mechanic: [] });
		const top = tree.current?.querySelector('[data-node="start"]');
		if (top) scrollToY(top.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.15);
	}
	function chooseAnother() {
		// the gateway chapter's "Do you have a favorite?" box, settled where its step is live
		const ask = document.querySelector('#gateway .gw-question')?.closest('.step-box');
		if (!ask) return;
		const phone = window.matchMedia('(max-width: 859px)').matches;
		const r = ask.getBoundingClientRect();
		scrollToY(r.top + window.scrollY + r.height / 2 - window.innerHeight * (phone ? 0.66 : 0.5));
		ask.querySelector('button')?.focus({ preventScroll: true });
	}
	function backToTop() {
		scrollToY(0);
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
				return { cx: Math.round(r.left - o.left + r.width / 2), top: r.top - o.top, bottom: r.bottom - o.top };
			};
			const paths = [];
			const nodes = [...root.querySelectorAll('[data-node]')];
			// the trunk: from each picked option (or the start bubble) down to the next question
			for (let i = 1; i < nodes.length; i++) {
				const prev = nodes[i - 1];
				const q = box(nodes[i].querySelector('[data-q]'));
				const id = nodes[i].dataset.nodeId;
				const floor = box(prev).bottom;
				const mid = floor + (q.top - floor) / 2;
				const from = prev.matches('[data-start]')
					? [{ el: prev, key: 'start' }]
					: [...prev.querySelectorAll('[data-opt][data-picked="true"]')].map((el) => ({ el, key: el.dataset.optId }));
				for (const f of from) {
					const a = box(f.el);
					paths.push({
						key: `t|${id}|${f.key}`,
						d: Math.abs(a.cx - q.cx) < 1 ? `M${q.cx} ${a.bottom} V${q.top}` : `M${a.cx} ${a.bottom} V${mid} H${q.cx} V${q.top}`,
						cls: 'is-path is-trunk'
					});
				}
			}
			// the branches: from each question out to its options
			for (const n of nodes) {
				const qEl = n.querySelector('[data-q]');
				if (!qEl || n.matches('[data-start]')) continue;
				const a = box(qEl);
				let row = null; // the result tiles wrap on narrow screens: branch only to the first row
				for (const opt of n.querySelectorAll('[data-opt]')) {
					const b = box(opt);
					row ??= b.top;
					if (b.top - row > 4) continue;
					const mid = a.bottom + (b.top - a.bottom) / 2;
					paths.push({
						key: `b|${n.dataset.nodeId}|${opt.dataset.optId}`,
						d: `M${a.cx} ${a.bottom} V${mid} H${b.cx} V${b.top}`,
						cls: `is-out ${opt.dataset.picked === 'true' ? 'is-path' : 'is-branch'}`
					});
				}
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
		const r = (q ?? node).getBoundingClientRect();
		scrollToY(r.top + window.scrollY + r.height / 2 - window.innerHeight * Q_AT);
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
			data-opt-id={o.id}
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
				{lines.paths.map((p) => (
					<path key={p.key} d={p.d} className={p.cls} pathLength="1" />
				))}
			</svg>

			<div className="fc-node fc-start" data-node="start" data-node-id="start" data-start>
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
				const id = nodeId(key);
				return (
					<section
						key={id}
						className={`fc-node fc-step${isOpen ? ' is-open' : ' is-answered'}`}
						data-node={key}
						data-node-id={id}
					>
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
											data-opt-id={id}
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
					</section>
				);
			})}

			{result && (
				<section className="fc-node fc-results" data-node="done" data-node-id={nodeId('done')}>
					<h3 className="fc-q" data-q tabIndex={-1}>
						Your games
						<span className="fc-q-note">Click a game to see more about it</span>
					</h3>
					<ol className="fc-finals">
						{tiles.map((t) => (
							<li key={t.id} className={`fc-tile${t.opp ? ' is-opposite' : ''}`} data-opt data-opt-id={t.id} data-card data-picked="false">
								<button type="button" className="fc-tile-btn" onClick={(e) => setOpenCard({ ...t, from: e.currentTarget.getBoundingClientRect() })} aria-haspopup="dialog">
									<span className="fc-small">{t.label}</span>
									<BoxImg g={t.best.game} />
									<span className="fc-tile-name">{t.best.game.name}</span>
									<RadarChart game={t.best.game} reference={gwGame} size={150} legend={false} />
									<span className="fc-tile-more">
										More details
										<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
											<path d="M8 3v10M3 8h10" />
										</svg>
									</span>
								</button>
							</li>
						))}
					</ol>
					{gwGame && (
						<p className="fc-legend fc-finals-key">
							<span>
								<i className="fc-key" aria-hidden="true" />
								Suggested game
							</span>
							<span>
								<i className="fc-key is-ref" aria-hidden="true" />
								{gwGame.name}
							</span>
						</p>
					)}
					<GameCard tile={openCard} gw={gw} gwGame={gwGame} firstCat={firstCat} onClose={() => setOpenCard(null)} />
					<div className="fc-end">
						<button type="button" className="fc-next" onClick={restart}>
							Go again?
						</button>
						<button type="button" className="fc-next is-quiet" onClick={chooseAnother}>
							Choose another starting game?
						</button>
						<button type="button" className="fc-next is-quiet" onClick={backToTop}>
							Back to the top
						</button>
					</div>
				</section>
			)}
		</div>
	);
}

/** The box image, or a coloured placeholder with the name when there is none. */
function BoxImg({ g }) {
	const [broken, setBroken] = useState(false);
	return (
		<span className="fc-box" aria-hidden="true">
			{g.box && !broken ? (
				<img src={asset(g.box)} width={g.box_w} height={g.box_h} alt="" loading="lazy" onError={() => setBroken(true)} />
			) : (
				<span className="fc-ph" style={{ background: themeVar(g.story_themes?.[0]) }}>
					<span>{g.name}</span>
				</span>
			)}
		</span>
	);
}

const fmtN = (n) => (n == null ? '–' : Number(n).toLocaleString('en-GB'));

/** The full card for one suggestion, opened from its tile: BGG facts, why it matched, the radar. */
// It grows out of the tile that opened it and shrinks back into it (CSS transitions on [open], with
// @starting-style; the tile's offset from the screen centre is passed as --dx / --dy).
function GameCard({ tile: open, gw, gwGame, firstCat, onClose }) {
	const dlg = useRef(null);
	const last = useRef(null);
	if (open) last.current = open; // keep the content while it animates closed
	const tile = open ?? last.current;
	useEffect(() => {
		const d = dlg.current;
		if (!d) return;
		if (open && !d.open) {
			const r = open.from;
			if (r) {
				d.style.setProperty('--dx', `${Math.round(r.left + r.width / 2 - window.innerWidth / 2)}px`);
				d.style.setProperty('--dy', `${Math.round(r.top + r.height / 2 - window.innerHeight / 2)}px`);
			}
			d.showModal();
		}
		if (!open && d.open) d.close();
	}, [open]);
	const g = tile?.best.game;
	const best = tile?.best;
	return (
		<dialog
			ref={dlg}
			className="fc-dialog"
			data-native-scroll
			aria-labelledby="fc-dialog-name"
			onClose={onClose}
			onClick={(e) => e.target === e.currentTarget && onClose()}
		>
			{g && (
				<div className={`fc-card${tile.opp ? ' is-opposite' : ''}`}>
					<button type="button" className="fc-close" onClick={onClose} aria-label="Close">
						×
					</button>
					<p className="fc-small">{tile.label}</p>
					<div className="fc-game">
						<BoxImg g={g} />
						<div>
							<h4 className="fc-game-name" id="fc-dialog-name" translate="no">
								{g.name}
							</h4>
							<p className="fc-facts">
								{g.year ? `${g.year} · ` : ''}
								{fmtPlayers(g)} players{g.best_players ? ` (best ${g.best_players})` : ''} · {fmtTime(g)} · weight {g.weight.toFixed(2)} / 5
							</p>
						</div>
					</div>
					<dl className="fc-bggdata">
						<div>
							<dt>BGG rank</dt>
							<dd>#{fmtN(g.bgg_rank)}</dd>
						</div>
						<div>
							<dt>Average rating</dt>
							<dd>{g.bayes ? g.bayes.toFixed(2) : '–'}</dd>
						</div>
						<div>
							<dt>Ratings</dt>
							<dd>{fmtN(g.num_user_ratings)}</dd>
						</div>
					</dl>
					{g.mechanics?.length > 0 && (
						<p className="fc-small fc-taglist">
							<strong>Mechanics:</strong> {g.mechanics.join(', ')}
						</p>
					)}
					{g.themes?.length > 0 && (
						<p className="fc-small fc-taglist">
							<strong>Themes:</strong> {g.themes.join(', ')}
						</p>
					)}
					{tile.opp ? (
						<p className="fc-small fc-aimed">
							Aimed at: weight {best.target.complexity.lo.toFixed(1)}–{best.target.complexity.hi.toFixed(1)},{' '}
							{best.target.time.label.toLowerCase()}; a different theme ({g.story_themes.join(', ')})
							{best.matched.mechanic.length ? `; shares ${best.matched.mechanic.join(', ')}` : ''}.
						</p>
					) : (
						<>
							<h5 className="fc-why-h">Why it matched</h5>
							<ul className="fc-why">
								<li>
									Themes:{' '}
									{best.matched.theme.length
										? best.matched.theme.join(', ')
										: best.matched.near.length
											? best.matched.near.map((t) => `not tagged ${t}, but close: ${nearVia(g, t, gw)}`).join('; ')
											: 'none of yours'}
								</li>
								<li>Mechanics: {best.matched.mechanic.length ? best.matched.mechanic.join(', ') : 'none of yours'}</li>
								<li>
									Players: {best.parts.players >= 7 ? 'fits' : best.parts.players > 0 ? 'fits, not a favourite count' : 'does not fit'}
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
						</>
					)}
					<RadarChart game={g} reference={gwGame} />
					<a className="fc-bgg" href={bgg(g)} target="_blank" rel="noopener noreferrer">
						{g.name} on BoardGameGeek<span className="sr-only"> (opens in a new tab)</span>
					</a>
				</div>
			)}
		</dialog>
	);
}
