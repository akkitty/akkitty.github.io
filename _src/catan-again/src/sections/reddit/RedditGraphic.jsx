// Chapter 2 graphic: the 1/2/3 findings row and one SVG scene that morphs between the phases in
// layout.js. GSAP tweens a flat object of numbers; React draws from it.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap } from '../../lib/smooth.js';
import CountUp from '../../bits/CountUp.jsx';
import { loadGatewayGames } from '../gateway/games.js';
import { prepare, frame, strips, rankAxis, rankY, gatherSpots, layoutFor, route, LINE_DELAYS, N_TOP, ORDER } from './layout.js';

const fmt = new Intl.NumberFormat('en-US');
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const DUR = { pre: 0.5, 0: 0.9, 1: 0.8, 2: 0.75, 3: 1.1, 4: 0.75, 5: 1 }; // 4 (the yellow lines): halved from 1.5 so they are drawn soon after box 3 starts
const EASE = { 0: 'power3.out', 4: 'power1.inOut' }; // bars build in with an ease-out; the lines draw evenly

function useData() {
	const [data, setData] = useState(null);
	useEffect(() => {
		let live = true;
		fetch(`${import.meta.env.BASE_URL}data/reddit-mentions.json`)
			.then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
			.then((d) => live && setData(d))
			.catch(() => {});
		return () => {
			live = false;
		};
	}, []);
	return data;
}

// The gateway chapter's bubble look for each game (theme fill + box art), keyed by BGG id.
function useBubbleLook() {
	const [look, setLook] = useState(null);
	useEffect(() => {
		let live = true;
		loadGatewayGames()
			.then((games) => live && setLook(new Map(games.map((g) => [g.id, g]))))
			.catch(() => {});
		return () => {
			live = false;
		};
	}, []);
	return look;
}

// Same tilt as the bubble map's and the gateway picker's stickers (gateway/BubblePicker.jsx).
const tiltOf = (id) => ((id * 37) % 13) - 6;

function useSize(ref) {
	const [size, setSize] = useState(null);
	useLayoutEffect(() => {
		const el = ref.current;
		if (!el) return undefined;
		const ro = new ResizeObserver(([e]) => {
			const { width, height } = e.contentRect;
			setSize((s) => (s && Math.abs(s.W - width) < 1 && Math.abs(s.H - height) < 1 ? s : { W: Math.round(width), H: Math.round(height) }));
		});
		ro.observe(el);
		return () => ro.disconnect();
	}, [ref]);
	return size;
}

// Which of the three findings (text boxes 1, 2, 3; boxes 4 and 5 continue the third) the phase is in.
const findingOf = (phase) => (phase === 'pre' || phase === 0 ? 0 : phase === 1 ? 1 : 2);

/** A smooth S-curve from a bar's end to the game's rank on the axis (the user: "more fluid, not just straight"). */
function curve(x0, y0, x1, y1) {
	const dx = x1 - x0;
	const c0 = x0 + dx * 0.55;
	const c1 = x1 - dx * 0.45;
	return `M${x0.toFixed(1)},${y0.toFixed(1)} C${c0.toFixed(1)},${y0.toFixed(1)} ${c1.toFixed(1)},${y1.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
}

function star(cx, cy, r) {
	let d = '';
	for (let i = 0; i < 10; i++) {
		const a = -Math.PI / 2 + (i * Math.PI) / 5;
		const rr = i % 2 ? r * 0.45 : r;
		d += `${i ? 'L' : 'M'}${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
	}
	return `${d}Z`;
}

function describe(phase, D) {
	if (!D) return 'Chart loading.';
	const tops = D.top.map((g) => `${g.name} ${fmt.format(g.mentions)}`).join(', ');
	const ranks = D.top.map((g) => `${g.name} #${g.bgg_rank}`).join(', ');
	switch (phase) {
		case 'pre':
		case 0:
			return `Bar chart of mentions in r/boardgames recommendation threads, the five most mentioned games: ${tops}.`;
		case 1:
			return `Of ${fmt.format(D.n)} games, the top ${D.half} (${(D.gameShare * 100).toFixed(1)}%) hold ${Math.round(D.mentionShare * 100)}% of all ${fmt.format(D.total)} mentions.`;
		case 2:
		case 3:
		case 4:
			return `The five most mentioned games against their BoardGameGeek overall ranking: ${ranks}. The BGG top ten, led by ${D.stars[0].name}, sit at the very top of the ranking.`;
		default:
			return `The five most mentioned games: ${D.top.map((g) => g.name).join(', ')}.`;
	}
}

export default function RedditGraphic({ phase }) {
	const root = useRef(null);
	const size = useSize(root);
	const raw = useData();
	const D = useMemo(() => (raw ? prepare(raw) : null), [raw]);
	const look = useBubbleLook();
	const F = useMemo(() => (size ? frame(size.W, size.H) : null), [size]);

	const proxy = useRef(null);
	const last = useRef(phase);
	const tl = useRef(null);
	const [L, setL] = useState(null);

	// Snap on first data / resize.
	useLayoutEffect(() => {
		if (!D || !F) return;
		tl.current?.kill();
		proxy.current = layoutFor(last.current, D, F);
		setL({ ...proxy.current });
	}, [D, F]);

	// Tween on phase change.
	useEffect(() => {
		if (!D || !F || !proxy.current || phase === last.current) return undefined;
		const from = last.current;
		last.current = phase;
		tl.current?.kill();
		if (reduce()) {
			Object.assign(proxy.current, layoutFor(phase, D, F));
			setL({ ...proxy.current });
			return undefined;
		}
		const keys = route(from, phase);
		const back = ORDER.indexOf(phase) < ORDER.indexOf(from);
		const t = gsap.timeline({ onUpdate: () => setL({ ...proxy.current }) });
		const sum = keys.reduce((a, p) => a + (DUR[p] ?? 0.8), 0);
		// Going forward into the ranking (box 3) the axis, zoom and lines play at full length with a short
		// hold between them, so each reads; other long jumps (and going back) are compressed.
		const story = !back && keys.includes(4);
		const squeeze = story ? 1 : Math.min(back ? 0.6 : 1, (back ? 1.4 : 2.2) / sum);
		keys.forEach((p, k) => {
			t.to(
				proxy.current,
				{ ...layoutFor(p, D, F), duration: (DUR[p] ?? 0.8) * squeeze, ease: EASE[p] ?? 'power3.inOut' },
				story && k > 0 && (p === 3 || p === 4) ? (p === 4 ? '+=0.22' : '+=0.45') : undefined
			);
		});
		tl.current = t;
		return undefined;
	}, [phase, D, F]);

	useEffect(() => () => tl.current?.kill(), []);

	const finding = findingOf(phase);

	return (
		<div ref={root} className="reddit-graphic">
			<ol className="reddit-findings" style={F ? { top: F.rowTop, left: F.A.x } : undefined} aria-label="Reddit findings">
				<li className="reddit-findings-title" aria-hidden="true">
					Reddit findings
				</li>
				{[0, 1, 2].map((n) => (
					<li
						key={n}
						className={`reddit-finding${finding >= n ? ' is-in' : ''}${finding === n ? ' is-current' : ''}`}
						aria-current={finding === n ? 'step' : undefined}
					>
						{n + 1}
					</li>
				))}
			</ol>
			{D && F && L && <Scene D={D} F={F} L={L} phase={phase} look={look} />}
			{F && (
				<p className="reddit-source" style={{ top: F.source, left: F.A.x, maxWidth: F.W - F.A.x - 16 }}>
					r/boardgames recommendation threads 2015 to Nov 2026; BGG 2026 data
				</p>
			)}
			{D && (
				<div className="sr-only">
					<table>
						<caption>The five most mentioned games on r/boardgames and their BGG overall rank</caption>
						<thead>
							<tr>
								<th scope="col">Game</th>
								<th scope="col">Reddit mentions</th>
								<th scope="col">BGG overall rank</th>
							</tr>
						</thead>
						<tbody>
							{D.top.map((g) => (
								<tr key={g.bgg_id}>
									<th scope="row">{g.name}</th>
									<td>{fmt.format(g.mentions)}</td>
									<td>{g.bgg_rank}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</div>
	);
}

function Scene({ D, F, L, phase, look }) {
	const R = rankAxis(F);
	const small = 13;
	const nameSize = F.phone ? 14 : 15;
	const ST = strips(F, L.stripY);

	const bars = D.top.map((g, i) => ({ x: L[`bx${i}`], y: L[`by${i}`], w: L[`bw${i}`], h: L[`bh${i}`] }));
	const lastBar = bars[N_TOP - 1];

	// Ranking axis
	const ticks = [1, 5, 10]; // the user: no #100-#400 marks; the games carry their own rank labels
	let lastTickY = -Infinity;
	const tickMarks = ticks
		.map((t) => ({ t, y: rankY(R, t, L.rmax) }))
		.filter((t) => t.y <= R.y1 + 1)
		.map((t) => {
			const show = t.y - lastTickY >= 20;
			if (show) lastTickY = t.y;
			return { ...t, show };
		});

	// Star names fade out as the zoom-out packs them closer than a line of text
	const rowGap = (R.y1 - R.y0) / (L.rmax - 1);
	const starLabO = L.starLabO * clamp01((rowGap - small - 2) / 8);

	// Games on the ranking axis, labels nudged apart; then gathered
	const spots = gatherSpots(D, F);
	const games = D.top.map((g, i) => {
		const ax = R.x;
		const ay = rankY(R, g.bgg_rank, L.rmax);
		const l = clamp01((L.lp - LINE_DELAYS[i]) / (1 - LINE_DELAYS[N_TOP - 1]));
		const arrive = clamp01((l - 0.85) / 0.15);
		const sp = spots[i];
		return {
			g,
			i,
			l,
			arrive,
			ax,
			ay,
			x: lerp(ax, sp.x, L.gat),
			y: lerp(ay, sp.y, L.gat),
			r: lerp(6, sp.r, L.gat),
			sp,
			x0: bars[i].x + bars[i].w,
			y0: bars[i].y + bars[i].h / 2
		};
	});
	const byY = [...games].sort((a, b) => a.ay - b.ay);
	let prev = -Infinity;
	byY.forEach((o) => {
		o.ly = Math.max(o.ay, prev + small + 4);
		prev = o.ly;
	});

	// Share strips: all games (the top 78 in yellow) and all mentions (theirs in yellow)
	const sw = F.A.w;
	const gW = Math.max(3, sw * D.gameShare * L.stripFill);
	const mW = sw * D.mentionShare * L.stripFill;
	const [s0, s1] = ST.rows;
	const x0 = F.A.x;

	return (
		<>
			<svg className="reddit-svg" viewBox={`0 0 ${F.W} ${F.H}`} width={F.W} height={F.H} role="img" aria-label={describe(phase, D)}>
				<defs>
					<clipPath id="reddit-area-clip">
						<rect x={F.A.x - 4} y={F.A.y - 4} width={F.A.w + 8} height={F.A.h + 8} />
					</clipPath>
					<clipPath id="reddit-rank-clip">
						<rect x={F.A.x} y={R.y0 - 12} width={F.A.w} height={R.y1 - R.y0 + 24} />
					</clipPath>
				</defs>

				{/* Share strips: 78 of 2,787 games hold 50% of mentions */}
				<g opacity={L.stripO} aria-hidden="true">
					<rect x={x0} y={s0.y} width={sw} height={ST.stripH} className="rd-strip" />
					<rect x={x0} y={s1.y} width={sw} height={ST.stripH} className="rd-strip" />
					<path d={`M${x0},${s0.y + ST.stripH}L${x0 + gW},${s0.y + ST.stripH}L${x0 + mW},${s1.y}L${x0},${s1.y}Z`} className="rd-funnel" />
					<rect x={x0} y={s0.y} width={gW} height={ST.stripH} className="rd-strip-hi" />
					<rect x={x0} y={s1.y} width={mW} height={ST.stripH} className="rd-strip-hi" />
				</g>

				{/* Bars: top five by mentions */}
				<g>
					{bars.map((b, i) => (
						<rect key={i} x={b.x} y={b.y} width={Math.max(0, b.w)} height={Math.max(0, b.h)} rx={Math.max(0, Math.min(3, b.w / 2, b.h / 2))} className="rd-bar" opacity={L.barO} />
					))}
					{bars.map((b, i) => (
						<text key={`n${i}`} x={b.x} y={b.y - 7} className="rd-name" opacity={L.nameO * L.barO} style={{ fontSize: nameSize }}>
							{D.top[i].name}
						</text>
					))}
					{bars.map((b, i) => (
						<text key={`v${i}`} x={b.x + b.w + 8} y={b.y + b.h / 2} dominantBaseline="middle" className="rd-tick" opacity={L.valO * L.barO} style={{ fontSize: small }}>
							{fmt.format(D.top[i].mentions)}
							{i === 0 ? ' mentions' : ''}
						</text>
					))}
					<text x={F.A.x} y={lastBar.y + lastBar.h + (F.phone ? 24 : 30)} className="rd-label" opacity={L.capO * L.barO} style={{ fontSize: small }}>
						ranking, by Reddit mentions ↓
					</text>
				</g>

				{/* BGG overall ranking */}
				<g opacity={L.rankO}>
					<text x={R.x - 6} y={R.y0 - 18} className="rd-name" style={{ fontSize: nameSize }}>
						BGG overall ranking
					</text>
					<line x1={R.x} x2={R.x} y1={R.y0} y2={R.y1} className="rd-axis" />
					<g clipPath="url(#reddit-rank-clip)">
						{tickMarks.map((t) => (
							<text key={t.t} x={R.x - 10} y={t.y} textAnchor="end" dominantBaseline="middle" className="rd-tick" opacity={t.show ? 1 : 0} style={{ fontSize: small }}>
								#{t.t}
							</text>
						))}
						{D.stars.map((s) => {
							const y = rankY(R, s.bgg_rank, L.rmax);
							return (
								<g key={s.bgg_id}>
									<path d={star(R.x, y, F.phone ? 6 : 7)} className="rd-star" />
									<text x={R.x + 14} y={y} dominantBaseline="middle" className="rd-tick" opacity={starLabO} style={{ fontSize: small }}>
										{s.short}
									</text>
								</g>
							);
						})}
						<text x={R.x + 14} y={rankY(R, 4, L.rmax)} dominantBaseline="middle" className="rd-tick" opacity={L.clusterLabO * (1 - L.starLabO)} style={{ fontSize: small }}>
							BGG top 10
						</text>
					</g>
				</g>

				{/* Yellow lines: each top game to its BGG rank; then the games gather */}
				<g clipPath="url(#reddit-area-clip)">
					{games.map((o) => (
						<path
							key={`l${o.i}`}
							d={curve(o.x0, o.y0, o.ax, o.ay)}
							pathLength={1}
							strokeDasharray="1 1"
							strokeDashoffset={1 - o.l}
							className="rd-line"
							opacity={L.gameO * (1 - L.gat) * (o.l > 0 ? 1 : 0)}
						/>
					))}
					{games.map((o) => (
						<GameBubble key={`c${o.i}`} o={o} look={look?.get(o.g.bgg_id)} on={L.gameO * Math.max(o.arrive, L.gat)} gat={L.gat} />
					))}
					{games.map((o) => (
						<text key={`t${o.i}`} x={o.ax + 12} y={o.ly} dominantBaseline="middle" className="rd-tick rd-strong" opacity={L.gameO * o.arrive * (1 - L.gat)} style={{ fontSize: small }}>
							{o.g.short} #{o.g.bgg_rank}
						</text>
					))}
					{games.map((o) => (
						<text
							key={`g${o.i}`}
							x={o.sp.x}
							y={o.sp.above ? o.sp.y - o.sp.r - 8 : o.sp.y + o.sp.r + (F.phone ? 18 : 20)}
							textAnchor="middle"
							className="rd-tick rd-strong"
							opacity={L.gatherLabO}
							style={{ fontSize: small }}
						>
							{o.g.short}
						</text>
					))}
				</g>
			</svg>
			<StripLabels F={F} D={D} ST={ST} on={L.stripO} phase={phase} />
		</>
	);
}

// The two figures of finding 2, set large over their strips (HTML over the SVG, so the React Bits
// CountUp can count them in when the box arrives).
function StripLabels({ F, D, ST, on, phase }) {
	const active = ORDER.indexOf(phase) >= ORDER.indexOf(1);
	const [r0, r1] = ST.rows;
	return (
		<div className="rd-mark" style={{ opacity: on, visibility: on > 0.01 ? 'visible' : 'hidden' }} aria-hidden="true">
			<div className="rd-mark-item" style={{ left: F.A.x, top: r0.labelY }}>
				<CountUp to={D.gameShare * 100} decimals={1} suffix="%" start={active} className="rd-big" style={{ fontSize: F.big }} />
				<span className="rd-mark-note">
					of games: the top {D.half} of {fmt.format(D.n)}
				</span>
			</div>
			<div className="rd-mark-item" style={{ left: F.A.x, top: r1.labelY }}>
				<CountUp to={Math.round(D.mentionShare * 100)} suffix="%" start={active} delay={0.3} className="rd-big" style={{ fontSize: F.big }} />
				<span className="rd-mark-note">of all {fmt.format(D.total)} mentions</span>
			</div>
		</div>
	);
}

// A game's marker: a yellow dot on the ranking axis that, as the games gather, becomes the same bubble
// as in the bubble map and the gateway chapter (theme-coloured disc, box art as a tilted white-bordered
// sticker), so they read as the bubbles that then fall into the gateway chapter.
function GameBubble({ o, look, on, gat }) {
	const face = look ? clamp01((gat - 0.35) / 0.65) : 0; // the bubble shows once the dot has grown
	const sw = o.r * 2 * 0.58; // sticker width, as .gw-bubble-sticker
	const pad = Math.max(1.5, o.r * 0.08);
	const iw = sw - 2 * pad;
	const ih = look ? iw / look.aspect : iw;
	return (
		<g opacity={on}>
			<circle cx={o.x} cy={o.y} r={o.r} className="rd-game" opacity={1 - face} />
			{look && face > 0 && (
				<g opacity={face}>
					<circle cx={o.x} cy={o.y} r={o.r} fill={look.fill} />
					<g transform={`rotate(${tiltOf(look.id)} ${o.x} ${o.y})`}>
						<rect x={o.x - sw / 2} y={o.y - (ih + 2 * pad) / 2} width={sw} height={ih + 2 * pad} rx={Math.min(3, pad)} className="rd-sticker" />
						<image href={look.src} x={o.x - iw / 2} y={o.y - ih / 2} width={iw} height={ih} preserveAspectRatio="xMidYMid slice" />
					</g>
				</g>
			)}
		</g>
	);
}
