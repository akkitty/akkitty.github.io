// The opening as data: a world laid out in px, a starting state, and a list of steps made of
// keyframes. Each keyframe changes a copy of the state. The state at the end of any step is the
// fold of every keyframe up to it, so jumping back or replaying always lands in a clean state.

import { SLOTS } from '#lib/art/Shelf.svelte';
import { ARM_POINT, ASPECT as MEEPLE_ASPECT } from '#lib/art/Meeple.svelte';
import { topPoint } from '#lib/art/Table.svelte';
import { GAMES, FLAT, TEXT, SR, describe } from './script.js';

// ---- world layout (px) ----
export const FLOOR = 640;
export const TABLE = { x: 740, y: 330, w: 320, h: 330 };
export const HAND_SIZE = 270;
const HAND_REST_SHELF = { x: 600, y: -320, rot: -18 };
const HAND_REST_TABLE = { x: 1220, y: -120, rot: -18 };

export const CAM = {
	shelf: { x: -5, y: -5, w: 390, h: 485 },
	shelfWide: { x: -60, y: -10, w: 500, h: 670 },
	table: { x: 700, y: 165, w: 400, h: 495 },
	close: { x: 828, y: 168, w: 144, h: 200 }
};

export const MAIN_AT_SHELF = { x: 70, y: FLOOR, s: 230, rot: 0 };
export const MAIN_FRONT = { x: 190, y: FLOOR, s: 230, rot: 0 };
export const MAIN_AT_HEAD = { x: 900, y: TABLE.y + 16, s: 150, rot: 0 };
export const FRIENDS = {
	left: { color: 'red', x: 742, y: FLOOR + 6, s: 178 },
	right: { color: 'green', x: 1058, y: FLOOR + 6, s: 178 }
};

const PALETTE = ['#4f8a5b', '#c4693d', '#3f6fa8', '#d1a43b', '#8a4f7d', '#5c9b9a', '#b84a4a', '#6d7d3a', '#e07b5f', '#45627a'];

/** Each game's shelf slot (world centre x/y, w, h) and colour. */
export const SHELF = (() => {
	const flatSlots = SLOTS.filter((s) => s.h < s.w);
	const upSlots = SLOTS.filter((s) => s.h >= s.w);
	const flats = GAMES.filter((g) => FLAT.includes(g));
	const ups = GAMES.filter((g) => !FLAT.includes(g));
	const out = {};
	flats.forEach((g, i) => (out[g] = { ...flatSlots[i] }));
	// spread uprights so neighbouring names aren't alphabetical
	ups.forEach((g, i) => (out[g] = { ...upSlots[(i * 5) % upSlots.length] }));
	GAMES.forEach((g, i) => (out[g].color = PALETTE[(i * 3) % PALETTE.length]));
	return out;
})();

const STACK_BOX = { w: 66, h: 20 };
const TABLE_SPOTS = [
	[0.32, 0.24],
	[0.68, 0.24],
	[0.29, 0.56],
	[0.71, 0.56]
];
const CATAN_SPOT = [0.5, 0.86];

function tablePoint(u, v) {
	const p = topPoint(u, v, TABLE.w, TABLE.h);
	return { x: TABLE.x + p.x, y: TABLE.y + p.y };
}
export function tableBox([u, v]) {
	const p = tablePoint(u, v);
	const k = 0.8 + 0.45 * v;
	return { x: p.x, y: p.y, w: 64 * k, h: 34 * k, rot: (u - 0.5) * 8 };
}
export const CATAN_BOX = { ...tableBox(CATAN_SPOT), rot: 0, w: 104, h: 56 };

/** Where a hand of the meeple is, in world px, given the meeple's state. */
export function armPoint(m, side) {
	const w = m.s * MEEPLE_ASPECT;
	const [fx0, fy] = ARM_POINT[m.pose ?? 'carrying'][side];
	const fx = fx0 + (side === 'left' ? 0.06 : -0.06); // rest the boxes a little in from the tips
	const dx = -w / 2 + fx * w;
	const dy = -m.s + fy * m.s;
	const a = ((m.rot ?? 0) * Math.PI) / 180;
	return { x: m.x + dx * Math.cos(a) - dy * Math.sin(a), y: m.y + dx * Math.sin(a) + dy * Math.cos(a) };
}

// Stack order on the arms, bottom first: chosen[0] and [1] end up on top so they are placed first.
const STACK = [
	{ side: 'left', j: 1 },
	{ side: 'right', j: 1 },
	{ side: 'left', j: 0 },
	{ side: 'right', j: 0 }
];
function stackBox(m, i) {
	const { side, j } = STACK[i];
	const p = armPoint(m, side);
	const k = m.s / 230;
	return { x: p.x, y: p.y - (STACK_BOX.h * k) * (j + 0.5) - 4 * k, w: STACK_BOX.w * k, h: STACK_BOX.h * k, rot: m.rot ?? 0 };
}

// ---- state ----
export function initialState() {
	const games = {};
	for (const g of GAMES) {
		const s = SHELF[g];
		games[g] = { x: s.x, y: s.y, w: s.w, h: s.h, rot: 0, where: 'shelf' };
	}
	return {
		cam: { ...CAM.shelf },
		main: { ...MAIN_AT_SHELF, pose: 'standing' },
		hand: { ...HAND_REST_SHELF, pose: 'open' },
		games,
		catan: 'hidden' // 'hidden' | 'glitch'
	};
}

const clone = (s) => structuredClone(s);

function carried(s, chosen) {
	chosen.forEach((g, i) => {
		if (s.games[g].where === 'arms') Object.assign(s.games[g], stackBox(s.main, i));
	});
}

/**
 * Build the steps for the chosen games.
 * A step: { id, beat, sr, speech?, autoNext?, keyframes: [{ ms, durs?, fn(state) }] }
 * - ms: how long the keyframe plays before the next one starts
 * - durs: tween durations per part (cam, main, hand, games); defaults to ms
 */
export function buildSteps(chosen) {
	const steps = [];
	steps.push({
		id: 'pick',
		beat: 1,
		sr: SR.pick,
		speech: { who: 'main', kind: 'thought', text: TEXT.thought },
		keyframes: []
	});

	// beat 2: pluck
	const pluck = [
		{
			ms: 900,
			fn: (s) => {
				s.cam = { ...CAM.shelfWide };
				s.main = { ...MAIN_FRONT, pose: 'carrying' };
			}
		}
	];
	chosen.forEach((g, i) => {
		pluck.push(
			{
				ms: 520,
				fn: (s) => {
					const b = s.games[g];
					Object.assign(s.hand, { x: b.x, y: b.y - b.h / 2 + 6, rot: -14, pose: 'open' });
				}
			},
			{ ms: 160, fn: (s) => (s.hand.pose = 'pinch') },
			{
				ms: 620,
				fn: (s) => {
					s.games[g].where = 'arms';
					const t = stackBox(s.main, i);
					Object.assign(s.games[g], t);
					Object.assign(s.hand, { x: t.x, y: t.y - t.h / 2 + 4, rot: -8 });
				}
			},
			{ ms: 160, fn: (s) => (s.hand.pose = 'open') }
		);
	});
	pluck.push({ ms: 500, fn: (s) => Object.assign(s.hand, HAND_REST_SHELF, { pose: 'open' }) });
	steps.push({ id: 'pluck', beat: 2, sr: SR.pluck(chosen), autoNext: true, keyframes: pluck });

	// beat 3: walk, side to side like a doll
	const hops = 9;
	const walk = [];
	for (let k = 1; k <= hops; k++) {
		const t = k / hops;
		walk.push({
			ms: 270,
			durs: k === 1 ? { cam: hops * 270 + 200 } : {},
			fn: (s) => {
				if (k === 1) {
					s.cam = { ...CAM.table };
					s.hand = { ...HAND_REST_TABLE, pose: 'open' };
				}
				s.main.x = MAIN_FRONT.x + (MAIN_AT_HEAD.x - MAIN_FRONT.x) * t;
				s.main.y = MAIN_FRONT.y + (MAIN_AT_HEAD.y - MAIN_FRONT.y) * t - (k < hops ? 10 : 0);
				s.main.s = MAIN_FRONT.s + (MAIN_AT_HEAD.s - MAIN_FRONT.s) * t;
				s.main.rot = k === hops ? 0 : k % 2 ? 11 : -11;
				carried(s, chosen);
			}
		});
	}
	walk.push({ ms: 250, fn: () => {} });
	steps.push({
		id: 'walk',
		beat: 3,
		sr: SR.walk,
		speech: { who: 'main', kind: 'speech', text: TEXT.arrive },
		keyframes: walk
	});

	// beat 4: the hand puts each game on the table; the meeple describes it
	chosen.forEach((g, i) => {
		const spot = tableBox(TABLE_SPOTS[i]);
		steps.push({
			id: `place-${i}`,
			beat: 4,
			sr: SR.place(g, i),
			speech: { who: 'main', kind: 'speech', text: describe(g), todo: true },
			keyframes: [
				{
					ms: 520,
					fn: (s) => {
						const b = s.games[g];
						Object.assign(s.hand, { x: b.x, y: b.y - b.h / 2 + 3, rot: -10, pose: 'open' });
					}
				},
				{ ms: 160, fn: (s) => (s.hand.pose = 'pinch') },
				{
					ms: 650,
					fn: (s) => {
						s.games[g].where = 'table';
						Object.assign(s.games[g], spot);
						Object.assign(s.hand, { x: spot.x, y: spot.y - spot.h / 2 + 3, rot: -6 });
						if (i === chosen.length - 1) s.main.pose = 'standing';
					}
				},
				{ ms: 160, fn: (s) => (s.hand.pose = 'open') },
				{ ms: 420, fn: (s) => Object.assign(s.hand, HAND_REST_TABLE, { pose: 'open' }) }
			]
		});
	});

	// beat 5
	steps.push({
		id: 'friend',
		beat: 5,
		sr: SR.friend,
		speech: { who: 'right', kind: 'speech', text: TEXT.friend },
		keyframes: []
	});
	steps.push({
		id: 'catan',
		beat: 5,
		sr: SR.catan,
		speech: { who: 'main', kind: 'speech', text: TEXT.catan, spooky: true },
		keyframes: [
			{ ms: 800, fn: () => {} }, // "after a beat"
			{ ms: 300, fn: (s) => (s.catan = 'glitch') }
		]
	});

	// beat 6
	steps.push({
		id: 'final',
		beat: 6,
		sr: SR.final,
		speech: { who: 'main', kind: 'final', text: TEXT.final },
		keyframes: [
			{
				ms: 1300,
				fn: (s) => {
					s.cam = { ...CAM.close };
					s.main.pose = 'distraught';
				}
			}
		]
	});
	return steps;
}

/** State at the end of step `upto` (inclusive). -1 gives the initial state. */
export function stateAfter(steps, upto) {
	let s = initialState();
	for (let i = 0; i <= upto && i < steps.length; i++) {
		for (const kf of steps[i].keyframes) {
			s = clone(s);
			kf.fn(s);
		}
	}
	return s;
}

export { clone };
