// Matching, scoring and the "opposite" pick for the flowchart. DRAFT for the user to vet.
// Pure JS (no Svelte), shared by the dev page and _analysis/flowchart/enumerate_outcomes.mjs.
//
// choices = { first: 'theme' | 'mechanic', theme: string[], mechanic: string[], players: id,
//             complexity: id, time: id, setting: id }   (any of them may still be missing)
//
// Scoring, not filtering: every game gets points for how well it fits each answered step, so every path
// ends on a game even when nothing fits every choice. Ties go to the more popular game.

import { EXCLUDED_IDS } from './gateways.js';
import { timeDistance, SAME_WEIGHT } from './options.js';

export const POINTS = {
	first: 25, // the category picked first (theme or mechanic): share of the picked items the game has
	second: 15, // the other category, same rule
	players: 10, // supports the player count (70%), and it's a "good" count by BGG votes (30%); -5 if unplayable
	complexity: 20, // inside the weight band = full; fades to 0 at 0.5 weight outside it, -20 at 1.0
	time: 15, // inside the time band = full; fades to 0 at 1.5x (or 1/1.5) the band edge, -15 at 2.25x
	setting: 15, // has the chosen story theme (0 for everyone on "No preference")
	popularity: 10, // 10 for the most rated game, 0 at #500 (log scale): "closest to the top"
	quality: 5, // BGG rating (Bayesian average): 0 at 6.0, full at 8.0 and above (Claude's addition)
	lighter: 3 // minus this per weight point above 1: the user's lean towards lower weight
};

/** Quality floor: never recommend games BGG rates below this (Bayesian average). Removes 22 mass-market
 *  classics from the top 500 (Monopoly 4.3, Risk 5.5, UNO, Clue, ...). Claude's rule, for the user to vet. */
export const MIN_BAYES = 6.0;

const LOG500 = Math.log(500);

export function eligible(games, gw) {
	return games.filter((g) => g.bgg_id !== gw.id && !EXCLUDED_IDS.has(g.bgg_id) && g.bayes >= MIN_BAYES);
}

function share(have, picked) {
	if (!picked?.length) return 0;
	return picked.filter((x) => have.includes(x)).length / picked.length;
}

/** Theme share: 1 per exact BGG tag, 0.5 when only the tag's bubble-map theme matches (gw.themeStory). */
function themeShare(g, picked, gw) {
	if (!picked?.length) return 0;
	let s = 0;
	for (const t of picked) {
		if (g.themes.includes(t)) s += 1;
		else if (gw?.themeStory?.[t] && g.story_themes.includes(gw.themeStory[t])) s += 0.5;
	}
	return s / picked.length;
}

// 1 inside the band, 0 at `zeroAt` outside it, and down to -1 (a penalty) at twice that distance, so a game
// that is far off on length or weight can't win on mechanics alone.
function fade(dist, zeroAt) {
	return Math.max(-1, 1 - dist / zeroAt);
}

export function weightFit(w, band) {
	const d = w < band.lo ? band.lo - w : w > band.hi ? w - band.hi : 0;
	return fade(d, 0.5);
}

export function timeFit(g, band) {
	return fade(timeDistance(g, band), Math.log(1.5));
}

export function playerFit(g, opt) {
	const ok = opt.counts.filter((n) => n >= g.min_players && n <= g.max_players).length / opt.counts.length;
	const good = g.good_players?.length ? g.good_players : g.best_players ? [g.best_players] : [];
	const goodShare = opt.counts.filter((n) => good.includes(n)).length / opt.counts.length;
	return ok === 0 ? -0.5 : 0.7 * ok + 0.3 * goodShare; // can't be played at that count: a penalty
}

const find = (list, id) => list.find((o) => o.id === id);

/** True when the game meets every answered choice exactly (for the live "still matching" count). */
export function matchesAll(g, c, steps) {
	if (c.theme?.length && !c.theme.some((t) => g.themes.includes(t))) return false;
	if (c.mechanic?.length && !c.mechanic.some((m) => g.mechanics.includes(m))) return false;
	if (c.players) {
		const o = find(steps.players, c.players);
		if (!o.counts.every((n) => n >= g.min_players && n <= g.max_players)) return false;
	}
	if (c.complexity && weightFit(g.weight, find(steps.complexity, c.complexity)) < 1) return false;
	if (c.time && timeFit(g, find(steps.time, c.time)) < 1) return false;
	if (c.setting && c.setting !== 'any' && !g.story_themes.includes(c.setting)) return false;
	return true;
}

/** Score one game against the choices; returns the total and each part (for "why it matched"). */
export function scoreGame(g, c, steps, gw) {
	const fit = (cat) => (cat === 'theme' ? themeShare(g, c.theme, gw) : share(g.mechanics, c.mechanic));
	const parts = {
		first: POINTS.first * fit(c.first),
		second: POINTS.second * fit(c.first === 'theme' ? 'mechanic' : 'theme'),
		players: c.players ? POINTS.players * playerFit(g, find(steps.players, c.players)) : 0,
		complexity: c.complexity ? POINTS.complexity * weightFit(g.weight, find(steps.complexity, c.complexity)) : 0,
		time: c.time ? POINTS.time * timeFit(g, find(steps.time, c.time)) : 0,
		setting: c.setting && c.setting !== 'any' && g.story_themes.includes(c.setting) ? POINTS.setting : 0,
		popularity: POINTS.popularity * (1 - Math.log(g.pop_rank) / LOG500),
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
			mechanic: (c.mechanic ?? []).filter((m) => g.mechanics.includes(m))
		}
	};
}

const quality = (g) => POINTS.quality * Math.min(1, Math.max(0, (g.bayes - 6) / 2));

const byScore = (a, b) => b.total - a.total || a.game.pop_rank - b.game.pop_rank;

/** Ranked recommendations (best first). */
export function recommend(games, c, steps, gw, n = 3) {
	return eligible(games, gw)
		.map((g) => scoreGame(g, c, steps, gw))
		.sort(byScore)
		.slice(0, n);
}

/**
 * The opposite game (section 7): flips complexity and length to the other side of the gateway, "not too
 * drastically", and has a different theme.
 * - Weight target: mirror the reader's band around the gateway (lighter <-> heavier; "about the same" ->
 *   heavier), only its near part (0.3 to 0.9 weight from the gateway; Catan: 2.61-3.21 or 1.41-2.01).
 * - Time target: mirror the reader's band around the gateway's band, at most 2 bands from the reader's
 *   choice; "same as the gateway" -> one band shorter (or longer if there is none).
 * - Different theme (hard rule): none of the reader's picked theme tags or their bubble-map themes, not the
 *   chosen story theme, and no story theme shared with the main pick. Players still have to fit; a mechanic in common earns a little.
 */
export function opposite(games, c, steps, gw, pick) {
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

	const avoidStory = new Set([
		...(pick?.game.story_themes ?? []),
		...(c.setting && c.setting !== 'any' ? [c.setting] : []),
		...(c.theme ?? []).map((t) => gw.themeStory?.[t]).filter(Boolean)
	]);
	const pOpt = find(steps.players, c.players);
	const list = eligible(games, gw)
		.filter((g) => g.bgg_id !== pick?.game.bgg_id)
		.filter((g) => !(c.theme ?? []).some((t) => g.themes.includes(t)))
		.filter((g) => g.story_themes.length && !g.story_themes.some((s) => avoidStory.has(s)))
		.map((g) => {
			const parts = {
				complexity: 25 * weightFit(g.weight, wBand),
				time: 25 * timeFit(g, tBand),
				players: pOpt ? 15 * playerFit(g, pOpt) : 0,
				mechanic: 10 * share(g.mechanics, c.mechanic),
				popularity: POINTS.popularity * (1 - Math.log(g.pop_rank) / LOG500),
				quality: quality(g)
			};
			return {
				game: g,
				total: Object.values(parts).reduce((a, b) => a + b, 0),
				parts,
				target: { complexity: wBand, time: tBand },
				matched: { theme: [], mechanic: (c.mechanic ?? []).filter((m) => g.mechanics.includes(m)) }
			};
		})
		.sort(byScore);
	return list[0] ?? null;
}

export const MAX_POINTS = POINTS.first + POINTS.second + POINTS.players + POINTS.complexity + POINTS.time + POINTS.setting + POINTS.popularity + POINTS.quality;
