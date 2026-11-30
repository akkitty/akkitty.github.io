// Radar (triangle) chart geometry for comparing a game with the gateway game at a glance: complexity,
// playtime and player count. Pure JS, no Svelte or React: the draft page (RadarChart.svelte) and the React
// site draw their own SVG from these numbers.
//
//   import { radarShape, radarGrid, RADAR_AXES } from './radar.js';
//   const shape = radarShape(gameRow, { size: 200 });  // { points: 'x,y x,y x,y', vertices: [...] }
//
// A game row is a row of static/data/flowchart-top500.json (weight, playtime.pub, max_players, ...).
// The gateway game's own row is in the same file (games.find((g) => g.bgg_id === gateway.id)).
//
// Every scale below is Claude's choice, for the user to vet.

/** Where the scale starts (the centre is drawn at this fraction of the radius, so small values still show). */
export const INNER = 0.12;

/**
 * The three axes, clockwise from the top. Each maps a game to a value and the value to 0..1 along the axis.
 * - Complexity: BGG weight, 1 to 5, linear.
 * - Playtime: the publisher's time (the time on the box), log scale from 10 to 240 minutes; longer games sit
 *   at the edge. Log because 15 vs 30 minutes matters as much as 60 vs 120.
 * - Players: the most players the game supports, 1 to 8; more than 8 sits at the edge.
 */
export const RADAR_AXES = [
	{
		key: 'complexity',
		label: 'Complexity',
		value: (g) => g.weight,
		scale: (v) => clamp01((v - 1) / 4),
		format: (v) => `weight ${v.toFixed(1)} / 5`,
		ends: ['1', '5']
	},
	{
		key: 'playtime',
		label: 'Playtime',
		value: (g) => g.playtime?.pub ?? g.playtime?.com_max ?? g.playtime?.com_min,
		scale: (v) => clamp01(Math.log(Math.max(v, 10) / 10) / Math.log(240 / 10)),
		format: (v) => `${v} min on the box`,
		ends: ['10 min', '4 h+']
	},
	{
		key: 'players',
		label: 'Players',
		value: (g) => g.max_players,
		scale: (v) => clamp01((Math.min(v, 8) - 1) / 7),
		format: (v) => `up to ${v} player${v === 1 ? '' : 's'}`,
		ends: ['1', '8+']
	}
];

function clamp01(x) {
	return Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0;
}

/** Angle of axis i (radians), starting at the top and going clockwise. */
const angle = (i, n) => -Math.PI / 2 + (2 * Math.PI * i) / n;

/** A point at fraction t (0..1 of the scale) along axis i, in a square of `size` px with `pad` px margin. */
export function axisPoint(i, t, { size = 200, pad = 36 } = {}) {
	const r = size / 2 - pad;
	const c = size / 2;
	const d = r * (INNER + (1 - INNER) * t);
	const a = angle(i, RADAR_AXES.length);
	return { x: c + d * Math.cos(a), y: c + d * Math.sin(a) };
}

const fmt = (p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`;

/**
 * The game's triangle: `points` for an SVG <polygon>, and one vertex per axis with its raw value, its 0..1
 * position and a readable text (for tooltips and screen readers).
 */
export function radarShape(game, opts = {}) {
	const vertices = RADAR_AXES.map((ax, i) => {
		const raw = ax.value(game);
		const t = ax.scale(raw);
		return { key: ax.key, label: ax.label, raw, t, text: `${ax.label}: ${ax.format(raw)}`, ...axisPoint(i, t, opts) };
	});
	return { points: vertices.map(fmt).join(' '), vertices };
}

/** Background grid: rings at the given fractions, the axis spokes, and where each axis label goes. */
export function radarGrid(opts = {}, rings = [1 / 3, 2 / 3, 1]) {
	const n = RADAR_AXES.length;
	return {
		rings: rings.map((t) => RADAR_AXES.map((_, i) => fmt(axisPoint(i, t, opts))).join(' ')),
		spokes: RADAR_AXES.map((ax, i) => ({ key: ax.key, from: axisPoint(i, 0, opts), to: axisPoint(i, 1, opts) })),
		labels: RADAR_AXES.map((ax, i) => {
			const a = angle(i, n);
			const p = axisPoint(i, 1, opts);
			const off = 14;
			return {
				key: ax.key,
				label: ax.label,
				ends: ax.ends,
				x: p.x + off * Math.cos(a),
				y: p.y + off * Math.sin(a),
				anchor: Math.abs(Math.cos(a)) < 0.2 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end'
			};
		})
	};
}

/** One sentence describing the game's shape against the reference game, for the chart's accessible name. */
export function radarSummary(game, reference) {
	const parts = RADAR_AXES.map((ax) => {
		const a = ax.value(game);
		const b = reference ? ax.value(reference) : null;
		return b == null ? ax.format(a) : `${ax.format(a)} (${reference.name}: ${ax.format(b)})`;
	});
	return `${game.name}: ${parts.join('; ')}.`;
}
