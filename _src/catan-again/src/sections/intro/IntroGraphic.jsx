// The intro's graphic (full width, the text boxes float over it), driven by the active text step:
// 0 "thousands of board games": the title centred at the top, the 200-game bubble map large below it.
// 1 "My shelf holds 39 games...": the user's games that are among the 200 light up, the rest step
//   back; after a beat the played ones (collection.json `played`) are picked out more strongly.
// 2, 3 "shift side" + "visual for reddit scraping": the map slides aside for a feed of Reddit
//   comments being scraped; on 3 the real counts come in. (The two gems sit with the last text box.)
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Title from './Title.jsx';
import { BYLINE } from '../../copy.js';
import Bubbles from './Bubbles.jsx';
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
		<span ref={el} style={{ fontVariantNumeric: 'tabular-nums' }}>
			{start ? '0' : fmtN(to)}
		</span>
	);
}

const PLAYED_BEAT = 1300; // ms after the owned games light up, the played ones are picked out
const norm = (s) => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]/g, '');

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

	// step 1 in two beats: the owned games, then the played ones
	const [beat, setBeat] = useState(false);
	useEffect(() => {
		const t = setTimeout(() => setBeat(step === 1), step === 1 ? PLAYED_BEAT : 0);
		return () => clearTimeout(t);
	}, [step]);
	const playedOn = step === 1 && beat;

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
	const s0 = bubblesH ? Math.max(0.3, (bubblesH - lift) / bubblesH) : 1; // ...and drawn smaller under the big title
	const mapT = compact ? 'translate3d(0, 0, 0) scale(1)' : `translate3d(0, ${lift}px, 0) scale(${s0.toFixed(3)})`;
	const top1 = Math.round(head.h * k + gap * 2);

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
	const lit = step === 1;
	const nCollection = data.collection?.length ?? 0;

	return (
		<div className={`ig ig-step-${step}${entered || reduced ? ' ig-entered' : ''}${phone ? ' ig-phone' : ''}${compact ? ' is-compact' : ''}`}>
			<div className="ig-body" ref={bodyRef}>
				<header className="ig-head" ref={headRef} data-k={k}>
					<Title onEntered={onEntered} />
					<p className="it-byline">
						{BYLINE.replace(/The Pudding Cup$/, '')}
						<a href="https://pudding.cool/pudding-cup/" target="_blank" rel="noreferrer">The Pudding Cup</a>
					</p>
				</header>

				<div className={`ig-scene ig-map${map ? ' is-on' : ''}`} aria-hidden={!map}>
					<div className="ig-caption" ref={capRef} style={{ top: capTop, transform: compact ? 'none' : `translate3d(0, ${lift}px, 0)` }}>
						<p className={`ig-cap${step === 0 ? ' is-on' : ''}`}>
							The 200 most-rated of{' '}
							<GameCount to={data.bggGames ?? 32437} start={!!data.bggGames} /> games on
							BoardGameGeek (2026 data). Size: number of ratings.
						</p>
						<p className={`ig-cap ig-key${lit ? ' is-on' : ''}`}>
							<span className="ig-key-lit" aria-hidden="true" />
							{owned.all.size} of my {nCollection} games are among them.{' '}
							<span className={`ig-key-played${playedOn ? ' is-on' : ''}`}>
								<span className="ig-key-ring" aria-hidden="true" />
								{owned.played.size} of those we’ve played.
							</span>
						</p>
					</div>
					<div
						className={`ig-bubbles${lit ? ' is-lit' : ''}${lit && playedOn ? ' is-played' : ''}`}
						style={{ top: bubblesTop, transform: mapT }}
						aria-hidden="true"
					>
						<Bubbles games={data.games} W={W} H={bubblesH} owned={owned} live={map} reduced={reduced} />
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
