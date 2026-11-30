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

/**
 * Small fixed nudges (fractions of width, height) so the 8 clusters don't sit on a perfect ellipse.
 * Claude's choice, for a looser, hand-placed look.
 */
const NUDGE = {
	art: [0.02, 0.03],
	economic: [0.03, -0.04],
	history: [-0.01, 0.05],
	war: [0.04, 0.02],
	scifi: [-0.02, -0.03],
	horror: [-0.04, 0.03],
	fantasy: [0.01, -0.05],
	nature: [-0.03, 0.02]
};

/** Where each theme's invisible anchor sits, for a width x height stage. */
export function anchorPoints(width, height) {
	const cx = width / 2;
	const cy = height / 2;
	const narrow = width < 560;
	// Wide screens spread the ring across the width; phones stack it in a tall oval.
	const rx = width * (narrow ? 0.3 : 0.4);
	const ry = height * (narrow ? 0.35 : 0.33);
	/** @type {Record<string, {x:number,y:number}>} */
	const pts = { party: { x: cx, y: cy } };
	RING.forEach((t, i) => {
		const a = -Math.PI / 2 + (i / RING.length) * Math.PI * 2;
		const [nx, ny] = NUDGE[t] ?? [0, 0];
		pts[t] = {
			x: cx + rx * Math.cos(a) + nx * width * (narrow ? 0.5 : 1),
			y: cy + ry * Math.sin(a) + ny * height * (narrow ? 0.5 : 1)
		};
	});
	return pts;
}

/**
 * Radius scale: area proportional to number of user ratings. The bubbles together cover FILL of the
 * stage's central oval, so the map looks equally full at any screen size.
 */
export function radiusScale(games, width, height) {
	const FILL = width < 560 ? 0.7 : 0.56;
	const total = games.reduce((s, g) => s + g.num_user_ratings, 0);
	const area = Math.PI * (width * 0.47) * (height * 0.46) * FILL;
	const k = Math.sqrt(area / (Math.PI * total));
	const max = Math.max(...games.map((g) => g.num_user_ratings));
	return scaleSqrt().domain([0, max]).range([0, k * Math.sqrt(max)]);
}

/** Soft walls: nudge bubbles back when they drift past the stage edge (they may still poke over). */
function softBounds(width, height, pad) {
	/** @type {any[]} */
	let nodes = [];
	function force(alpha) {
		for (const n of nodes) {
			const l = pad + n.r * 0.5;
			if (n.x < l) n.vx += (l - n.x) * 0.08 * alpha;
			else if (n.x > width - l) n.vx += (width - l - n.x) * 0.08 * alpha;
			const t = pad + n.r;
			if (n.y < t) n.vy += (t - n.y) * 0.12 * alpha;
			else if (n.y > height - t) n.vy += (height - t - n.y) * 0.12 * alpha;
		}
	}
	force.initialize = (/** @type {any[]} */ n) => (nodes = n);
	return force;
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
		.force('bounds', softBounds(width, height, Math.min(width, height) * 0.04))
		.velocityDecay(0.35)
		.stop();
	return { nodes, sim, anchors, pull, r };
}
