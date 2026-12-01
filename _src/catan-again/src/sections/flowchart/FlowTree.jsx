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
import { recommend, eligible, shelfPick, differentPick } from '../../reuse/flowchart/score.js';
import { gsap, ScrollTrigger, getLenis, reducedMotion } from '../../lib/smooth.js';
import { goTo, goY, registerStep, setNextGate } from '../../lib/pager.js';
import RadarChart from './RadarChart.jsx';
import { asset } from './data.js';
import { FLOWCHART } from '../../copy.js';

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

/** A smooth vertical S-curve from (x0, y0) down to (x1, y1). */
function sCurve(x0, y0, x1, y1) {
	const m = (y1 - y0) / 2;
	const f = (v) => Math.round(v * 10) / 10;
	return `M${f(x0)} ${f(y0)} C${f(x0)} ${f(y0 + m)}, ${f(x1)} ${f(y1 - m)}, ${f(x1)} ${f(y1)}`;
}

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

	// The three end cards (user, 2026-12-01): the best match, the closest game on Akash's shelf and something
	// totally different (rules in score.js shelfPick / differentPick). Never the same game twice.
	const result = useMemo(() => {
		if (current !== 'done' || !pool.length) return null;
		const c = choicesFrom(vals);
		const best = recommend(games, c, steps, gw, 1)[0] ?? null;
		const used = new Set(best ? [best.game.bgg_id] : []);
		const shelf = shelfPick(games, c, steps, gw, used);
		if (shelf) used.add(shelf.game.bgg_id);
		const different = differentPick(games, c, steps, gw, used);
		return { best, shelf, different };
	}, [current, pool, choicesFrom, vals, games, steps, gw]);
	const R = FLOWCHART.results;
	// the results as small tiles (image, name, radar); a tile opens the full card
	const tiles = result
		? [
				result.best && { id: String(result.best.game.bgg_id), best: result.best, label: R.best },
				result.shelf && {
					id: `shelf-${result.shelf.game.bgg_id}`,
					best: result.shelf,
					label: R.shelf,
					note: result.shelf.misses.length ? R.shelfMiss + result.shelf.misses.join(', ') : R.shelfAll
				},
				result.different && { id: `diff-${result.different.game.bgg_id}`, best: result.different, label: R.different, note: R.differentNote, opp: true }
			].filter(Boolean)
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
	// the end: go again from the top of the flowchart (the tree's start). A quick eased scroll up (instant
	// under reduced motion); the answers clear only once it is there, so the page does not shrink under the scroll.
	function restart() {
		const top = tree.current?.querySelector('[data-node="start"]');
		const y = top ? top.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.15 : window.scrollY;
		goY(y, () => {
			setVals({});
			setDraft({ theme: [], mechanic: [] });
			requestAnimationFrame(() => ScrollTrigger.refresh());
		});
	}
	function chooseAnother() {
		// the gateway chapter's "Do you have a favorite?" box, settled where its step is live
		const ask = document.querySelector('#gateway .gw-question')?.closest('.step-box');
		if (!ask) return;
		// land on that box's own pager stop (where Next would settle it), not an estimate of it
		if (!goTo(ask)) {
			const phone = window.matchMedia('(max-width: 859px)').matches;
			const r = ask.getBoundingClientRect();
			scrollToY(r.top + window.scrollY + r.height / 2 - window.innerHeight * (phone ? 0.66 : 0.5));
		}
		ask.querySelector('button')?.focus({ preventScroll: true });
	}
	function backToTop() {
		scrollToY(0);
	}

	// ---- the tree's lines, measured from the laid-out nodes
	const tree = useRef(null);
	const [lines, setLines] = useState({ w: 0, h: 0, paths: [] });
	const layoutKey = `${shown.join(',')}|${JSON.stringify(vals)}|${JSON.stringify(draft)}|${tiles.length}`;
	useLayoutEffect(() => {
		const root = tree.current;
		if (!root) return undefined;
		const measure = () => {
			const o = root.getBoundingClientRect();
			const box = (el) => {
				const r = el.getBoundingClientRect();
				return {
					cx: Math.round(r.left - o.left + r.width / 2),
					left: r.left - o.left,
					right: r.right - o.left,
					top: r.top - o.top,
					bottom: r.bottom - o.top
				};
			};
			const paths = [];
			const nodes = [...root.querySelectorAll('[data-node]')];
			// a node's options grouped into rows (top to bottom, each left to right)
			const rowsOf = (n) => {
				const rows = [];
				for (const el of n.querySelectorAll('[data-opt]')) {
					const b = box(el);
					const row = rows.find((r) => Math.abs(r.top - b.top) < 6);
					if (row) row.items.push({ el, b });
					else rows.push({ top: b.top, items: [{ el, b }] });
				}
				rows.sort((r1, r2) => r1.top - r2.top);
				rows.forEach((r) => {
					r.items.sort((p1, p2) => p1.b.left - p2.b.left);
					r.bottom = Math.max(...r.items.map((it) => it.b.bottom));
				});
				return rows;
			};
			// the gap between two options of a row nearest x (or just past its one option)
			const gapIn = (row, x) => {
				const gaps = row.items.slice(1).map((it, k) => (row.items[k].b.right + it.b.left) / 2);
				if (!gaps.length) gaps.push(row.items[0].b.right + 8);
				return gaps.reduce((best, g) => (Math.abs(g - x) < Math.abs(best - x) ? g : best), gaps[0]);
			};
			// the trunk: from each picked option (or the start bubble) down to the next question
			for (let i = 1; i < nodes.length; i++) {
				const prev = nodes[i - 1];
				const q = box(nodes[i].querySelector('[data-q]'));
				const id = nodes[i].dataset.nodeId;
				const prevRows = prev.matches('[data-start]') ? [] : rowsOf(prev);
				const from = prev.matches('[data-start]')
					? [{ el: prev, key: 'start' }]
					: [...prev.querySelectorAll('[data-opt][data-picked="true"]')].map((el) => ({ el, key: el.dataset.optId }));
				for (const f of from) {
					const a = box(f.el);
					// a picked option with rows below it: down through the gap in the last row, then on to the question
					// a picked option with rows below it: down through a gap in each lower row, then to the question
					const lower = prevRows.filter((r) => r.top > a.bottom);
					let d;
					if (lower.length) {
						let x = a.cx;
						let y = a.bottom;
						d = `M${a.cx} ${a.bottom}`;
						for (const r of lower) {
							const gx = gapIn(r, x);
							d += ` ${sCurve(x, y, gx, r.top).replace(/^M[^C]*/, '')} V${r.bottom.toFixed(1)}`;
							x = gx;
							y = r.bottom;
						}
						d += ` ${sCurve(x, y, q.cx, q.top).replace(/^M[^C]*/, '')}`;
					} else d = Math.abs(a.cx - q.cx) < 1 ? `M${q.cx} ${a.bottom} V${q.top}` : sCurve(a.cx, a.bottom, q.cx, q.top);
					paths.push({
						key: `t|${id}|${f.key}`,
						d,
						cls: 'is-path is-trunk'
					});
				}
			}
			// the branches: from each question out to its options, as smooth curves. When the options wrap onto
			// more rows, a line to a lower row runs down through the gap between two options of the row above
			// (nearest the question), so no line crosses an option.
			for (const n of nodes) {
				const qEl = n.querySelector('[data-q]');
				if (!qEl || n.matches('[data-start]')) continue;
				const a = box(qEl);
				const rows = rowsOf(n);
				// lines to lower rows: through a gap in each row above (each gap nearest the one before)
				const gaps = [];
				for (let k = 0; k < rows.length - 1; k++) gaps.push(gapIn(rows[k], k ? gaps[k - 1] : a.cx));
				const tail = (d) => d.replace(/^M[^C]*/, '');
				const via = (ri) => {
					let d = `${sCurve(a.cx, a.bottom, gaps[0], rows[0].top)} V${rows[0].bottom.toFixed(1)}`;
					for (let k = 1; k < ri; k++)
						d += ` ${tail(sCurve(gaps[k - 1], rows[k - 1].bottom, gaps[k], rows[k].top))} V${rows[k].bottom.toFixed(1)}`;
					return d;
				};
				rows.forEach((row, ri) => {
					for (const { el, b } of row.items) {
						const d =
							ri === 0
								? sCurve(a.cx, a.bottom, b.cx, b.top)
								: `${via(ri)} ${tail(sCurve(gaps[ri - 1], rows[ri - 1].bottom, b.cx, b.top))}`;
						paths.push({
							key: `b|${n.dataset.nodeId}|${el.dataset.optId}`,
							d,
							cls: `is-out ${el.dataset.picked === 'true' ? 'is-path' : 'is-branch'}`
						});
					}
				});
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

	// ---- the results arrive: the tiles are dealt in one after another, after the connector has drawn to them.
	// Each rises and settles from a slight tilt; the delays tighten as they go (a deal, not a metronome).
	// Reduced motion: a short fade, together. Cleanup reverts every inline style (gsap.context).
	const dealKey = tiles.map((t) => t.id).join(',');
	useLayoutEffect(() => {
		if (!dealKey) return undefined;
		const ctx = gsap.context(() => {
			const items = gsap.utils.toArray('.fc-finals .fc-tile');
			if (reducedMotion()) {
				gsap.from(items, { autoAlpha: 0, duration: 0.25, ease: 'none', clearProps: 'all' });
				return;
			}
			const at = [0, 0.09, 0.16, 0.22, 0.27];
			gsap.from(items, {
				autoAlpha: 0,
				y: 36,
				rotation: (i) => (i % 2 ? 2.5 : -2.5),
				transformOrigin: '50% 100%',
				duration: 0.8,
				ease: 'expo.out',
				delay: 0.25,
				stagger: (i) => at[i] ?? 0.27 + i * 0.04,
				clearProps: 'all'
			});
		}, tree);
		return () => ctx.revert();
	}, [dealKey]);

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

	// ---- Next pressed on an unanswered question (user, 2026-12-01): don't advance; a short hint by the Next
	// button that fades out in ~1.5 s (aria-live polite). Only while that question is on screen, so Next
	// still works from higher up the page.
	const [hint, setHint] = useState(null);
	useEffect(
		() =>
			setNextGate(() => {
				if (current === 'done') return false;
				const node = tree.current?.querySelector(`[data-node="${current}"]`);
				const r = node?.getBoundingClientRect();
				if (!r || r.top > window.innerHeight * 0.75 || r.bottom < 0) return false;
				setHint({ text: FLOWCHART.nudge[current] ?? FLOWCHART.nudge.first, n: Date.now() });
				return true;
			}),
		[current]
	);
	useEffect(() => {
		if (!hint) return undefined;
		const t = setTimeout(() => setHint(null), 1600);
		return () => clearTimeout(t);
	}, [hint]);

	return (
		<div className="fc-tree" ref={tree}>
			<p className="fc-nudge" aria-live="polite">
				{hint && (
					<span key={hint.n} className="fc-nudge-pop">
						{hint.text}
					</span>
				)}
			</p>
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
								{t.best.game.owned && <Rosette />}
								<button type="button" className="fc-tile-btn" onClick={(e) => setOpenCard({ ...t, from: e.currentTarget.getBoundingClientRect() })} aria-haspopup="dialog">
									<span className="fc-small">{t.label}</span>
									<span className="fc-tile-art">
										<BoxImg g={t.best.game} />
									</span>
									<span className="fc-tile-name">{t.best.game.name}</span>
									{t.best.game.year && <span className="fc-tile-year">{t.best.game.year}</span>}
									<span className="fc-tile-blurb">
										{t.best.game.blurb ?? [t.best.game.themes?.[0], ...(t.best.game.mechanics ?? []).slice(0, 2)].filter(Boolean).join(' · ')}
									</span>
									{t.note && <span className="fc-tile-note">{t.note}</span>}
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
					<GameCard tile={openCard} gwGame={gwGame} onClose={() => setOpenCard(null)} />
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

/** "On Akash's shelf": an award rosette (scalloped yellow badge, red ribbons) with a thumbs up, pinned to
 *  the corner of any card whose game is in collection.json (user, 2026-12-01). Replaces the old sticker. */
function Rosette({ inline = false }) {
	return (
		<span className={`fc-rosette${inline ? ' is-inline' : ''}`} role="img" aria-label={FLOWCHART.shelfBadge} title={FLOWCHART.shelfBadge}>
			<svg viewBox="0 0 40 48" width="46" height="55" aria-hidden="true">
				<path className="fc-rosette-ribbon" d="M11 24 5 46l8-4 4 6 5-20Z M29 24l6 22-8-4-4 6-5-20Z" />
				<polygon className="fc-rosette-badge" points="20.0,2.0 22.5,4.6 25.7,3.1 27.0,6.5 30.6,6.4 30.5,10.0 33.9,11.3 32.4,14.5 35.0,17.0 32.4,19.5 33.9,22.7 30.5,24.0 30.6,27.6 27.0,27.5 25.7,30.9 22.5,29.4 20.0,32.0 17.5,29.4 14.3,30.9 13.0,27.5 9.4,27.6 9.5,24.0 6.1,22.7 7.6,19.5 5.0,17.0 7.6,14.5 6.1,11.3 9.5,10.0 9.4,6.4 13.0,6.5 14.3,3.1 17.5,4.6" />
				<circle className="fc-rosette-ring" cx="20" cy="17" r="10" />
				<path className="fc-rosette-thumb" transform="translate(13.4 10.6) scale(0.55)" d="M7 10v10H4V10h3Zm2 10V10l4.2-6.3c.3-.4.8-.7 1.3-.7 1 0 1.7.9 1.5 1.9L15.3 9H20c1.1 0 2 .9 2 2 0 .2 0 .4-.1.6l-2.4 7.6c-.3.9-1.1 1.4-2 1.4H9Z" />
			</svg>
		</span>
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

/** The full card for one suggestion, opened from its tile: BGG facts and the radar. */
// It grows out of the tile that opened it and shrinks back into it (CSS transitions on [open], with
// @starting-style; the tile's offset from the screen centre is passed as --dx / --dy).
function GameCard({ tile: open, gwGame, onClose }) {
	const dlg = useRef(null);
	const [kept, setKept] = useState(open); // keep the content while it animates closed
	if (open && open !== kept) setKept(open);
	const tile = open ?? kept;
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
					{g.blurb && <p className="fc-card-blurb">{g.blurb}</p>}
					{g.owned && (
						<p className="fc-approved-note is-card">
							<Rosette inline /> {FLOWCHART.approved}
						</p>
					)}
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
					) : null}
					<RadarChart game={g} reference={gwGame} />
					<a className="fc-bgg" href={bgg(g)} target="_blank" rel="noopener noreferrer">
						{g.name} on BoardGameGeek<span className="sr-only"> (opens in a new tab)</span>
					</a>
				</div>
			)}
		</dialog>
	);
}
