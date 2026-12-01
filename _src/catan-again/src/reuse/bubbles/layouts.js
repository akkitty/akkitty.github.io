// Bubble map lab: four layouts for the same 200 games, for the user to choose from (dev only).
// Every layout works in abstract units first (largest bubble r = 50), is shaped to the stage's aspect
// ratio, and is then scaled uniformly to fill the stage. Filling the stage's shape before scaling is
// what removes the empty bands on wide screens. Sizes stay honest: area ∝ number of ratings, one scale.
import { forceSimulation, forceCollide } from 'd3-force';
import { RING } from '../landscape-layout.js';

const R_MAX = 50;
const PAD = 1.4; // gap between bubbles, abstract units

/** Area of a superellipse |x/a|^n + |y/b|^n = 1 is k(n)·a·b. */
const SUPER_K = { 2: Math.PI, 3: 3.533, 4: 3.708, 6: 3.855, 8: 3.9 };

const aspect0 = (W, H) => W / H;

/** Deterministic random, so a layout is the same on every load. */
function rng(seed = 7) {
	let s = seed;
	return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// Size scale: r ∝ ratings^POW. 0.5 = area ∝ ratings (the default); a layout call can pass { pow } for a
// steeper scale (the intro map: bigger hits, no longer area-proportional). Set per layout call.
let POW = 0.5;
function radii(games) {
	const max = Math.max(...games.map((g) => g.num_user_ratings));
	return games.map((g) => R_MAX * (g.num_user_ratings / max) ** POW);
}

/** Keep nodes inside a superellipse of semi-axes ax, ay (each node's own radius inside it). */
function superBox(ax, ay, n, strength = 0.6, gravity = 0.004) {
	/** @type {any[]} */ let nodes = [];
	function force(alpha) {
		for (const d of nodes) {
			const a = Math.max(1, ax - d.r);
			const b = Math.max(1, ay - d.r);
			const u = Math.abs(d.x) / a;
			const v = Math.abs(d.y) / b;
			const p = u ** n + v ** n;
			if (p > 1) {
				const f = p ** (-1 / n);
				d.vx += (d.x * f - d.x) * strength * alpha * 4;
				d.vy += (d.y * f - d.y) * strength * alpha * 4;
			}
			// a whisper of gravity so the mass stays compact (no holes in the middle)
			d.vx -= d.x * gravity * alpha;
			d.vy -= d.y * gravity * alpha;
		}
	}
	force.initialize = (/** @type {any[]} */ n) => (nodes = n);
	return force;
}

/** Pull towards a target point per node (main theme strongly, sub theme a little). */
function pullTo(/** @type {(d:any)=>{x:number,y:number}} */ target, k = 0.06) {
	/** @type {any[]} */ let nodes = [];
	function force(alpha) {
		for (const d of nodes) {
			const t = target(d);
			d.vx += (t.x - d.x) * k * alpha;
			d.vy += (t.y - d.y) * k * alpha;
		}
	}
	force.initialize = (/** @type {any[]} */ n) => (nodes = n);
	return force;
}

/** Semi-axes for a superellipse of the stage's aspect that holds `area` at `density`. */
function axesFor(area, aspect, n, density) {
	const ab = area / (density * SUPER_K[n]);
	const ay = Math.sqrt(ab / aspect);
	return { ax: ay * aspect, ay };
}

/** Anchor points: party in the middle, the other 8 on a ring (order: RING, neighbours share games). */
function ringAnchors(ax, ay, f = 0.6) {
	/** @type {Record<string, {x:number,y:number}>} */
	const pts = { party: { x: 0, y: 0 } };
	RING.forEach((t, i) => {
		const a = -Math.PI / 2 + (i / RING.length) * Math.PI * 2;
		pts[t] = { x: Math.cos(a) * ax * f, y: Math.sin(a) * ay * f };
	});
	return pts;
}

function bounds(nodes) {
	let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
	for (const d of nodes) {
		x0 = Math.min(x0, d.x - d.r);
		x1 = Math.max(x1, d.x + d.r);
		y0 = Math.min(y0, d.y - d.r);
		y1 = Math.max(y1, d.y + d.r);
	}
	return { w: x1 - x0, h: y1 - y0 };
}

/**
 * Anchor points for a wide stage: a 3 × 3 grid (party in the middle), or on very wide screens two
 * staggered rows of 5 and 4. Neighbouring cells hold themes that share games.
 * Returns null when the stage is not wide enough (the ring is better there).
 */
const GRID_3 = [
	['nature', 'art', 'economic'],
	['fantasy', 'party', 'history'],
	['horror', 'scifi', 'war']
];
const GRID_54 = [
	['art', 'nature', 'fantasy', 'horror', 'scifi'],
	['economic', 'party', 'history', 'war']
];
function gridAnchors(aspect, ax, ay, f = 0.7) {
	if (aspect < 1.3) return null;
	const grid = aspect >= 2.2 ? GRID_54 : GRID_3;
	const cols = grid[0].length;
	/** @type {Record<string, {x:number,y:number}>} */
	const pts = {};
	grid.forEach((row, j) => {
		row.forEach((t, c) => {
			const x = ((c + (cols - row.length) / 2 + 0.5) / cols) * 2 - 1;
			const y = ((j + 0.5) / grid.length) * 2 - 1;
			pts[t] = { x: x * ax * f, y: y * ay * f };
		});
	});
	return pts;
}

/** Scale and centre everything (nodes, labels, anchors) to fill W × H inside margins. */
function fit(nodes, labels, W, H, m) {
	let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
	for (const d of nodes) {
		x0 = Math.min(x0, d.x - d.r);
		x1 = Math.max(x1, d.x + d.r);
		y0 = Math.min(y0, d.y - d.r);
		y1 = Math.max(y1, d.y + d.r);
	}
	const s = Math.min((W - m.l - m.r) / (x1 - x0), (H - m.t - m.b) / (y1 - y0));
	const cx = (x0 + x1) / 2;
	const cy = (y0 + y1) / 2;
	const ox = m.l + (W - m.l - m.r) / 2;
	const oy = m.t + (H - m.t - m.b) / 2;
	const tx = (/** @type {number} */ x) => ox + (x - cx) * s;
	const ty = (/** @type {number} */ y) => oy + (y - cy) * s;
	for (const d of nodes) {
		d.x = tx(d.x);
		d.y = ty(d.y);
		d.r *= s;
	}
	for (const l of labels) {
		l.x = tx(l.x);
		l.y = ty(l.y);
		if (l.w != null) l.w *= s;
		if (l.h != null) l.h *= s;
	}
	return { s, tx, ty };
}

function makeNodes(games, anchorOf, rand) {
	const rs = radii(games);
	return games.map((g, i) => {
		const a = anchorOf(g);
		return {
			...g,
			r: rs[i],
			x: a.x + (rand() - 0.5) * 60,
			y: a.y + (rand() - 0.5) * 60,
			vx: 0,
			vy: 0,
			phase: rand()
		};
	});
}

/**
 * A. Continent: the islands of B pushed into one another until they merge into one mass shaped
 * like the stage; themes stay as regions and blend only at their borders, like countries on a map.
 */
export function continent(games, W, H, { live = false, pow = 0.5 } = {}) {
	POW = pow;
	const { nodes } = islands(games, W, H, { merge: true });
	const m = { l: 16, r: 16, t: 16, b: 16 };
	// Let the overlapping islands settle: each bubble keeps to its spot in its island, collisions
	// push the borders into one another.
	for (const d of nodes) {
		d.tx = d.x;
		d.ty = d.y;
		d.vx = d.vy = 0;
	}
	const sim = forceSimulation(nodes)
		.force('home', pullTo((d) => ({ x: d.tx, y: d.ty * 0.96 }), 0.1))
		.force('collide', forceCollide((d) => d.r + PAD).strength(0.9).iterations(3))
		.velocityDecay(0.3)
		.stop();
	for (let i = 0; i < 300; i++) sim.tick();
	const f = fit(nodes, [], W, H, m);
	if (live) {
		// Keep the simulation alive in stage pixels (magnetic): every bubble is tied to its settled spot.
		for (const d of nodes) {
			d.hx = d.x;
			d.hy = d.y;
			d.vx = d.vy = 0;
		}
		sim.force('home', pullTo((d) => ({ x: d.hx, y: d.hy }), 0.05)).force(
			'collide',
			forceCollide((d) => d.r + PAD * f.s).strength(0.9).iterations(2)
		);
	}
	return { nodes, labels: [], sim: live ? sim : null, scale: f.s };
}

/**
 * B. Islands: each theme packed into its own tight island, islands arranged to fill the stage,
 * each named on the map (so the legend can go).
 */
export function islands(games, W, H, { merge = false, pow } = {}) {
	if (pow != null) POW = pow;
	else if (!merge) POW = 0.5;
	const rand = rng(11);
	const themes = ['party', ...RING];
	const rs = radii(games);
	/** @type {any[]} */ const all = [];
	const isl = themes.map((t) => {
		const list = games
			.map((g, i) => ({ ...g, r: rs[i] }))
			.filter((g) => g.main_theme === t)
			.sort((a, b) => b.r - a.r);
		// spiral start, then pack around the centre
		list.forEach((d, i) => {
			const a = i * 2.4;
			const rr = 8 * Math.sqrt(i + 1) * 3;
			Object.assign(d, { x: Math.cos(a) * rr, y: Math.sin(a) * rr, vx: 0, vy: 0, phase: rand() });
		});
		const sim = forceSimulation(list)
			.force('c', pullTo(() => ({ x: 0, y: 0 }), 0.09))
			.force('collide', forceCollide((d) => d.r + PAD).strength(1).iterations(3))
			.velocityDecay(0.3)
			.stop();
		for (let i = 0; i < 300; i++) sim.tick();
		// recentre on the bubbles' own extent
		let cx = 0, cy = 0, w = 0;
		for (const d of list) {
			const a = d.r * d.r;
			cx += d.x * a;
			cy += d.y * a;
			w += a;
		}
		cx /= w;
		cy /= w;
		let R = 0;
		for (const d of list) {
			d.x -= cx;
			d.y -= cy;
			R = Math.max(R, Math.hypot(d.x, d.y) + d.r);
		}
		all.push(...list);
		return { theme: t, list, R, x: 0, y: 0, vx: 0, vy: 0, r: R };
	});
	// room between islands for the name; merged (continent), the islands overlap instead
	const GAP = merge ? -0.4 * Math.max(...isl.map((i) => i.R)) : aspect0(W, H) < 1.1 ? 40 : 30;
	// Islands on a staggered grid shaped to the stage (5 + 4 on a wide screen, 3 × 3 on a phone),
	// in an order that keeps themes that share games side by side; then pulled together.
	const aspect = W / H;
	const order = aspect > 1.7 ? GRID_54.flat() : ['nature', 'art', 'economic', 'history', 'fantasy', 'party', 'war', 'horror', 'scifi'];
	const cols = aspect > 1.7 ? 5 : aspect > 1.1 ? 4 : 2;
	const rows = Math.ceil(isl.length / cols);
	const Rm = Math.max(...isl.map((i) => i.R));
	const cell = 2 * Rm + GAP;
	const byTheme = Object.fromEntries(isl.map((i) => [i.theme, i]));
	/** @type {Record<string, {x:number,y:number}>} */
	const home = {};
	let k = 0;
	if (cols === 2) {
		// phone: two columns in a zigzag, a little more room between rows for the names
		for (let j = 0; k < isl.length; j++) {
			const n = Math.min(2, isl.length - k);
			for (let c = 0; c < n; c++, k++) {
				const t = order[k];
				const x = n === 1 ? 0 : (c - 0.5) * cell * 0.92 + (j % 2 ? 0.12 : -0.12) * cell;
				home[t] = { x, y: (j - (rows - 1) / 2) * cell * 0.96 };
				Object.assign(byTheme[t], home[t]);
			}
		}
	} else {
		for (let j = 0; j < rows; j++) {
			const n = Math.min(cols - (rows > 1 && j % 2 === 1 && cols * rows > isl.length ? 1 : 0), isl.length - k);
			for (let c = 0; c < n; c++, k++) {
				const t = order[k];
				home[t] = { x: (c - (n - 1) / 2) * cell * 0.98, y: (j - (rows - 1) / 2) * cell * 0.84 };
				Object.assign(byTheme[t], home[t]);
			}
		}
	}
	const sim = forceSimulation(isl)
		.force('pull', pullTo((d) => ({ x: home[d.theme].x * 0.85, y: home[d.theme].y * 0.85 }), 0.08))
		.force('collide', forceCollide((d) => d.R + GAP / 2).strength(merge ? 0.6 : 1).iterations(4))
		.velocityDecay(0.35)
		.stop();
	for (let i = 0; i < 400; i++) sim.tick();
	for (const i of isl) for (const d of i.list) {
		d.lx = d.x; // position inside its island
		d.ly = d.y;
		d.x += i.x;
		d.y += i.y;
		d.island = i.theme;
	}
	// Each name sits just above its island, centred.
	const labels = isl.map((i) => ({ theme: i.theme, x: i.x, y: i.y - i.R - 4, cx: i.x, cy: i.y, R: i.R }));
	if (merge) return { nodes: all, labels: [], sim: null, scale: 1 };
	const m = { l: 16, r: 16, t: 40, b: 12 };
	const f = fit(all, labels, W, H, m);
	for (const l of labels) l.R *= f.s;
	return { nodes: all, labels, sim: null, scale: f.s };
}

/**
 * D. Band: the themes stand side by side as columns across the whole width (rows on a phone), like a
 * skyline or a bookshelf; each column named underneath.
 */
export function band(games, W, H, { live = false, pow = 0.5 } = {}) {
	POW = pow;
	const rand = rng(5);
	const vertical = W < 560; // on a phone the band turns: themes become rows
	// only the themes present (the intro's theme filter can pass a subset)
	const present = new Set(games.map((g) => g.main_theme));
	const order = ['nature', 'fantasy', 'horror', 'scifi', 'party', 'war', 'history', 'economic', 'art'].filter((t) =>
		present.has(t)
	);
	const rs = radii(games);
	const areaOf = {};
	games.forEach((g, i) => (areaOf[g.main_theme] = (areaOf[g.main_theme] ?? 0) + Math.PI * (rs[i] + PAD) ** 2));
	const total = Object.values(areaOf).reduce((a, b) => a + b, 0);
	const DENS = 0.78;
	// Band of the stage's aspect (minus room for names) holding everything at DENS.
	const labelRoom = vertical ? 0 : 30;
	const aspect = vertical ? W / H : W / Math.max(200, H - labelRoom);
	const bh = Math.sqrt(total / DENS / aspect);
	const bw = bh * aspect;
	// Column (or row) extents proportional to each theme's area.
	const span = vertical ? bh : bw;
	let acc = -span / 2;
	/** @type {Record<string, {c:number, w:number}>} */
	const col = {};
	for (const t of order) {
		const w = (areaOf[t] / total) * span;
		col[t] = { c: acc + w / 2, w };
		acc += w;
	}
	const nodes = makeNodes(
		games,
		(g) => (vertical ? { x: 0, y: col[g.main_theme].c } : { x: col[g.main_theme].c, y: 0 }),
		rand
	);
	// Each column settles like a shelf: the big games sink, the small ones rise.
	const sink = (d) => (d.r / R_MAX - 0.45) * (vertical ? bw : bh) * 0.5;
	const along = (d) =>
		vertical ? { x: sink(d), y: col[d.main_theme].c } : { x: col[d.main_theme].c, y: sink(d) };
	const sim = forceSimulation(nodes)
		.force('col', pullTo(along, vertical ? 0.3 : 0.2))
		.force('collide', forceCollide((d) => d.r + PAD).strength(0.95).iterations(3))
		.force('box', superBox(bw / 2, bh / 2, 8, 0.7))
		.velocityDecay(0.3)
		.stop();
	for (let i = 0; i < 560; i++) sim.tick();
	const labels = order.map((t) =>
		vertical
			? { theme: t, x: -bw / 2, y: col[t].c, w: 0, h: col[t].w }
			: { theme: t, x: col[t].c, y: bh / 2, w: col[t].w, h: 0 }
	);
	const m = vertical ? { l: 16, r: 16, t: 12, b: 12 } : { l: 16, r: 16, t: 12, b: 12 + labelRoom };
	const f = fit(nodes, labels, W, H, m);
	if (!vertical) {
		const bottom = Math.max(...nodes.map((d) => d.y + d.r));
		for (const l of labels) l.y = bottom + 8;
	} else {
		// On a phone the name sits at the top-left of its row, over the bubbles on a paper tab.
		for (const l of labels) {
			const row = nodes.filter((d) => d.main_theme === l.theme);
			l.x = 16;
			l.y = Math.min(...row.map((d) => d.y - d.r * 0.3));
		}
	}
	if (live) {
		// E: keep the simulation alive in stage pixels, every bubble tied to its settled spot (as C).
		for (const d of nodes) {
			d.hx = d.x;
			d.hy = d.y;
			d.vx = d.vy = 0;
		}
		sim.force('col', null)
			.force('box', null)
			.force('home', pullTo((d) => ({ x: d.hx, y: d.hy }), 0.05))
			.force('collide', forceCollide((d) => d.r + PAD * f.s).strength(0.9).iterations(2));
	}
	return { nodes, labels, sim: live ? sim : null, scale: f.s, vertical, col };
}

export const LAYOUTS = {
	continent,
	islands,
	band,
	magnetic: (g, W, H) => continent(g, W, H, { live: true }),
	magband: (g, W, H) => band(g, W, H, { live: true })
};
