// Chapter 2 scene: data prep and one numeric layout per phase. The graphic tweens a flat object of
// numbers from one layout to the next (GSAP) and draws everything from those numbers, so every morph
// (bars build -> share strips -> pair -> zoom out -> lines -> gather) is one interpolation.
//
// Phases (driven by the text boxes, see Reddit.jsx):
//   'pre'  before the chapter: the bars at zero length
//   0 bars   box 1: the five most mentioned games, bars build in
//   1 share  box 2: two strips, all 2,787 games and all mentions; the top 78 games (2.8%) hold 50%
//   2 pair   box 3, first third: bars narrow, BGG overall ranking axis appears, ranks 1 to 12
//   3 out    box 3, second third: the ranking axis zooms out far enough to hold the lowest-ranked top game (Catan, #633 in 2026)
//   4 lines  box 3, last third: yellow lines from each bar to the game's BGG rank
//   5 gather box 4: the five games gather as circles, a hand-off to the gateway chapter

export const N_TOP = 5;
export const ZOOM_RMAX = 12;
// Zoomed-out axis end: linear, from #1 to a round number ~8% past the lowest-ranked top game, so every
// game (Catan included) stays on screen whatever the year's data. Ranks stay linear, so positions are true.
export const outRmax = (top) => Math.ceil((Math.max(...top.map((g) => g.bgg_rank)) * 1.08) / 50) * 50;
export const LINE_DELAYS = [0, 0.2, 0.34, 0.44, 0.5]; // uneven on purpose (Emil: no uniform stagger)
export const ORDER = ['pre', 0, 1, 2, 3, 4, 5];
const MIN_ROW = 46; // a bar row: name (15px) + gap + bar + air

export function prepare(data) {
	const desc = data.mentions; // most mentioned first
	const total = data.meta.total_mentions;
	const n = desc.length;
	const half = data.meta.half_games;
	let topSum = 0;
	for (let i = 0; i < half; i++) topSum += desc[i];
	const top = data.top.slice(0, N_TOP).map((g) => ({ ...g, short: shortName(g.name) }));
	const used = new Set();
	const stars = data.bgg_top.map((g) => {
		let short = shortName(g.name);
		if (used.has(short)) short = g.name.split(':').slice(1).join(':').trim();
		used.add(short);
		return { ...g, short };
	});
	return {
		n,
		total,
		top,
		stars,
		half,
		outRmax: outRmax(top),
		gameShare: half / n, // 0.028
		mentionShare: topSum / total // 0.502
	};
}

function shortName(name) {
	return name.split(':')[0].trim();
}

// Frame: the 1/2/3 row on top, then the chart area. The graphic is the right-hand column on desktop
// and the whole screen on phones (chart in the top ~54%, the text box shows below it).
export function frame(W, H) {
	const phone = W < 640;
	if (phone) {
		const rowTop = 16;
		const y = rowTop + 38 + 26;
		const bottom = Math.round(H * 0.54);
		const A = { x: 16, y, w: W - 32, h: bottom - y - 22 };
		return { phone, W, H, rowTop, A, big: 30, source: A.y + A.h + 8 };
	}
	const rowTop = Math.round(H * 0.1);
	const y = rowTop + 52 + 40;
	const A = { x: 0, y, w: W - 8, h: Math.round(H * 0.86) - y - 24 };
	return { phone, W, H, rowTop, A, big: H < 820 ? 38 : 46, source: A.y + A.h + 22 };
}

// The bar chart rows inside a band (top, h); wide (values beside) or narrow (pair).
export function barRects(D, F, { narrow = false, top, h }) {
	const { A, phone } = F;
	const rh = Math.min(phone ? 50 : 68, h / N_TOP);
	const bh = Math.max(10, Math.round(rh * 0.34));
	const maxW = narrow ? A.w * (phone ? 0.36 : 0.4) : A.w - (phone ? 120 : 170);
	const max = D.top[0].mentions;
	return D.top.map((g, i) => ({
		x: A.x,
		y: top + i * rh + rh - bh - 4,
		w: (g.mentions / max) * maxW,
		h: bh
	}));
}

// The share strips (phase 1): figure, strip of all games, (yellow wedge), strip of all mentions, figure.
// The labels sit outside the pair so the wedge between the strips never runs under text.
export function strips(F, y) {
	const { phone } = F;
	const labelH = F.big + (phone ? 12 : 14);
	const stripH = phone ? 12 : 16;
	const gap = phone ? 34 : stripGap(F);
	const r0 = { labelY: y, y: y + labelH };
	const s1 = r0.y + stripH + gap;
	const r1 = { y: s1, labelY: s1 + stripH + 8 };
	return { stripH, block: r1.labelY + labelH - y, rows: [r0, r1] };
}

function stripGap(F) {
	return F.H < 820 ? 36 : 46;
}

// The BGG ranking axis.
export function rankAxis(F) {
	const { A, phone } = F;
	return { x: A.x + A.w * (phone ? 0.56 : 0.6), y0: A.y + 34, y1: A.y + A.h - 8 };
}
export const rankY = (R, rank, rmax) => R.y0 + ((rank - 1) / (rmax - 1)) * (R.y1 - R.y0);

// Gather (hand-off): circles sized by mentions, in a loose row in the chart area.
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
	const cy = A.y + A.h * 0.45;
	order.forEach((k, i) => {
		const r = rs[k];
		spots[k] = { x: x + r, y: cy + (i % 2 ? -r * 0.45 : r * 0.35), r, above: i % 2 === 1 }; // raised ones label above
		x += r * 2 + gap;
	});
	return spots;
}

// One flat layout per phase (all numbers).
export function layoutFor(phase, D, F) {
	const { A, phone } = F;
	const barTop = A.y + (phone ? 22 : 30);
	const full = { top: barTop, h: A.h - 70 };
	const S = strips(F, A.y);
	const below = { top: A.y + S.block + (phone ? 22 : 34), h: A.h - S.block - 80 };
	const L = {
		barO: 1,
		nameO: 1,
		valO: 1,
		capO: 1,
		stripO: 0,
		stripY: A.y + 24,
		stripFill: 0,
		rankO: 0,
		rmax: ZOOM_RMAX,
		starLabO: 0,
		clusterLabO: 0,
		lp: 0, // yellow line drawing progress
		gameO: 0,
		gat: 0, // gather 0..1
		gatherLabO: 0
	};
	const setBars = (rects, grow = 1) =>
		rects.forEach((r, i) => {
			L[`bx${i}`] = r.x;
			L[`by${i}`] = r.y;
			L[`bw${i}`] = r.w * grow;
			L[`bh${i}`] = r.h;
		});
	const narrow = barRects(D, F, { narrow: true, ...full });
	setBars(barRects(D, F, full));
	switch (phase) {
		case 'pre':
			setBars(barRects(D, F, full), 0);
			Object.assign(L, { nameO: 0, valO: 0, capO: 0 });
			break;
		case 0:
			break;
		case 1:
		{
			// The bars move down under the strips where each row still fits its name; otherwise (phones,
			// short screens) the strips stand alone, centred in the chart area.
			const alone = phone || below.h / N_TOP < MIN_ROW;
			Object.assign(L, { stripO: 1, stripY: alone ? A.y + Math.max(0, (A.h - S.block) / 2 - 16) : A.y, stripFill: 1 });
			if (alone) Object.assign(L, { barO: 0, nameO: 0, valO: 0, capO: 0 });
			else setBars(barRects(D, F, below));
			break;
		}
		case 2:
			setBars(narrow);
			Object.assign(L, { valO: 0, rankO: 1, starLabO: 1 });
			break;
		case 3:
			setBars(narrow);
			Object.assign(L, { valO: 0, rankO: 1, rmax: D.outRmax, clusterLabO: 1 });
			break;
		case 4:
			setBars(narrow);
			Object.assign(L, { valO: 0, rankO: 1, rmax: D.outRmax, clusterLabO: 1, lp: 1, gameO: 1 });
			break;
		case 5:
			setBars(narrow);
			Object.assign(L, { barO: 0, nameO: 0, valO: 0, capO: 0, rmax: D.outRmax, lp: 1, gameO: 1, gat: 1, gatherLabO: 1 });
			break;
		default:
			break;
	}
	return L;
}

// Keyframes between two phases: every phase in between plays (compressed on long jumps, see
// RedditGraphic), so nothing (lines, zoom) runs before what it builds on.
export function route(from, to) {
	const a = ORDER.indexOf(from);
	const b = ORDER.indexOf(to);
	if (a === b) return [to];
	const step = b > a ? 1 : -1;
	const out = [];
	for (let i = a + step; step > 0 ? i <= b : i >= b; i += step) out.push(ORDER[i]);
	return out;
}
