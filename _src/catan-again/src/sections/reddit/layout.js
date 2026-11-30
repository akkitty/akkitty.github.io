// Chapter 2 scene: data prep and one numeric layout per phase. The graphic tweens a flat object of
// numbers from one layout to the next (GSAP), and draws everything from those numbers, so every
// morph (curve -> zoom -> bars -> pair -> zoom out -> lines -> gather) is one interpolation.
//
// Phases (driven by the step boxes, see Reddit.jsx):
//   0 curve   step 1: cumulative share of mentions, games least -> most mentioned
//   1 mark    step 2: the top 2.8% (78 games) hold 50% of mentions
//   z zoom    (in between 1 and 2) the steep end of the curve fills the frame; each top game's rise
//             in the curve is a thin bar
//   2 bars    step 2, later: those rises turn into a horizontal bar chart of the top 5
//   3 pair    step 3: bars narrow, BGG overall ranking axis appears, zoomed in on ranks 1 to 12
//   4 out     step 3, later: the ranking axis zooms out to rank 460
//   5 lines   step 4 ("and then"): yellow lines from each bar to the game's BGG rank
//   6 gather  step 5: the five games gather as circles, a hand-off to the gateway chapter

export const N_TOP = 5;
export const ZOOM_RMAX = 12;
export const OUT_RMAX = 460;
export const LINE_DELAYS = [0, 0.2, 0.34, 0.44, 0.5]; // uneven on purpose (Emil: no uniform stagger)

export function prepare(data) {
	const desc = data.mentions; // most mentioned first
	const total = data.meta.total_mentions;
	const n = desc.length;
	const asc = [...desc].reverse();
	const cum = new Float64Array(n);
	let s = 0;
	for (let i = 0; i < n; i++) {
		s += asc[i];
		cum[i] = s / total;
	}
	// Curve points: every point in the last 120, every 8th before (the flat part needs few).
	const pts = [[-0.5, 0]];
	for (let i = 0; i < n; i++) if (i >= n - 120 || i % 8 === 0) pts.push([i, cum[i]]);
	const top = data.top.slice(0, N_TOP).map((g, k) => {
		const j = n - 1 - k; // index in the ascending order
		return { ...g, short: shortName(g.name), j, lo: cum[j - 1], hi: cum[j] };
	});
	const used = new Set();
	const stars = data.bgg_top.map((g) => {
		let short = shortName(g.name);
		if (used.has(short)) short = g.name.split(':').slice(1).join(':').trim();
		used.add(short);
		return { ...g, short };
	});
	const half = data.meta.half_games;
	return {
		n,
		total,
		cum,
		pts,
		top,
		stars,
		half,
		halfShare: data.meta.half_share_of_games,
		halfX: n - half, // first index of the top 78 (ascending)
		halfY: 1 - cum[n - half - 1] // share held by the top 78 (about 0.50)
	};
}

function shortName(name) {
	return name.split(':')[0].trim();
}

// Frame: where the 1/2/3 markers sit and the chart area, for this graphic size.
export function frame(W, H) {
	const phone = W < 640;
	if (phone) {
		const top = 70;
		const bottom = Math.round(H * 0.56);
		return { phone, W, H, A: { x: 16, y: top + 28, w: W - 32, h: bottom - top - 28 - 26 }, source: bottom - 14 };
	}
	const colW = 150;
	const y = Math.round(H * 0.13);
	const h = Math.round(H * 0.72);
	return { phone, W, H, A: { x: colW, y, w: W - colW - 8, h }, source: y + h + 34 };
}

// The curve's plot rect inside the chart area.
export function plotRect(F) {
	const { A, phone } = F;
	const l = phone ? 40 : 52;
	const t = 30;
	const b = phone ? 50 : 64;
	return { x: A.x + l, y: A.y + t, w: A.w - l - (phone ? 6 : 16), h: A.h - t - b };
}

// View window over (game index, cumulative share). z = 0 full curve, z = 1 the last five rises.
export function view(D, z) {
	const w0 = D.n + 0.5;
	const w1 = 5.8;
	const right = D.n - 1 + (0.7 * z); // a little air past the last point when zoomed
	const width = w0 * Math.pow(w1 / w0, z);
	const top = 1.06 - 0.04 * z;
	const h0 = 1.06;
	const h1 = 1.01 - (D.top[N_TOP - 1].lo - 0.015);
	const height = h0 * Math.pow(h1 / h0, z);
	return { x0: right - width, x1: right, y0: top - height, y1: top };
}

export function scaler(P, V) {
	return {
		x: (i) => P.x + ((i - V.x0) / (V.x1 - V.x0)) * P.w,
		y: (c) => P.y + P.h - ((c - V.y0) / (V.y1 - V.y0)) * P.h
	};
}

// The bar chart rows, wide (bars) or narrow (pair).
export function barRects(D, F, narrow) {
	const { A, phone } = F;
	const top = A.y + (phone ? 22 : 34);
	const rh = Math.min(phone ? 50 : 68, (A.h - 70) / N_TOP);
	const bh = Math.max(10, Math.round(rh * 0.34));
	const maxW = narrow ? A.w * (phone ? 0.36 : 0.4) : A.w - (phone ? 120 : 160);
	const max = D.top[0].mentions;
	return D.top.map((g, i) => ({
		x: A.x,
		y: top + i * rh + rh - bh - 4,
		w: (g.mentions / max) * maxW,
		h: bh
	}));
}

// The BGG ranking axis.
export function rankAxis(F) {
	const { A, phone } = F;
	return { x: A.x + A.w * (phone ? 0.56 : 0.6), y0: A.y + 34, y1: A.y + A.h - 8 };
}
export const rankY = (R, rank, rmax) => R.y0 + ((rank - 1) / (rmax - 1)) * (R.y1 - R.y0);

// Gather (hand-off): circles sized by mentions, in a loose row low in the chart area.
export function gatherSpots(D, F) {
	const { A, phone } = F;
	const max = D.top[0].mentions;
	const rMax = phone ? 30 : 46;
	const order = [3, 1, 0, 2, 4]; // biggest in the middle
	const rs = D.top.map((g) => rMax * Math.sqrt(g.mentions / max));
	const gap = phone ? 6 : 14;
	const totalW = order.reduce((s, k) => s + rs[k] * 2, 0) + gap * (N_TOP - 1);
	let x = A.x + (A.w - totalW) / 2;
	const spots = [];
	const cy = A.y + A.h * 0.5;
	order.forEach((k, i) => {
		const r = rs[k];
		spots[k] = { x: x + r, y: cy + (i % 2 ? -r * 0.45 : r * 0.35), r, above: i % 2 === 1 }; // raised ones label above
		x += r * 2 + gap;
	});
	return spots;
}

// One flat layout per phase (all numbers).
export function layoutFor(phase, D, F) {
	const L = {
		z: 0,
		curveO: 1,
		axesO: 1,
		markO: 0,
		k: 0, // 0 bars sit on the curve's rises, 1 bars at their own rects
		barO: 0,
		nameO: 0,
		valO: 0,
		capO: 0,
		rankO: 0,
		rmax: ZOOM_RMAX,
		starLabO: 0,
		clusterLabO: 0,
		lp: 0, // yellow line drawing progress
		gameO: 0,
		gat: 0, // gather 0..1
		gatherLabO: 0
	};
	const wide = barRects(D, F, false);
	const narrow = barRects(D, F, true);
	const setBars = (rects) =>
		rects.forEach((r, i) => {
			L[`bx${i}`] = r.x;
			L[`by${i}`] = r.y;
			L[`bw${i}`] = r.w;
			L[`bh${i}`] = r.h;
		});
	setBars(wide);
	switch (phase) {
		case 0:
			break;
		case 1:
			L.markO = 1;
			break;
		case 'z':
			Object.assign(L, { z: 1, axesO: 0, markO: 0, barO: 1, curveO: 0.55 });
			break;
		case 2:
			Object.assign(L, { z: 1, axesO: 0, curveO: 0, barO: 1, k: 1, nameO: 1, valO: 1, capO: 1 });
			break;
		case 3:
			setBars(narrow);
			Object.assign(L, { z: 1, axesO: 0, curveO: 0, barO: 1, k: 1, nameO: 1, capO: 1, rankO: 1, starLabO: 1 });
			break;
		case 4:
			setBars(narrow);
			Object.assign(L, { z: 1, axesO: 0, curveO: 0, barO: 1, k: 1, nameO: 1, capO: 1, rankO: 1, rmax: OUT_RMAX, clusterLabO: 1 });
			break;
		case 5:
			setBars(narrow);
			Object.assign(L, { z: 1, axesO: 0, curveO: 0, barO: 1, k: 1, nameO: 1, capO: 1, rankO: 1, rmax: OUT_RMAX, clusterLabO: 1, lp: 1, gameO: 1 });
			break;
		case 6:
			setBars(narrow);
			Object.assign(L, { z: 1, axesO: 0, curveO: 0, barO: 0, k: 1, nameO: 0, capO: 0, rankO: 0, rmax: OUT_RMAX, lp: 1, gameO: 1, gat: 1, gatherLabO: 1 });
			break;
		default:
			break;
	}
	return L;
}

// Keyframes between two phases (the zoom sits between 1 and 2, both ways). Long jumps play every
// phase in between, compressed (see RedditGraphic).
export const ORDER = [0, 1, 'z', 2, 3, 4, 5, 6];
export function route(from, to) {
	const a = ORDER.indexOf(from);
	const b = ORDER.indexOf(to);
	if (a === b) return [to];
	const step = b > a ? 1 : -1;
	const out = [];
	for (let i = a + step; step > 0 ? i <= b : i >= b; i += step) out.push(ORDER[i]);
	return out; // every phase in between, so nothing (lines, zoom) runs before what it builds on
}
