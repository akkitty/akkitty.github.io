// The opening as data: a world laid out in px, a starting state, and a list of steps made of
// keyframes. Each keyframe changes a copy of the state. The state at the end of any step is the
// fold of every keyframe up to it, so jumping back or replaying always lands in a clean state.

import { TIER_FLOOR, WALL } from '#lib/art/Shelf.svelte';
import { boxCm, sideCm, sideRotation } from '#lib/art/shelfBoxes.js';
import { ARM_POINT, ASPECT as MEEPLE_ASPECT } from '#lib/art/Meeple.svelte';
import { topPoint } from '#lib/art/Table.svelte';
import { GAMES, FLAT, TEXT, SR, describe } from './script.js';

// ---- world layout (px) ----
export const FLOOR = 640;
export const TABLE = { x: 740, y: 330, w: 320, h: 330 };
export const HAND_SIZE = 270;
const HAND_REST_SHELF = { x: 600, y: -320, rot: -18 };
const HAND_REST_TABLE = { x: 1220, y: -120, rot: -18 };

// The shelf is 320 x 470 (a little wider than before, so some boxes can face out), standing on the
// floor at y = 470. On desktop the meeple stands next to it, on the right. On a phone (narrow
// stage) the meeple stands in front of the shelf's right part, the shelf is drawn bigger, and the
// reader swipes the shelf sideways to see the games behind the meeple or past the screen's edge.
export const SHELF_W = 320;
export const SHELF_H = 470;

export const CAM = {
	// margins clear the stage's faded edges (16 px at the sides, 40 px at the foot)
	shelf: { x: -22, y: -10, w: SHELF_W + 176, h: 528 },
	// phone, beat 1: the shelf fills the width; the meeple stands over its right end
	shelfNarrow: { x: -20, y: -10, w: 340, h: 528 },
	shelfWide: { x: -40, y: -50, w: SHELF_W + 220, h: 580 },
	table: { x: 700, y: 165, w: 400, h: 495 },
	close: { x: 828, y: 168, w: 144, h: 200 }
};

// right beside the shelf; its outstretched arm just reaches past the shelf's side
export const MAIN_AT_SHELF = { x: SHELF_W + 50, y: SHELF_H + 4, s: 165, rot: 0 };
export const MAIN_FRONT = { ...MAIN_AT_SHELF }; // beat 2: stays beside the shelf, arms out
export const MAIN_AT_HEAD = { x: 900, y: TABLE.y + 16, s: 150, rot: 0 };
export const FRIENDS = {
	left: { color: 'red', x: 742, y: FLOOR + 6, s: 178 },
	right: { color: 'green', x: 1058, y: FLOOR + 6, s: 178 }
};

// Phone, beat 1: the meeple stands in front of the shelf, at the right of the view. It stays put on
// screen while the shelf pans behind it (Opening adds the pan back to its x).
const NARROW_S = 150;
const NARROW_MW = NARROW_S * MEEPLE_ASPECT;
export const MAIN_AT_SHELF_NARROW = {
	x: CAM.shelfNarrow.x + CAM.shelfNarrow.w - 6 - NARROW_MW / 2,
	y: SHELF_H + 12,
	s: NARROW_S,
	rot: 0
};
const NARROW_MEEPLE_LEFT = MAIN_AT_SHELF_NARROW.x - NARROW_MW / 2;
const NARROW_MEEPLE_TOP = MAIN_AT_SHELF_NARROW.y - NARROW_S;
/** Phone: how far (world px) the shelf can pan left, so its last box clears the meeple. */
export const PAN_MAX = Math.round(SHELF_W - WALL + 8 - NARROW_MEEPLE_LEFT);
/** A narrow stage (phone, px): the meeple overlaps the shelf and the shelf pans. */
export const isNarrow = (stageW) => stageW > 0 && stageW < 560;

const PALETTE = ['#4f8a5b', '#c4693d', '#3f6fa8', '#d1a43b', '#8a4f7d', '#5c9b9a', '#b84a4a', '#6d7d3a', '#e07b5f', '#45627a'];

// ---- the shelf, from the real boxes ----
// Every box is sized from its real dimensions (static/data/shelf-boxes.json) on one scale.
// 4.3 px per cm lets the tallest upright (Dune: Imperium, 30.2 cm) stand in a 140 px tier with room
// to lift when picked; San Francisco (31.6 cm) lies flat.
export const SHELF_SCALE = 4.3; // world px per cm on the shelf
const CARRY_SCALE = 3.2; // px per cm for the boxes on the meeple's arms (at meeple size 230)
const TABLE_SCALE = 2.4; // px per cm for the lids on the table (times the table's perspective)
const MIN_HIT_W = 30; // thin spines get an invisible tap area at least this wide (world px)
const MIN_HIT_H = 40; // the box on top of a stack gets one at least this tall
const MIN_HIT_TOP_W = 56; // and at least this wide
const GAP = 3;

// Which games stand, lie flat or face out (Claude's layout). Stacks list the bottom box first.
// Boxes whose side photo is portrait stand; the landscape ones that stand (Carcassone, Citadels)
// are turned so their titles read top to bottom like real spines. The longest boxes (San Francisco
// is too tall to stand) lie at the bottom. Five small boxes with bright lids face out, lid to the
// room, at real size: Hanabi and Giza propped up on top of a stack, Sushi Go Party! standing in the
// middle row, Codenames and Courtisans leaning on the right wall at the end of a row.
// { face, lean }: face-out, leaning `lean` degrees (clockwise; + leans on the right wall).
const TIERS = [
	['Avalon', { stack: ['Sky Team', 'Parks', 'No Thanks!', { face: 'Hanabi', lean: -3 }] }, 'Citadels', { face: 'Codenames', lean: 3 }],
	['Azul', 'Century: Golem Edition', 'Race for the Galaxy', 'Carcassone', { face: 'Sushi Go Party!' }, 'Terraforming Mars', 'Camel Up 2nd Edition'],
	[{ stack: ['San Francisco', 'Wingspan', { face: 'Giza', lean: 3 }] }, 'Dune: Imperium', 'Everdell', { face: 'Courtisans', lean: 3 }]
];

function spineSize(g, upright, scale = SHELF_SCALE) {
	const c = sideCm(g);
	const len = c.len * scale;
	const d = c.d * scale;
	return upright ? { w: d, h: len } : { w: len, h: d };
}
function faceSize(g) {
	const c = boxCm(g);
	return { w: c.w * SHELF_SCALE, h: c.h * SHELF_SCALE };
}
// how far a box leaning by `lean` degrees is raised so its lower corner stays on the floor
const leanLift = (w, lean = 0) => (w / 2) * Math.abs(Math.sin((lean * Math.PI) / 180));

/**
 * Each game's shelf place: centre x/y, w, h (world px), rot, upright, face (lid out), photo
 * rotation, tap padding, colour.
 */
export const SHELF = (() => {
	const out = {};
	TIERS.forEach((items, t) => {
		const floor = TIER_FLOOR[t];
		const parts = items.map((it) => {
			if (typeof it === 'string') {
				const b = spineSize(it, true);
				const padX = Math.max(0, (MIN_HIT_W - b.w) / 2);
				return { g: it, b, padX, span: b.w + 2 * padX };
			}
			if (it.face) {
				const b = faceSize(it.face);
				return { g: it.face, face: true, lean: it.lean ?? 0, b, padX: 0, span: b.w + 2 * leanLift(b.h, it.lean) };
			}
			const boxes = it.stack.map((s) =>
				typeof s === 'string' ? { g: s, ...spineSize(s, false) } : { g: s.face, face: true, lean: s.lean ?? 0, ...faceSize(s.face) }
			);
			return { stack: boxes, span: Math.max(...boxes.map((b) => b.w)) };
		});
		const used = parts.reduce((a, p) => a + p.span, 0) + GAP * (parts.length - 1);
		// spread the spare room a little between the boxes (up to 6 px each), the rest stays at the end
		const x0 = WALL + 3;
		const spare = Math.max(0, SHELF_W - WALL - 3 - x0 - used);
		const extra = Math.min(6, spare / parts.length);
		if (used > SHELF_W - 2 * WALL) console.warn(`timeline: shelf tier ${t} overflows`);
		let x = x0;
		parts.forEach((p, i) => {
			if (p.stack) {
				let y = floor;
				p.stack.forEach((b, j) => {
					const top = j === p.stack.length - 1;
					out[b.g] = {
						x: x + p.span / 2 + (j % 2 ? 2.5 : -1.5), // not quite squared up
						y: y - b.h / 2 - (b.face ? leanLift(b.w, b.lean) : 0),
						w: b.w,
						h: b.h,
						rot: b.face ? b.lean : 0,
						tier: t,
						upright: false,
						face: !!b.face,
						clear: top, // nothing on top of it, so it can lift when picked
						stack: `${t}`, // which stack, and its floor, so boxes above a taken one settle down
						floor,
						photoRot: b.face ? 0 : sideRotation(b.g, false),
						padX: top ? Math.max(0, (MIN_HIT_TOP_W - b.w) / 2) : 0,
						padTop: top ? Math.max(0, MIN_HIT_H - b.h) : 0
					};
					y -= b.h;
				});
				x += p.span + GAP + extra;
			} else {
				// a face-out box at the end of a row, leaning right, leans on the shelf's right wall
				const atWall = p.face && i === parts.length - 1 && p.lean > 0;
				out[p.g] = {
					x: atWall ? SHELF_W - WALL - 1 - p.span / 2 : x + p.span / 2,
					y: floor - p.b.h / 2 - (p.face ? leanLift(p.b.w, p.lean) : 0),
					w: p.b.w,
					h: p.b.h,
					rot: p.face ? p.lean : 0,
					tier: t,
					upright: !p.face,
					face: !!p.face,
					clear: true,
					photoRot: p.face ? 0 : sideRotation(p.g, true),
					padX: p.padX,
					padTop: 0
				};
				x += p.span + GAP + extra;
			}
		});
	});
	GAMES.forEach((g, i) => {
		if (!out[g]) throw new Error(`timeline: ${g} has no place on the shelf`);
		if (!out[g].face && FLAT.includes(g) === out[g].upright) console.warn(`timeline: FLAT and TIERS disagree on ${g}`);
		out[g].color = PALETTE[(i * 3) % PALETTE.length];
	});
	return out;
})();

/**
 * Phone: the pan (world px, 0..PAN_MAX) that shows game g, starting from `pan` and moving as
 * little as possible. k is the camera scale and stageW the stage width in px.
 */
export function panToShow(g, pan, k, stageW) {
	const b = SHELF[g];
	if (!b || !k || !stageW) return pan;
	const cx = CAM.shelfNarrow.x + CAM.shelfNarrow.w / 2;
	const left = cx - stageW / (2 * k) + 10; // first world x clear of the faded left edge
	let right = cx + stageW / (2 * k) - 10;
	if (b.y + b.h / 2 > NARROW_MEEPLE_TOP + 20) right = Math.min(right, NARROW_MEEPLE_LEFT - 4); // behind the meeple
	const lo = b.x + b.w / 2 - right;
	const hi = b.x - b.w / 2 - left;
	return Math.max(0, Math.min(PAN_MAX, Math.max(lo, Math.min(hi, pan))));
}

/** Boxes left in a stack drop down onto whatever is still under them. */
function settleStacks(s) {
	const stacks = {};
	for (const g of GAMES) if (SHELF[g].stack) (stacks[SHELF[g].stack] ??= []).push(g);
	for (const list of Object.values(stacks)) {
		list.sort((a, b) => SHELF[b].y - SHELF[a].y); // bottom first
		let y = SHELF[list[0]].floor;
		for (const g of list) {
			if (s.games[g].where !== 'shelf') continue;
			s.games[g].y = y - SHELF[g].h / 2 - (SHELF[g].face ? leanLift(SHELF[g].w, SHELF[g].rot) : 0);
			y -= SHELF[g].h;
		}
	}
}

/** A game's lid (front photo) size at `scale` px per cm. */
function lid(g, scale) {
	const c = boxCm(g);
	return { w: c.w * scale, h: c.h * scale };
}

/**
 * Which photo a game shows where it is: { front, rot }. On the shelf its spine (side photo, turned
 * to read like a spine) or, for the face-out ones, its lid; carried (on the arms or in the hand)
 * its spine, as the box lies flat; on the table its lid.
 */
export function photoFor(g, where) {
	if (where === 'table') return { front: true, rot: 0 };
	if (where === 'shelf') return SHELF[g].face ? { front: true, rot: 0 } : { front: false, rot: SHELF[g].photoRot };
	return { front: false, rot: sideRotation(g, false) };
}

const TABLE_SPOTS = [
	[0.22, 0.24],
	[0.78, 0.24],
	[0.19, 0.56],
	[0.81, 0.56]
];
const CATAN_SPOT = [0.5, 0.86];

function tablePoint(u, v) {
	const p = topPoint(u, v, TABLE.w, TABLE.h);
	return { x: TABLE.x + p.x, y: TABLE.y + p.y };
}
/**
 * A box lying on the table at spot [u, v]: game g's lid at its real proportions, or a 64 x 34 box.
 * spine: the same box still seen from its side, as the hand brings it in before turning it.
 */
export function tableBox([u, v], g = null, spine = false) {
	const p = tablePoint(u, v);
	const k = 0.8 + 0.45 * v;
	const size = !g ? { w: 64 * k, h: 34 * k } : spine ? spineSize(g, false, TABLE_SCALE * k * 1.2) : lid(g, TABLE_SCALE * k);
	return { x: p.x, y: p.y, ...size, rot: (u - 0.5) * 8 };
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
// Each arm holds two boxes lying flat, spine to the viewer, the top one (j = 1) on the one below
// (index i + 2).
function stackBox(m, i, chosen) {
	const { side, j } = STACK[i];
	const p = armPoint(m, side);
	const k = m.s / 230;
	const b = spineSize(chosen[i], false, CARRY_SCALE * k);
	let base = p.y - 4 * k;
	if (j === 1 && chosen[i + 2]) base -= spineSize(chosen[i + 2], false, CARRY_SCALE * k).h * 0.92;
	const tilt = (j ? 2 : -1.5) * (side === 'left' ? 1 : -1);
	return { x: p.x + (j ? 3 : -2) * k, y: base - b.h / 2, w: b.w, h: b.h, rot: (m.rot ?? 0) + tilt };
}

// ---- state ----
/** narrow: the phone layout of beat 1 (meeple in front of the shelf, shelf bigger). */
export function initialState(narrow = false) {
	const games = {};
	for (const g of GAMES) {
		const s = SHELF[g];
		games[g] = { x: s.x, y: s.y, w: s.w, h: s.h, rot: s.rot ?? 0, where: 'shelf' };
	}
	return {
		cam: { ...(narrow ? CAM.shelfNarrow : CAM.shelf) },
		main: { ...(narrow ? MAIN_AT_SHELF_NARROW : MAIN_AT_SHELF), pose: 'standing' },
		hand: { ...HAND_REST_SHELF, pose: 'open' },
		games,
		catan: 'hidden' // 'hidden' | 'glitch'
	};
}

const clone = (s) => structuredClone(s);

function carried(s, chosen) {
	chosen.forEach((g, i) => {
		if (s.games[g].where === 'arms') Object.assign(s.games[g], stackBox(s.main, i, chosen));
	});
}

/**
 * Build the steps for the chosen games. narrow: start from the phone layout of beat 1.
 * A step: { id, beat, sr, speech?, autoNext?, keyframes: [{ ms, durs?, fn(state) }] }
 * - ms: how long the keyframe plays before the next one starts
 * - durs: tween durations per part (cam, main, hand, games); defaults to ms
 */
export function buildSteps(chosen, { narrow = false } = {}) {
	const steps = [];
	steps.narrow = narrow; // stateAfter starts from this layout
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
					settleStacks(s);
					const t = stackBox(s.main, i, chosen);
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

	// beat 4: the hand puts each game on the table, turning it lid up; the meeple describes it
	chosen.forEach((g, i) => {
		const spot = tableBox(TABLE_SPOTS[i], g);
		const spineSpot = tableBox(TABLE_SPOTS[i], g, true);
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
					// carried over still showing its spine...
					ms: 650,
					fn: (s) => {
						s.games[g].where = 'hand';
						Object.assign(s.games[g], spineSpot);
						Object.assign(s.hand, { x: spot.x, y: spot.y - spineSpot.h / 2 + 3, rot: -6 });
						if (i === chosen.length - 1) s.main.pose = 'standing';
					}
				},
				{
					// ...then laid down lid up (BoxPhoto turns the photo over)
					ms: 360,
					fn: (s) => {
						s.games[g].where = 'table';
						Object.assign(s.games[g], spot);
						s.hand.y = spot.y - spot.h / 2 + 3;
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
	let s = initialState(steps.narrow);
	for (let i = 0; i <= upto && i < steps.length; i++) {
		for (const kf of steps[i].keyframes) {
			s = clone(s);
			kf.fn(s);
		}
	}
	return s;
}

export { clone };
