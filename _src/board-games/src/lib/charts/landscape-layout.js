// Layout for section 3, the bubble map ("If not catan, then what?").
// D3 does the math (force simulation); Landscape.svelte draws.
import {
	forceSimulation,
	forceCollide,
	forceManyBody
} from 'd3-force';
import { scaleSqrt } from 'd3-scale';

/**
 * The 9 themes (storyboard, section 3). Colours are the user's; exact shades are Claude's.
 * War (bright red) and fantasy (dark wine red) differ mostly in lightness so they stay apart.
 * Horror is near-black and sits on a light page background.
 */
export const THEMES = {
	party: { label: 'Party', color: 'url(#lsc-rainbow)', swatch: 'linear-gradient(135deg,#e8453c,#f2a93b,#f3d23c,#4caf50,#2f7fd8,#8e44ad)' },
	art: { label: 'Art', color: '#ec6fa9' },
	economic: { label: 'Economic', color: '#f28a1e' },
	history: { label: 'History', color: '#f2c12e' },
	war: { label: 'War', color: '#e3342f' },
	scifi: { label: 'Sci-fi', color: '#1f3c88' },
	horror: { label: 'Horror', color: '#151515' },
	fantasy: { label: 'Fantasy', color: '#7b1838' },
	nature: { label: 'Nature', color: '#3b9a4c' }
};
for (const t of Object.values(THEMES)) t.swatch ??= t.color;

/** Rainbow stops for the party fill. */
export const RAINBOW = ['#e8453c', '#f2a93b', '#f3d23c', '#4caf50', '#2f7fd8', '#8e44ad'];

/**
 * Circle order (storyboard): party in the centre, the other 8 around it, chosen so themes that
 * often share a game sit side by side.
 */
export const RING = ['art', 'economic', 'history', 'war', 'scifi', 'horror', 'fantasy', 'nature'];

/** Pull strengths: towards main_theme strongly, sub_theme weakly. */
const PULL_MAIN = 0.06;
const PULL_SUB = 0.03;

/** Where each theme's invisible anchor sits, for a width x height box. */
export function anchorPoints(width, height) {
	const cx = width / 2;
	const cy = height / 2;
	const rx = width * (width < 560 ? 0.3 : 0.33);
	const ry = height * 0.33;
	/** @type {Record<string, {x:number,y:number}>} */
	const pts = { party: { x: cx, y: cy } };
	RING.forEach((t, i) => {
		const a = -Math.PI / 2 + (i / RING.length) * Math.PI * 2;
		pts[t] = { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) };
	});
	return pts;
}

/** Radius scale: area proportional to number of user ratings, sized so the bubbles fill ~half the ellipse. */
export function radiusScale(games, width, height) {
	const total = games.reduce((s, g) => s + g.num_user_ratings, 0);
	const area = Math.PI * (width * 0.46) * (height * 0.46) * 0.55;
	const k = Math.sqrt(area / (Math.PI * total));
	const max = Math.max(...games.map((g) => g.num_user_ratings));
	return scaleSqrt().domain([0, max]).range([0, k * Math.sqrt(max)]);
}

/** Custom force: pull each node to its main and sub theme anchors, plus a slow "breathing" wobble. */
function themePull(anchors) {
	/** @type {any[]} */
	let nodes = [];
	let t = 0;
	let breathe = 0;
	function force(alpha) {
		t += 1;
		for (const n of nodes) {
			const m = anchors[n.main_theme];
			const s = anchors[n.sub_theme] ?? m;
			let tx = m.x * PULL_MAIN + s.x * PULL_SUB;
			let ty = m.y * PULL_MAIN + s.y * PULL_SUB;
			const w = PULL_MAIN + PULL_SUB;
			tx /= w;
			ty /= w;
			if (breathe) {
				tx += Math.cos(t * 0.012 + n.phase) * breathe;
				ty += Math.sin(t * 0.009 + n.phase * 1.7) * breathe;
			}
			n.vx += (tx - n.x) * w * alpha;
			n.vy += (ty - n.y) * w * alpha;
		}
	}
	force.initialize = (/** @type {any[]} */ n) => (nodes = n);
	force.breathe = (/** @type {number} */ b) => ((breathe = b), force);
	return force;
}

/**
 * Build the node list and the simulation (not started).
 * @param {any[]} games
 * @param {number} width
 * @param {number} height
 */
export function createLayout(games, width, height) {
	const anchors = anchorPoints(width, height);
	const r = radiusScale(games, width, height);
	// Deterministic pseudo-random start so the layout is the same each load.
	let seed = 7;
	const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
	const nodes = games.map((g) => {
		const a = anchors[g.main_theme];
		const node = {
			...g,
			r: r(g.num_user_ratings),
			x: a.x + (rand() - 0.5) * 40,
			y: a.y + (rand() - 0.5) * 40,
			phase: rand() * Math.PI * 2,
			vx: 0,
			vy: 0
		};
		if (g.is_anchor) {
			node.fx = a.x;
			node.fy = a.y;
		}
		return node;
	});
	const pull = themePull(anchors);
	const sim = forceSimulation(nodes)
		.force('theme', pull)
		.force('charge', forceManyBody().strength((d) => -d.r * 0.35).distanceMax(width * 0.25))
		.force('collide', forceCollide((d) => d.r + 1.2).strength(0.9).iterations(2))
		.velocityDecay(0.35)
		.stop();
	return { nodes, sim, anchors, pull, r };
}
