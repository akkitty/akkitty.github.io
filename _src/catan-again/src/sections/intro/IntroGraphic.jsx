// The intro's graphic (full width, the text boxes float over it), driven by the active text step:
// 0 "thousands of board games": the title centred at the top, the 200-game bubble map large below it.
// 1 "My shelf holds 39 games...": the user's games that are among the 200 light up, the rest step
//   back; after a beat the played ones (collection.json `played`) are picked out more strongly.
// 2, 3 "shift side" + "visual for reddit scraping": the map slides aside for a feed of Reddit
//   comments being scraped; on 3 the real counts come in and the two "gems" (Parks, Courtisans) glint.
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Title from './Title.jsx';
import Bubbles from './Bubbles.jsx';
import RedditFeed from './RedditFeed.jsx';
import IntroCountUp from '../../bits/IntroCountUp.jsx';
import { reducedMotion } from '../../lib/smooth.js';

const BASE = import.meta.env.BASE_URL;
const GEMS = ['parks', 'courtisans']; // named in the user's copy (last box); both are on the shelf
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

	const phone = body.w > 0 && body.w < 620;
	const W = body.w;
	const Hb = body.h;
	const gap = phone ? 10 : 22;
	const bubblesTop = head.h + gap + cap.h + gap;
	const bubblesH = Math.max(0, Hb - bubblesTop);
	const kTitle = phone ? 0.62 : 0.5; // the title's size in the Reddit scene
	const top1 = Math.round(head.h * kTitle + gap * 2);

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
	const gems = useMemo(() => (data.shelf ? data.shelf.filter((b) => GEMS.includes(b.slug)) : []), [data.shelf]);

	const map = step <= 1;
	const lit = step === 1;
	const nCollection = data.collection?.length ?? 0;

	return (
		<div className={`ig ig-step-${step}${entered || reduced ? ' ig-entered' : ''}${phone ? ' ig-phone' : ''}`}>
			<div className="ig-body" ref={bodyRef}>
				<header className="ig-head" ref={headRef}>
					<Title onEntered={onEntered} />
				</header>

				<div className={`ig-scene ig-map${map ? ' is-on' : ''}`} aria-hidden={!map}>
					<div className="ig-caption" ref={capRef} style={{ top: head.h + gap }}>
						<p className={`ig-cap${step === 0 ? ' is-on' : ''}`}>
							The 200 most-rated of{' '}
							<IntroCountUp to={data.bggGames ?? 21866} duration={1.8} delay={0.6} startWhen={!!data.bggGames} /> games on
							BoardGameGeek (2021 data). Size: number of ratings.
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
						style={{ top: bubblesTop }}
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
						<ul className="ig-gems" aria-label="Gems named in the text">
							{gems.map((g, i) => (
								<li key={g.slug} className="ig-gem" style={{ '--i': i }}>
									<span className="ig-gem-box" style={{ aspectRatio: g.front.aspect }}>
										<img src={BASE + g.front.src} alt={`${g.name} box`} width={g.front.w} height={g.front.h} loading="lazy" decoding="async" />
										<span className="ig-glint" aria-hidden="true" />
									</span>
								</li>
							))}
						</ul>
					</div>
				</div>
			</div>
		</div>
	);
}

export default memo(IntroGraphic);
