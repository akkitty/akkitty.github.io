// Chapter 2 graphic: the 1/2/3 findings column and one SVG scene that morphs between the phases in
// layout.js. GSAP tweens a flat object of numbers; React draws from it.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap } from '../../lib/smooth.js';
import CountUp from '../../bits/CountUp.jsx';
import {
	prepare,
	frame,
	plotRect,
	view,
	scaler,
	rankAxis,
	rankY,
	gatherSpots,
	layoutFor,
	route,
	LINE_DELAYS,
	N_TOP,
	ORDER
} from './layout.js';

const fmt = new Intl.NumberFormat('en-US');
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const DUR = { 0: 0.7, 1: 0.6, z: 0.9, 2: 0.8, 3: 0.75, 4: 1.1, 5: 1.5, 6: 1 };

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

// Which of the three findings the phase belongs to (0, 1, 2).
const findingOf = (phase) => (phase === 0 ? 0 : phase <= 2 ? 1 : 2);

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
		case 0:
			return `Line chart: cumulative share of all ${fmt.format(D.total)} Reddit mentions across ${fmt.format(D.n)} games, ordered from least to most mentioned. The line stays almost flat for most games and shoots up for the last few.`;
		case 1:
			return `The top ${D.half} games (${(D.halfShare * 100).toFixed(1)}% of ${fmt.format(D.n)}) hold 50% of all mentions.`;
		case 2:
			return `Bar chart, the five most mentioned games: ${tops}.`;
		case 3:
		case 4:
		case 5:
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
		const squeeze = Math.min(back ? 0.6 : 1, (back ? 1.4 : 2.2) / sum);
		keys.forEach((p) => {
			const d = (DUR[p] ?? 0.8) * squeeze;
			t.to(proxy.current, { ...layoutFor(p, D, F), duration: d, ease: p === 5 ? 'power1.inOut' : 'power3.inOut' });
		});
		tl.current = t;
		return undefined;
	}, [phase, D, F]);

	useEffect(() => () => tl.current?.kill(), []);

	const finding = findingOf(phase);

	return (
		<div ref={root} className="reddit-graphic">
			<ol className={`reddit-findings${F?.phone ? ' is-phone' : ''}`} style={F ? { top: F.phone ? 16 : F.A.y } : undefined} aria-label="Reddit findings">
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
			{D && F && L && <Scene D={D} F={F} L={L} phase={phase} />}
			{F && (
				<p className="reddit-source" style={{ top: F.source, left: F.A.x, maxWidth: F.W - F.A.x - 16 }}>
					r/boardgames recommendation threads 2015 to Nov 2026; BGG 2021 data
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

function Scene({ D, F, L, phase }) {
	const P = plotRect(F);
	const V = view(D, L.z);
	const S = scaler(P, V);
	const R = rankAxis(F);
	const small = F.phone ? 12 : 14;

	// Curve
	const curveD = D.pts.map(([i, c], k) => `${k ? 'L' : 'M'}${S.x(i).toFixed(1)},${S.y(c).toFixed(1)}`).join('');

	// Mark (top 78 games = 50%)
	const hx = S.x(D.halfX - 0.5);
	const hy = S.y(1 - D.halfY);
	const xEnd = S.x(D.n - 1);
	const base = P.y + P.h;

	// Bars: rises of the curve (k = 0) -> their own rects (k = 1)
	const thin = Math.min(14, (P.w / 5.8) * 0.28);
	const bars = D.top.map((g, i) => {
		const rise = { x: S.x(g.j - 0.5) - thin / 2, y: S.y(g.hi), w: thin, h: Math.max(1, S.y(g.lo) - S.y(g.hi)) };
		const tgt = { x: L[`bx${i}`], y: L[`by${i}`], w: L[`bw${i}`], h: L[`bh${i}`] };
		return {
			x: lerp(rise.x, tgt.x, L.k),
			y: lerp(rise.y, tgt.y, L.k),
			w: lerp(rise.w, tgt.w, L.k),
			h: lerp(rise.h, tgt.h, L.k)
		};
	});
	const lastBar = bars[N_TOP - 1];

	// Ranking axis
	const ticks = [1, 5, 10, 100, 200, 300, 400];
	let lastTickY = -Infinity;
	const tickMarks = ticks
		.map((t) => ({ t, y: rankY(R, t, L.rmax) }))
		.filter((t) => t.y <= R.y1 + 1)
		.map((t) => {
			const show = t.y - lastTickY >= 20;
			if (show) lastTickY = t.y;
			return { ...t, show };
		});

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

	return (
		<>
		<svg className="reddit-svg" viewBox={`0 0 ${F.W} ${F.H}`} width={F.W} height={F.H} role="img" aria-label={describe(phase, D)}>
			<defs>
				<clipPath id="reddit-plot-clip">
					<rect x={P.x - 2} y={P.y - 14} width={P.w + 8} height={P.h + 16} />
				</clipPath>
				<clipPath id="reddit-area-clip">
					<rect x={F.A.x - 4} y={F.A.y - 4} width={F.A.w + 8} height={F.A.h + 8} />
				</clipPath>
				<clipPath id="reddit-rank-clip">
					<rect x={F.A.x} y={R.y0 - 12} width={F.A.w} height={R.y1 - R.y0 + 24} />
				</clipPath>
			</defs>

			{/* Curve: cumulative share of mentions */}
			<g opacity={L.axesO}>
				<text x={P.x - 8} y={P.y - 14} className="rd-label" textAnchor="start" style={{ fontSize: small }}>
					<tspan x={P.x - (F.phone ? 36 : 48)}>share of all mentions</tspan>
				</text>
				{[0, 0.5, 1].map((v) => (
					<text key={v} x={P.x - 8} y={S.y(v)} className="rd-tick" textAnchor="end" dominantBaseline="middle" style={{ fontSize: small }}>
						{v * 100}%
					</text>
				))}
				<line x1={P.x} x2={P.x + P.w} y1={base} y2={base} className="rd-axis" />
				<text x={P.x} y={base + (F.phone ? 22 : 28)} className="rd-label" opacity={1 - L.markO} style={{ fontSize: small }}>
					{fmt.format(D.n)} games, least to most mentioned →
				</text>
			</g>
			<g clipPath="url(#reddit-plot-clip)" opacity={L.curveO}>
				<line x1={P.x} x2={P.x + P.w + 6} y1={S.y(1)} y2={S.y(1)} className="rd-dotted" />
				<path d={curveD} className="rd-curve" />
			</g>

			{/* Mark: top 2.8% of games, 50% of mentions */}
			<g opacity={L.markO} aria-hidden="true">
				<line x1={hx} x2={hx} y1={base} y2={hy} className="rd-guide" />
				<line x1={P.x} x2={hx} y1={hy} y2={hy} className="rd-guide" />
				<line x1={hx} x2={xEnd} y1={base} y2={base} className="rd-bracket" />
				<line x1={P.x - 1} x2={P.x - 1} y1={hy} y2={S.y(1)} className="rd-bracket" />
				<circle cx={hx} cy={hy} r={5} className="rd-dot" />
			</g>

			{/* Bars: top five by mentions */}
			<g>
				{bars.map((b, i) => (
					<rect key={i} x={b.x} y={b.y} width={Math.max(0, b.w)} height={Math.max(0, b.h)} rx={Math.min(3, b.w / 2, b.h / 2)} className="rd-bar" opacity={L.barO} />
				))}
				{bars.map((b, i) => (
					<text key={`n${i}`} x={b.x} y={b.y - 7} className="rd-name" opacity={L.nameO * L.barO} style={{ fontSize: F.phone ? 13 : 15 }}>
						{D.top[i].name}
					</text>
				))}
				{bars.map((b, i) => (
					<text key={`v${i}`} x={b.x + b.w + 8} y={b.y + b.h / 2} dominantBaseline="middle" className="rd-tick" opacity={L.valO} style={{ fontSize: small }}>
						{fmt.format(D.top[i].mentions)}
						{i === 0 ? ' mentions' : ''}
					</text>
				))}
				<text x={F.A.x} y={lastBar.y + lastBar.h + (F.phone ? 24 : 30)} className="rd-label" opacity={L.capO} style={{ fontSize: small }}>
					ranking, by Reddit mentions ↓
				</text>
			</g>

			{/* BGG overall ranking */}
			<g opacity={L.rankO}>
				<text x={R.x - 6} y={R.y0 - 18} className="rd-name" style={{ fontSize: F.phone ? 13 : 15 }}>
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
								<text x={R.x + 14} y={y} dominantBaseline="middle" className="rd-tick" opacity={L.starLabO} style={{ fontSize: small }}>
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
					<line
						key={`l${o.i}`}
						x1={o.x0}
						y1={o.y0}
						x2={o.ax}
						y2={o.ay}
						pathLength={1}
						strokeDasharray="1 1"
						strokeDashoffset={1 - o.l}
						className="rd-line"
						opacity={L.gameO * (1 - L.gat) * (o.l > 0 ? 1 : 0)}
					/>
				))}
				{games.map((o) => (
					<circle key={`c${o.i}`} cx={o.x} cy={o.y} r={o.r} className="rd-game" opacity={L.gameO * Math.max(o.arrive, L.gat)} />
				))}
				{games.map((o) => (
					<text key={`t${o.i}`} x={o.ax + 12} y={o.ly} dominantBaseline="middle" className="rd-tick rd-strong" opacity={L.gameO * o.arrive * (1 - L.gat)} style={{ fontSize: small }}>
						{o.g.short} #{o.g.bgg_rank}
					</text>
				))}
				{games.map((o) => (
					<text key={`g${o.i}`} x={o.sp.x} y={o.sp.above ? o.sp.y - o.sp.r - 8 : o.sp.y + o.sp.r + (F.phone ? 16 : 20)} textAnchor="middle" className="rd-tick rd-strong" opacity={L.gatherLabO} style={{ fontSize: small }}>
						{o.g.short}
					</text>
				))}
			</g>

		</svg>
		<MarkLabels F={F} P={P} D={D} hy={hy} xEnd={xEnd} base={base} S={S} on={L.markO} phase={phase} />
		</>
	);
}

// The two numbers of finding 2, set large beside the yellow brackets (HTML over the SVG, so the
// React Bits CountUp can count them in when the step arrives).
function MarkLabels({ F, P, D, hy, xEnd, base, S, on, phase }) {
	const yMid = (hy + S.y(1)) / 2;
	const active = phase !== 0;
	return (
		<div className="rd-mark" style={{ opacity: on, visibility: on > 0.01 ? 'visible' : 'hidden' }} aria-hidden="true">
			<div className="rd-mark-item" style={{ left: P.x + 14, top: yMid, transform: 'translateY(-50%)' }}>
				<CountUp to={50} suffix="%" start={active} className="rd-big" />
				<span className="rd-mark-note">of all mentions</span>
			</div>
			<div className="rd-mark-item is-end" style={{ right: F.W - xEnd - 4, top: base + 10 }}>
				<span className="rd-mark-note">
					top {D.half} of {fmt.format(D.n)} games
				</span>
				<CountUp to={D.halfShare * 100} decimals={1} suffix="%" start={active} delay={0.25} className="rd-big" />
			</div>
		</div>
	);
}
