// The intro's left graphic, driven by the active text step (the user's sketch, section 1):
// 0 "thousands of board games": the title, and the 200-game bubble cluster under it.
// 1 "My shelf holds 39 games": the title steps back to the corner; the cluster shrinks aside with the
//   collection's games lit in it, and the whole collection appears on the shelf, all lit.
// 2 "highlight a few more" / "a fraction": only the played games stay lit (collection.json's `played`,
//   the user's approximation: random half, Catan always in).
// 3, 4 "shift side" + "visual for reddit scraping": the scene slides aside for a feed of Reddit
//   comments being scraped; on 4 the real counts come in, and the two "gems" (Parks, Courtisans) glint.
import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Title from './Title.jsx';
import Bubbles from './Bubbles.jsx';
import Shelf from './Shelf.jsx';
import RedditFeed from './RedditFeed.jsx';
import IntroCountUp from '../../bits/IntroCountUp.jsx';
import { collectionBoxes } from './collection.js';
import { reducedMotion } from '../../lib/smooth.js';

const BASE = import.meta.env.BASE_URL;
const GEMS = ['parks', 'courtisans']; // named in the user's copy (step 5); both are on the shelf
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
	const body = useSize(bodyRef);
	const head = useSize(headRef);
	const cap = useSize(capRef);
	const feedRef = useRef(null);
	const feed = useSize(feedRef);
	const [entered, setEntered] = useState(false);
	const onEntered = useMemo(() => () => setEntered(true), []);
	const reduced = useMemo(() => reducedMotion(), []);

	const phone = body.w > 0 && body.w < 620;
	const W = body.w;
	const Hb = body.h;
	const gap = phone ? 14 : 24;
	const kTitle = phone ? 0.56 : 0.42;
	// step 0: the cluster under the full title and caption
	const bubblesTop = head.h + gap + cap.h + 10;
	const bubblesBottom = phone ? Math.round(Hb * 0.78) : Hb;
	const bubblesH = Math.max(0, bubblesBottom - bubblesTop);
	// steps 1-4: everything under the small title
	const top1 = Math.round(head.h * kTitle + gap);
	const area1 = Math.max(0, Hb - top1);
	const shelfW = phone ? W : Math.round(W * 0.56);
	// desktop: the small title leaves the right of the column free, so the shelf runs to the top
	const shelfTop = phone ? top1 : 0;
	const shelfH = phone ? area1 - 8 : Hb;

	const boxes = useMemo(
		() => (data.collection && data.shelf ? collectionBoxes(data.collection, data.shelf) : null),
		[data.collection, data.shelf]
	);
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

	const games = step <= 2;
	const back = step >= 1 && step <= 2;
	let bubbleT = 'translate3d(0, 0, 0) scale(1)';
	if (back && !phone && bubblesH) {
		const k = Math.min((W - shelfW - gap) / W, area1 / bubblesH);
		bubbleT = `translate3d(0, ${Math.round(top1 - bubblesTop + (area1 - bubblesH * k) / 2)}px, 0) scale(${k.toFixed(3)})`;
	}

	return (
		<div className={`ig ig-step-${step}${entered || reduced ? ' ig-entered' : ''}${phone ? ' ig-phone' : ''}`}>
			<div className="ig-body" ref={bodyRef}>
				<header className="ig-head" ref={headRef}>
					<Title onEntered={onEntered} />
				</header>

				<div className={`ig-scene ig-games${games ? ' is-on' : ''}`} aria-hidden={!games}>
					<p className={`ig-caption${step === 0 ? ' is-on' : ''}`} ref={capRef} style={{ top: head.h + gap }}>
						The 200 most-rated of{' '}
						<IntroCountUp to={data.bggGames ?? 21866} duration={1.8} delay={0.6} startWhen={!!data.bggGames} /> games on
						BoardGameGeek (2021 data). Size: number of ratings.
					</p>
					<div
						className={`ig-bubbles${back ? ' is-back' : ''}${step === 2 ? ' is-played' : ''}${back && phone ? ' is-gone' : ''}`}
						style={{ top: bubblesTop, transform: bubbleT }}
						aria-hidden="true"
					>
						<Bubbles
							games={data.games}
							W={W}
							H={bubblesH}
							owned={owned}
							live={step === 0 || (back && !phone)}
							reduced={reduced}
						/>
					</div>
					<div className={`ig-shelf${back ? ' is-on' : ''}`} style={{ top: shelfTop, left: phone ? 0 : W - shelfW }} aria-hidden="true">
						<Shelf boxes={boxes} W={shelfW} H={shelfH} mode={step >= 2 ? 'played' : 'all'} />
					</div>
				</div>

				<div
					className={`ig-scene ig-reddit${step >= 3 ? ' is-on' : ''}${step >= 4 ? ' is-counted' : ''}`}
					style={{ '--top1': `${top1}px` }}
					aria-hidden={step < 3}
				>
					<div className="ig-rhead">
						<p className="ig-sub" translate="no">
							r/boardgames
						</p>
						<dl className="ig-stats">
							<div>
								<dt>recommendation threads</dt>
								<dd>
									<IntroCountUp to={21894} duration={1.6} startWhen={step >= 4} />
								</dd>
							</div>
							<div>
								<dt>comments</dt>
								<dd>
									<IntroCountUp to={671974} duration={1.9} delay={0.08} startWhen={step >= 4} />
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
					<div className="ig-feed" ref={feedRef}>
						<RedditFeed names={data.names} height={feed.h} running={step >= 3 && !reduced} />
					</div>
				</div>
			</div>
		</div>
	);
}

export default memo(IntroGraphic);
