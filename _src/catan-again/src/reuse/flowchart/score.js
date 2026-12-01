// Matching, scoring and the "opposite" pick for the flowchart. DRAFT for the user to vet.
// Pure JS (no Svelte), shared by the dev page and _analysis/flowchart/enumerate_outcomes.mjs.
//
// choices = { first: 'theme' | 'mechanic' | 'complexity' | 'time', theme: string[], mechanic: string[],
//             players: id, complexity: id, time: id }   (any of them may still be missing)
//
// Scoring, not filtering: every game gets points for how well it fits each answered step, so every path
// ends on a game even when nothing fits every choice. Ties go to the more popular game.

import { EXCLUDED_IDS } from './gateways.js';
import { timeDistance, SAME_WEIGHT } from './options.js';

export const POINTS = {
	theme: 10, // share of the picked themes the game has (see themeFit). Lower than mechanics: on 7 of the 9
	//   gateways the theme step has one option (a confirmation, not a choice), and with 15 the few games
	//   carrying that tag won most paths (Point Salad 32% for Sushi Go!)
	mechanic: 15, // share of the picked mechanics the game has (see listFit)
	complexity: 20, // inside the weight band = full; fades to 0 at 0.3 weight outside it, negative beyond
	time: 15, // inside the time band = full; fades to 0 at 1.35x (or 1/1.35) the band edge, negative beyond
	players: 10, // supports the player count (70%), and it's a "good" count by BGG votes (30%); -5 if unplayable
	first: 10, // extra weight on whichever category the reader picked first
	popularity: 10, // 10 for the most rated game, 0 at #500 (log scale): "closest to the top"
	quality: 5, // BGG rating (Bayesian average): 0 at 6.0, full at 8.0 and above (Claude's addition)
	lighter: 3 // minus this per weight point above 1: the user's lean towards lower weight
};

/** Credit for a theme the game lacks but comes close to: a related BGG tag (gateways.js `themeRelated`)
 *  or the same bubble-map theme (`themeStory`). */
export const PARTIAL = 0.5;

/**
 * "Focus": the reader picked some of the gateway's themes or mechanics and left others out. A game that has
 * the left-out ones as well loses this share per left-out item it has (as a share of the left-out list), so
 * picking "Deduction" alone and "Communication Limits" alone lead to different games instead of both going
 * to the one game that has everything.
 */
export const FOCUS = 0.75;

/** Quality floor: never recommend games BGG rates below this (Bayesian average). Removes 22 mass-market
 *  classics from the top 500 (Monopoly 4.3, Risk 5.5, UNO, Clue, ...). Claude's rule, for the user to vet. */
export const MIN_BAYES = 6.0;

/** Weight fit reaches 0 this far outside the chosen band (and -1 at twice the distance). */
export const WEIGHT_ZERO = 0.3;
/** Time fit reaches 0 at this ratio outside the chosen band. */
export const TIME_ZERO = 1.35;

/** The three knobs above in one object, so _analysis/flowchart can try other values. */
export const TUNE = { focus: FOCUS, weightZero: WEIGHT_ZERO, timeZero: TIME_ZERO };

export const MAX_POINTS =
	POINTS.theme + POINTS.mechanic + POINTS.complexity + POINTS.time + POINTS.players + POINTS.first + POINTS.popularity + POINTS.quality;

const LOG500 = Math.log(500);

export function eligible(games, gw) {
	// shelf_extra: the author's games outside the top 500, for the shelf card only (build_flowchart_data.py)
	return games.filter((g) => !g.shelf_extra && g.bgg_id !== gw.id && !EXCLUDED_IDS.has(g.bgg_id) && g.bayes >= MIN_BAYES);
}

const plainShare = (have, picked) => (picked?.length ? picked.filter((x) => have.includes(x)).length / picked.length : 0);

/** Picked share minus FOCUS x the share of the gateway's left-out items the game also has. */
function focused(pickedShare, have, picked, all) {
	const left = (all ?? []).filter((x) => !picked.includes(x));
	const extra = left.length ? left.filter((x) => have.includes(x)).length / left.length : 0;
	return pickedShare - TUNE.focus * extra;
}

/** What makes a game close to a curated theme it isn't tagged with: the related tag or the bubble-map theme. */
export function nearVia(g, t, gw) {
	return gw?.themeRelated?.[t]?.find((x) => g.themes.includes(x)) ?? (gw?.themeStory?.[t] && g.story_themes.includes(gw.themeStory[t]) ? gw.themeStory[t] : null);
}

/** How close one game's theme tags come to one curated theme: 1, PARTIAL or 0. */
export function themeCredit(g, t, gw) {
	if (g.themes.includes(t)) return 1;
	if (gw?.themeRelated?.[t]?.some((x) => g.themes.includes(x))) return PARTIAL;
	if (gw?.themeStory?.[t] && g.story_themes.includes(gw.themeStory[t])) return PARTIAL;
	return 0;
}

export function themeFit(g, picked, gw) {
	if (!picked?.length) return 0;
	const s = picked.reduce((a, t) => a + themeCredit(g, t, gw), 0) / picked.length;
	return focused(s, g.themes, picked, gw?.themes);
}

export function mechanicFit(g, picked, gw) {
	if (!picked?.length) return 0;
	return focused(plainShare(g.mechanics, picked), g.mechanics, picked, gw?.mechanics);
}

// 1 inside the band, 0 at `zeroAt` outside it, and down to -1 (a penalty) at twice that distance, so a game
// that is far off on length or weight can't win on mechanics alone.
function fade(dist, zeroAt) {
	return Math.max(-1, 1 - dist / zeroAt);
}

export function weightFit(w, band, zeroAt = TUNE.weightZero) {
	const d = w < band.lo ? band.lo - w : w > band.hi ? w - band.hi : 0;
	return fade(d, zeroAt);
}

export function timeFit(g, band) {
	return fade(timeDistance(g, band), Math.log(TUNE.timeZero));
}

export function playerFit(g, opt) {
	const ok = opt.counts.filter((n) => n >= g.min_players && n <= g.max_players).length / opt.counts.length;
	const good = g.good_players?.length ? g.good_players : g.best_players ? [g.best_players] : [];
	const goodShare = opt.counts.filter((n) => good.includes(n)).length / opt.counts.length;
	return ok === 0 ? -0.5 : 0.7 * ok + 0.3 * goodShare; // can't be played at that count: a penalty
}

const find = (list, id) => list.find((o) => o.id === id);

/** True when the game meets every answered choice exactly (for the live "still matching" count). A related
 *  theme tag (gateways.js themeRelated) counts, so Pandemic's Medical doesn't drop the count to 0 at once. */
export function matchesAll(g, c, steps, gw) {
	if (c.theme?.length && !c.theme.some((t) => g.themes.includes(t) || gw?.themeRelated?.[t]?.some((x) => g.themes.includes(x))))
		return false;
	if (c.mechanic?.length && !c.mechanic.some((m) => g.mechanics.includes(m))) return false;
	if (c.players) {
		const o = find(steps.players, c.players);
		if (!o.counts.every((n) => n >= g.min_players && n <= g.max_players)) return false;
	}
	if (c.complexity && weightFit(g.weight, find(steps.complexity, c.complexity)) < 1) return false;
	if (c.time && timeFit(g, find(steps.time, c.time)) < 1) return false;
	return true;
}

/** Score one game against the choices; returns the total and each part (for "why it matched"). */
export function scoreGame(g, c, steps, gw) {
	const w = (cat) => POINTS[cat] + (c.first === cat ? POINTS.first : 0);
	const parts = {
		theme: c.theme?.length ? w('theme') * themeFit(g, c.theme, gw) : 0,
		mechanic: c.mechanic?.length ? w('mechanic') * mechanicFit(g, c.mechanic, gw) : 0,
		complexity: c.complexity ? w('complexity') * weightFit(g.weight, find(steps.complexity, c.complexity)) : 0,
		time: c.time ? w('time') * timeFit(g, find(steps.time, c.time)) : 0,
		players: c.players ? POINTS.players * playerFit(g, find(steps.players, c.players)) : 0,
		popularity: popularity(g),
		quality: quality(g),
		lighter: -POINTS.lighter * (g.weight - 1)
	};
	const total = Object.values(parts).reduce((a, b) => a + b, 0);
	return {
		game: g,
		total,
		parts,
		matched: {
			theme: (c.theme ?? []).filter((t) => g.themes.includes(t)),
			// curated themes the game only comes close to (a related tag or the same bubble-map theme)
			near: (c.theme ?? []).filter((t) => themeCredit(g, t, gw) === PARTIAL),
			mechanic: (c.mechanic ?? []).filter((m) => g.mechanics.includes(m))
		}
	};
}

const popularity = (g) => POINTS.popularity * (1 - Math.log(g.pop_rank) / LOG500);
const quality = (g) => POINTS.quality * Math.min(1, Math.max(0, (g.bayes - 6) / 2));

const byScore = (a, b) => b.total - a.total || a.game.pop_rank - b.game.pop_rank;

/** Ranked recommendations (best first). */
export function recommend(games, c, steps, gw, n = 3) {
	return eligible(games, gw)
		.map((g) => scoreGame(g, c, steps, gw))
		.sort(byScore)
		.slice(0, n);
}

/** How many games the final branch shows (the user wants "a few", 2026-11-30; 3 is Claude's number). */
export const FINAL_OPTIONS = 3;

/** The games at the end of the flowchart: the FINAL_OPTIONS best scores, best first. */
export function finalOptions(games, c, steps, gw, n = FINAL_OPTIONS) {
	return recommend(games, c, steps, gw, n);
}

/**
 * The opposite game (section 7): flips complexity and length to the other side of the gateway, "not too
 * drastically", and has a different theme.
 * - Weight target: mirror the reader's band around the gateway (lighter <-> heavier; "about the same" ->
 *   heavier), only its near part (0.3 to 0.9 weight from the gateway; Catan: 2.61-3.21 or 1.41-2.01).
 * - Time target: mirror the reader's band around the gateway's band, at most 2 bands from the reader's
 *   choice; "same as the gateway" -> one band shorter (or longer if there is none).
 * - Different theme (hard rule): none of the reader's picked theme tags, their related tags or their
 *   bubble-map themes, and no story theme shared with the main pick. Players still have to fit; a mechanic in
 *   common earns a little.
 */
export function opposite(games, c, steps, gw, pick, finals = []) {
	const cx = steps.complexity;
	const ci = cx.findIndex((o) => o.id === c.complexity);
	const same = cx.findIndex((o) => o.id === 'same');
	let oi = ci === same ? same + 1 : same - (ci - same);
	oi = Math.min(cx.length - 1, Math.max(0, oi));
	if (oi === ci) oi = ci === 0 ? 1 : ci - 1;
	// "Not too drastically": only the near part of that band, 0.3 to 0.9 weight from the gateway.
	const side = cx[oi].id === 'lighter' ? -1 : 1;
	const near = [gw.weight + side * SAME_WEIGHT, gw.weight + side * 3 * SAME_WEIGHT].sort((a, b) => a - b);
	const wBand = { ...cx[oi], lo: Math.max(1, near[0]), hi: Math.min(5, near[1]) };

	const tl = steps.time;
	const ti = tl.findIndex((o) => o.id === c.time);
	const gi = tl.findIndex((o) => o.highlight);
	let tj = ti === gi ? gi - 1 : gi - (ti - gi);
	if (tj < 0) tj = ti === gi ? gi + 1 : gi; // gateway is already the shortest band
	tj = Math.min(tl.length - 1, Math.max(0, tj, ti - 2), ti + 2);
	if (tj === ti) tj = ti === tl.length - 1 ? ti - 1 : ti + 1;
	const tBand = tl[tj];

	const avoidTags = new Set((c.theme ?? []).flatMap((t) => [t, ...(gw.themeRelated?.[t] ?? [])]));
	const avoidStory = new Set([
		...(pick?.game.story_themes ?? []),
		...(c.theme ?? []).map((t) => gw.themeStory?.[t]).filter(Boolean)
	]);
	const pOpt = find(steps.players, c.players);
	// Never one of the final options; the theme rule still keys on the best pick only.
	const shown = new Set([pick, ...finals].filter(Boolean).map((r) => r.game.bgg_id));
	const list = eligible(games, gw)
		.filter((g) => !shown.has(g.bgg_id))
		.filter((g) => !g.themes.some((t) => avoidTags.has(t)))
		.filter((g) => g.story_themes.length && !g.story_themes.some((s) => avoidStory.has(s)))
		.map((g) => {
			const parts = {
				complexity: 25 * weightFit(g.weight, wBand, 0.5),
				time: 25 * timeFit(g, tBand),
				players: pOpt ? 15 * playerFit(g, pOpt) : 0,
				mechanic: 10 * plainShare(g.mechanics, c.mechanic),
				popularity: popularity(g),
				quality: quality(g)
			};
			return {
				game: g,
				total: Object.values(parts).reduce((a, b) => a + b, 0),
				parts,
				target: { complexity: wBand, time: tBand },
				matched: { theme: [], near: [], mechanic: (c.mechanic ?? []).filter((m) => g.mechanics.includes(m)) }
			};
		})
		.sort(byScore);
	return list[0] ?? null;
}

// ---- The three end cards (user, 2026-12-01): best match, "From Akash's shelf", "Something totally different".

/** Fit to the reader's answers only (the score without popularity, rating and the lighter lean). */
export function criteriaFit(g, c, steps, gw) {
	const p = scoreGame(g, c, steps, gw).parts;
	return p.theme + p.mechanic + p.complexity + p.time + p.players;
}

/** The answered criteria a game does NOT meet, as short labels (same tests as matchesAll). */
export function misses(g, c, steps, gw) {
	const out = [];
	const rel = (t) => g.themes.includes(t) || gw?.themeRelated?.[t]?.some((x) => g.themes.includes(x));
	if (c.theme?.length && !c.theme.some(rel)) out.push(`theme ${c.theme.join(' / ')}`);
	if (c.mechanic?.length && !c.mechanic.some((m) => g.mechanics.includes(m))) out.push(c.mechanic.join(' / '));
	if (c.players) {
		const o = find(steps.players, c.players);
		if (!o.counts.every((n) => n >= g.min_players && n <= g.max_players)) out.push(o.label);
	}
	if (c.complexity) {
		const o = find(steps.complexity, c.complexity);
		if (weightFit(g.weight, o) < 1) out.push(o.label);
	}
	if (c.time) {
		const o = find(steps.time, c.time);
		if (timeFit(g, o) < 1) out.push(o.label);
	}
	return out;
}

/**
 * Card 2, "From Akash's shelf": the owned game (collection.json by bgg_id; the data file carries every one,
 * the ones outside the top 500 marked shelf_extra) with the best scoreGame total, the same scoring as the
 * main pick. No quality floor (it's his shelf); the gateway (also another edition of it, by name) and `skip`
 * ids are left out.
 */
export function shelfPick(games, c, steps, gw, skip = new Set()) {
	const list = games
		.filter((g) => g.owned && g.bgg_id !== gw.id && g.name !== gw.name && !skip.has(g.bgg_id))
		.map((g) => scoreGame(g, c, steps, gw))
		.sort(byScore);
	const best = list[0];
	return best ? { ...best, misses: misses(best.game, c, steps, gw) } : null;
}

/** Share of the eligible pool (lowest criteria fit) that counts as "totally different". */
export const DIFFERENT_SHARE = 0.2;
/** "Well known": within this popularity rank (number of BGG ratings) of the top 500. */
export const WELL_KNOWN = 150;

/**
 * Card 3, "Something totally different". Rule: take the eligible games (quality floor, no gateway, none
 * already shown), rank them by criteriaFit and keep the lowest-fitting DIFFERENT_SHARE (20%); of those, the
 * highest-rated (BGG Bayesian average) among the WELL_KNOWN (pop_rank <= 150) wins; if none of them is that
 * well known, the highest-rated of the whole 20%. Ties: more popular. Deterministic.
 */
export function differentPick(games, c, steps, gw, skip = new Set()) {
	const fit = eligible(games, gw)
		.filter((g) => !skip.has(g.bgg_id))
		.map((g) => ({ g, f: criteriaFit(g, c, steps, gw) }))
		.sort((a, b) => a.f - b.f || a.g.pop_rank - b.g.pop_rank);
	const low = fit.slice(0, Math.max(1, Math.ceil(fit.length * DIFFERENT_SHARE))).map((x) => x.g);
	const known = low.filter((g) => g.pop_rank <= WELL_KNOWN);
	const pickFrom = known.length ? known : low;
	const g = [...pickFrom].sort((a, b) => b.bayes - a.bayes || a.pop_rank - b.pop_rank)[0];
	return g ? { ...scoreGame(g, c, steps, gw), misses: misses(g, c, steps, gw) } : null;
}
