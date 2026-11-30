// Step options for the flowchart, built from one gateway's config. DRAFT: every label here is Claude's
// placeholder wording (listed in NEXT.md under "Not the user's"). No Svelte imports, so the outcome
// enumerator (_analysis/flowchart/enumerate_outcomes.mjs) can import this file from Node.

/** Half-width of the "about the same" weight band, in BGG weight points (1 to 5). */
export const SAME_WEIGHT = 0.3;
/** How far "lighter" / "heavier" reach beyond the "about the same" band, in weight points (closeness rule:
 *  "heavier than Sushi Go!" means up to about 2.8, not Agricola at 3.6). Claude's choice, for the user to vet. */
export const STEP_SPAN = 1.2;

/** Playtime ladders, minutes, as (lo, hi] bands. A game's time is its range on BGG: community minimum to
 *  publisher's time (e.g. Catan 60-120). See timeDistance(). */
const TIME_LADDERS = {
	default: [
		{ id: 't30', label: '30 minutes or less', lo: 0, hi: 30 },
		{ id: 't60', label: '30 minutes to an hour', lo: 30, hi: 60 },
		{ id: 't120', label: '1 to 2 hours', lo: 60, hi: 120 },
		{ id: 't999', label: 'More than 2 hours', lo: 120, hi: Infinity }
	],
	short: [
		{ id: 't20', label: '20 minutes or less', lo: 0, hi: 20 },
		{ id: 't45', label: '20 to 45 minutes', lo: 20, hi: 45 },
		{ id: 't90', label: '45 minutes to 1½ hours', lo: 45, hi: 90 },
		{ id: 't999', label: 'More than 1½ hours', lo: 90, hi: Infinity }
	]
};

const PLAYERS = [
	{ id: 'p1', label: 'Solo (1)', counts: [1] },
	{ id: 'p2', label: '2 players', counts: [2] },
	{ id: 'p34', label: '3 to 4 players', counts: [3, 4] },
	{ id: 'p5', label: '5 or more players', counts: [5] }
];

/**
 * The four categories the reader can start from (section 5 asks "the mechanics, themes, complexity, or
 * length?"). After the first one comes its partner (theme <-> mechanic, complexity <-> time), then the other
 * pair in the same order, then players. Claude's order, for the user to vet.
 */
export const CATEGORIES = ['theme', 'mechanic', 'complexity', 'time'];
const PARTNER = { theme: 'mechanic', mechanic: 'theme', complexity: 'time', time: 'complexity' };

/** Section 5's category ids (#lib/catan/categories.js) and other spellings -> the flowchart's. */
const ALIASES = { themes: 'theme', mechanics: 'mechanic', length: 'time', playtime: 'time', weight: 'complexity' };

/** @param {string | null | undefined} id  e.g. 'themes' (section 5) or 'theme'. Unknown -> null. */
export function normaliseCategory(id) {
	const k = id ? (ALIASES[id] ?? id) : null;
	return k && CATEGORIES.includes(k) ? k : null;
}

/**
 * The order of the question steps after the reader picks a first category. With a gateway that has only one
 * curated theme, there is no theme step (the user's rule, 2026-11-30): the theme is applied without asking
 * (see presetChoices), and when the reader starts from theme the order begins at its partner, mechanics.
 */
export function stepOrder(first, gw = null) {
	const f = normaliseCategory(first);
	if (!f) return [];
	const rest = CATEGORIES.filter((c) => c !== f && c !== PARTNER[f]);
	const order = [f, PARTNER[f], ...rest, 'players'];
	return singleTheme(gw) ? order.filter((k) => k !== 'theme') : order;
}

/** True when the gateway has exactly one curated theme (then the theme step is skipped). */
export const singleTheme = (gw) => gw?.themes?.length === 1;

/** Choices made for the reader before any question: the only theme of a single-theme gateway. */
export function presetChoices(gw) {
	return singleTheme(gw) ? { theme: [...gw.themes] } : {};
}

/** A game's play time range [a, b]: community minimum to publisher's time. */
export function gameRange(g) {
	const a = g.playtime.com_min ?? g.playtime.pub;
	const b = g.playtime.pub ?? g.playtime.com_max ?? a;
	return [Math.min(a, b), Math.max(a, b)];
}

/**
 * How far a game's time is from a (lo, hi] band, as a log ratio (0 = fits). A single time fits if
 * lo < t <= hi; a range fits if it overlaps the open band (so Catan's 60-120 fits "1 to 2 hours" only).
 */
export function timeDistance(g, band) {
	const [a, b] = gameRange(g);
	const fits = a === b ? a > band.lo && a <= band.hi : a < band.hi && b > band.lo;
	if (fits) return 0;
	if (b <= band.lo) return Math.max(0.05, Math.log(band.lo / b));
	return Math.max(0.05, Math.log(a / band.hi));
}

/** Every step of the flowchart for one gateway (from gateways.js). */
export function buildSteps(gw) {
	const w = gw.weight;
	const name = gw.name;
	const owner = name.endsWith('s') ? `${name}'` : `${name}'s`;

	const complexity = [
		{ id: 'lighter', label: `Lighter than ${name}`, lo: Math.max(1, w - SAME_WEIGHT - STEP_SPAN), hi: w - SAME_WEIGHT, highlight: false },
		{ id: 'same', label: `About the same as ${name}`, lo: w - SAME_WEIGHT, hi: w + SAME_WEIGHT, highlight: true },
		{ id: 'heavier', label: `Heavier than ${name}`, lo: w + SAME_WEIGHT, hi: Math.min(5, w + SAME_WEIGHT + STEP_SPAN), highlight: false }
	].filter((o) => o.hi - o.lo >= 0.15); // no "lighter" when the gateway is already near weight 1

	const ladder = TIME_LADDERS[gw.timeBands ?? 'default'];
	const time = ladder.map((b) => {
		const highlight = timeDistance(gw, b) === 0;
		return { ...b, highlight, note: highlight ? `${owner} length` : '' };
	});

	const players = PLAYERS.map((p) => ({
		...p,
		highlight: p.counts.every((n) => n >= gw.players.min && n <= gw.players.max),
		note: p.counts.every((n) => n >= gw.players.min && n <= gw.players.max) ? `${name} plays this` : ''
	}));

	// The gateway's own tags first, then the dotted ones (not in the gateway; gateways.js DOTTED).
	const tags = (own, dotted) => [
		...own.map((t) => ({ id: t, label: t, dotted: false })),
		...(dotted ?? []).map((t) => ({ id: t, label: t, dotted: true }))
	];
	return {
		owner,
		theme: tags(gw.themes, gw.dottedThemes),
		mechanic: tags(gw.mechanics, gw.dottedMechanics),
		players,
		complexity,
		time
	};
}

/** Every 1- or 2-item pick from a list (the "choose one or two" steps). */
export function oneOrTwo(list) {
	const out = list.map((x) => [x]);
	for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) out.push([list[i], list[j]]);
	return out;
}
