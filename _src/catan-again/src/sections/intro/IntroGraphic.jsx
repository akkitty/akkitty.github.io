// The intro's graphic (full width, the text boxes float over it), driven by the active text step:
// 0 "thousands of board games": the title centred at the top, the popular-games bubble map (222 games) large below it.
// 1 "My shelf holds 39 games...": the user's games grow and the rest fade for a moment, then settle back (no rings, no caption).
// 2, 3 "shift side" + "visual for reddit scraping": the map slides aside for a feed of Reddit
//   comments being scraped; on 3 the real counts come in. (The two gems sit with the last text box.)
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Title from './Title.jsx';
import { BYLINE } from '../../copy.js';
import Bubbles, { RING_COLOR, RING_LEGEND } from './Bubbles.jsx';
import RedditFeed from './RedditFeed.jsx';
import IntroCountUp from '../../bits/IntroCountUp.jsx';
import { gsap, reducedMotion, ScrollTrigger } from '../../lib/smooth.js';

// The caption's game count, counted up in ONE text node. IntroCountUp keeps an aria-hidden animated copy
// and an sr-only final copy; wherever the sr-only rule doesn't apply (copied text, reader view, previews,
// no CSS) the caption read "32,43732,437". Screen readers get the live number (final by then).
const fmtN = (v) => Math.round(v).toLocaleString('en-US');
function GameCount({ to, start }) {
	const el = useRef(null);
	useEffect(() => {
		const node = el.current;
		if (!node || !start) return;
		if (reducedMotion()) {
			node.textContent = fmtN(to);
			return;
		}
		const v = { v: 0 };
		const tween = gsap.to(v, {
			v: to,
			duration: 1.8,
			delay: 0.6,
			ease: 'expo.out',
			onUpdate: () => (node.textContent = fmtN(v.v))
		});
		return () => tween.kill();
	}, [to, start]);
	return (
		// .cu: the final value (CSS generated, not copied or read) holds the width, so the caption doesn't reflow
		<span className="cu" data-final={fmtN(to)}>
			<span ref={el} className="cu-live">
				{start ? '0' : fmtN(to)}
			</span>
		</span>
	);
}

const norm = (s) => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]/g, '');
const LIT_MS = 3200; // how long the shelf highlight holds on step 1 before the map settles back

function useSize(ref) {
	const [size, setSize] = useState({ w: 0, h: 0 });
	useLayoutEffect(() => {
		const el = ref.current;
		if (!el) return;
		let last = { w: 0, h: 0 };
		const ro = new ResizeObserver(([e]) => {
			const w = Math.round(e.contentRect.width);
			const h = Math.round(e.contentRect.height);
			// ignore the small height changes of a phone's collapsing address bar
			if (Math.abs(w - last.w) < 2 && Math.abs(h - last.h) < 40) return;
			last = { w, h };
			setSize(last);
		});
		ro.observe(el);
		return () => ro.disconnect();
	}, [ref]);
	return size;
}

// a neighbouring-theme button (desktop, one theme filtered): "← History" / "War →"
function NbButton({ dir, t: [key, label], side, style, onPick }) {
	return (
		<button
			type="button"
			className={`ig-legend-btn ig-nb ig-nb-${dir}${side ? ' ig-nb-side' : ''}`}
			style={style}
			aria-label={`Show ${label} instead (${dir === 'prev' ? 'previous' : 'next'} theme)`}
			onClick={() => onPick(key)}
		>
			{dir === 'prev' && <span aria-hidden="true">←</span>}
			<span className="ig-legend-ring" style={{ borderColor: RING_COLOR[key] }} aria-hidden="true" />
			{label}
			{dir === 'next' && <span aria-hidden="true">→</span>}
		</button>
	);
}

function IntroGraphic({ step, data }) {
	const bodyRef = useRef(null);
	const headRef = useRef(null);
	const capRef = useRef(null);
	const feedRef = useRef(null);
	const body = useSize(bodyRef);
	const head = useSize(headRef);
	const cap = useSize(capRef);
	const feed = useSize(feedRef);
	const [entered, setEntered] = useState(false);
	const onEntered = useMemo(() => () => setEntered(true), []);
	const reduced = useMemo(() => reducedMotion(), []);
	// legend filter: the chosen themes (empty = all); persists while scrolling through the steps.
	// Desktop only: on phones (the site's 859px breakpoint) the legend is a plain key, no filtering.
	const [themes, setThemes] = useState(() => new Set());
	const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 859px)').matches);
	useEffect(() => {
		const mq = window.matchMedia('(max-width: 859px)');
		const on = () => {
			setNarrow(mq.matches);
			if (mq.matches) setThemes((prev) => (prev.size ? new Set() : prev)); // a filter set on desktop resets to all
		};
		on();
		mq.addEventListener('change', on);
		return () => mq.removeEventListener('change', on);
	}, []);
	const counts = useMemo(() => {
		const c = {};
		for (const g of data.games ?? []) c[g.main_theme] = (c[g.main_theme] ?? 0) + 1;
		return c;
	}, [data.games]);
	const shown = useMemo(
		() => (data.games && themes.size ? data.games.filter((g) => themes.has(g.main_theme)) : data.games),
		[data.games, themes]
	);
	// one theme alone: buttons to step to its neighbours in legend order (wrapping around)
	const solo = !narrow && themes.size === 1 ? [...themes][0] : null;
	const soloI = solo ? RING_LEGEND.findIndex(([k]) => k === solo) : -1;
	const nb = solo
		? [RING_LEGEND[(soloI + RING_LEGEND.length - 1) % RING_LEGEND.length], RING_LEGEND[(soloI + 1) % RING_LEGEND.length]]
		: null;
	const toggleTheme = (key) =>
		setThemes((prev) => {
			const next = new Set(prev);
			if (next.has(key)) next.delete(key);
			else next.add(key);
			return next;
		});

	// the first screen is the title and the map only; once the reader scrolls on, the title shrinks to a
	// small, quieter header and the map grows into the room it leaves (reversible)
	const [compact, setCompact] = useState(false);
	useEffect(() => {
		const st = ScrollTrigger.create({
			trigger: '#intro',
			start: 'top -8%',
			onToggle: (self) => setCompact(self.isActive)
		});
		return () => st.kill();
	}, []);

	const phone = body.w > 0 && body.w < 620;
	const W = body.w;
	const Hb = body.h;
	const gap = phone ? 10 : 22;
	const k = phone ? 0.6 : 0.42; // the title's size once compact
	const lift = Math.round(head.h * (1 - k)); // the room the compact title gives back
	const capTop = Math.round(head.h * k + gap); // caption under the compact title
	const bubblesTop = capTop + cap.h + gap;
	const bubblesH = Math.max(0, Hb - bubblesTop); // the map is laid out for the compact state...
	const s0 = phone ? 1 : bubblesH ? Math.max(0.3, (bubblesH - lift) / bubblesH) : 1; // ...and drawn smaller under the big title (phones: full size, the map just runs on below the fold)
	const mapT = compact ? 'translate3d(0, 0, 0) scale(1)' : `translate3d(0, ${lift}px, 0) scale(${s0.toFixed(3)})`;
	const top1 = Math.round(head.h * k + gap * 2);
	const nbTop = Math.round(compact ? bubblesTop + bubblesH / 2 : bubblesTop + lift + (bubblesH * s0) / 2);

	const owned = useMemo(() => {
		if (!data.games || !data.collection) return { all: new Set(), played: new Set() };
		const byName = new Map(data.collection.map((g) => [norm(g.name), g]));
		const all = new Set();
		const played = new Set();
		for (const g of data.games) {
			const c = byName.get(norm(g.name)) ?? byName.get(norm(g.list_name ?? ''));
			if (!c) continue;
			all.add(g.name);
			if (c.played) played.add(g.name);
		}
		return { all, played };
	}, [data.games, data.collection]);

	// the Reddit scene (steps 2+) turns the whole chapter to the Reddit section's blue (intro.css .is-blue)
	useEffect(() => {
		const root = document.getElementById('intro');
		root?.classList.toggle('is-blue', step >= 2);
	}, [step]);
	useEffect(() => () => document.getElementById('intro')?.classList.remove('is-blue'), []);

	const map = step <= 1;
	// step 1: the user's games light up for a moment (LIT_MS), then the map settles back
	const [lit, setLit] = useState(false);
	useEffect(() => {
		if (step !== 1) return setLit(false);
		setLit(true);
		const t = setTimeout(() => setLit(false), LIT_MS);
		return () => clearTimeout(t);
	}, [step]);

	return (
		<div className={`ig ig-step-${step}${entered || reduced ? ' ig-entered' : ''}${phone ? ' ig-phone' : ''}${compact ? ' is-compact' : ''}`}>
			<div className="ig-body" ref={bodyRef}>
				<header className="ig-head" ref={headRef} data-k={k}>
					<Title onEntered={onEntered} />
					<p className="it-byline">
						{BYLINE.replace(/The Pudding Cup$/, '')}
						<a href="https://pudding.cool/pudding-cup/" target="_blank" rel="noreferrer">
							The Pudding Cup<span className="sr-only"> (opens in a new tab)</span>
						</a>
					</p>
				</header>

				<div className={`ig-scene ig-map${map ? ' is-on' : ''}`} aria-hidden={!map} inert={!map}>
					<div className="ig-caption" ref={capRef} style={{ top: capTop, transform: compact ? 'none' : `translate3d(0, ${lift}px, 0)` }}>
						<p className={`ig-cap${step === 0 ? ' is-on' : ''}`}>
							{data.games?.length ?? 222} popular games, out of{' '}
							<GameCount to={data.bggGames ?? 32437} start={!!data.bggGames} /> on BoardGameGeek (2026 data).
							Size: number of ratings.
						</p>
						{/* phones: no legend at all, the map gets the room (the user, 2026-12-01) */}
						{narrow ? null : (
							<div className="ig-legend" role="group" aria-label="Filter the map by main theme (the ring colour)">
								<span className="ig-legend-title">Ring = main theme:</span>
								<button
									type="button"
									className="ig-legend-btn ig-legend-all"
									aria-pressed={themes.size === 0}
									onClick={() => setThemes(new Set())}
								>
									All <span className="ig-legend-n">{data.games?.length ?? ''}</span>
								</button>
								{RING_LEGEND.map(([key, label]) => (
									<button
										key={key}
										type="button"
										className="ig-legend-btn"
										aria-pressed={themes.has(key)}
										onClick={() => toggleTheme(key)}
									>
										<span className="ig-legend-ring" style={{ borderColor: RING_COLOR[key] }} aria-hidden="true" />
										{label} <span className="ig-legend-n">{counts[key] ?? 0}</span>
									</button>
								))}
							</div>
						)}
					</div>
					{nb && (
						<>
							<NbButton dir="prev" t={nb[0]} side style={{ top: nbTop }} onPick={(k) => setThemes(new Set([k]))} />
							<NbButton dir="next" t={nb[1]} side style={{ top: nbTop }} onPick={(k) => setThemes(new Set([k]))} />
						</>
					)}
					<div
						className={`ig-bubbles${lit ? ' is-lit' : ''}`}
						style={{ top: bubblesTop, transform: mapT }}
						role="group"
						aria-label="Bubble map: one bubble per game; open a bubble for its details"
					>
						<Bubbles games={shown} filtered={themes.size > 0} W={W} H={bubblesH} owned={owned} live={map} reduced={reduced} />
					</div>
				</div>

				<div
					className={`ig-scene ig-reddit${step >= 2 ? ' is-on' : ''}${step >= 3 ? ' is-counted' : ''}`}
					style={{ top: top1 }}
					aria-hidden={step < 2}
				>
					<div className="ig-feed" ref={feedRef}>
						<RedditFeed names={data.names} height={feed.h} running={step >= 2 && !reduced} />
					</div>
					<div className="ig-rhead">
						<p className="ig-sub" translate="no">
							r/boardgames
						</p>
						<dl className="ig-stats">
							<div>
								<dt>recommendation threads</dt>
								<dd>
									<IntroCountUp to={21894} duration={1.6} startWhen={step >= 3} />
								</dd>
							</div>
							<div>
								<dt>comments</dt>
								<dd>
									<IntroCountUp to={671974} duration={1.9} delay={0.08} startWhen={step >= 3} />
								</dd>
							</div>
							<div>
								<dt>posted</dt>
								<dd>2015 to Nov 2026</dd>
							</div>
						</dl>
					</div>
				</div>
			</div>
		</div>
	);
}

export default memo(IntroGraphic);
