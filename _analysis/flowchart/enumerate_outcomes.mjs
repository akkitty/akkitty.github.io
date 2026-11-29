// Enumerate every distinct flowchart path for one gateway and write <gateway>_outcomes.csv for vetting.
// Uses the site's own scoring code, so the table always matches the page.
//   node enumerate_outcomes.mjs            (Catan)
//   node enumerate_outcomes.mjs azul       (any key in gateways.js)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const LIB = join(HERE, '../../_src/board-games/src/lib/flowchart');
const { getGateway } = await import(new URL('file:///' + join(LIB, 'gateways.js').replace(/\\/g, '/')).href);
const { buildSteps, oneOrTwo } = await import(new URL('file:///' + join(LIB, 'options.js').replace(/\\/g, '/')).href);
const { recommend, opposite, matchesAll, eligible } = await import(
	new URL('file:///' + join(LIB, 'score.js').replace(/\\/g, '/')).href
);

const key = process.argv[2] ?? 'catan';
const gw = getGateway(key);
const data = JSON.parse(readFileSync(join(HERE, '../../_src/board-games/static/data/flowchart-top500.json'), 'utf8'));
const games = data.games;
const steps = buildSteps(gw);
const pool = eligible(games, gw);

const esc = (v) => {
	const s = String(v ?? '');
	return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const header = [
	'first', 'themes', 'mechanics', 'players', 'complexity', 'playtime', 'setting', 'exact_matches',
	'pick', 'pick_id', 'score', 'pick_weight', 'pick_pop_rank', 'pick_minutes', 'pick_players',
	'matched_themes', 'matched_mechanics', 'pick_story_themes', 'runner_up', 'opposite', 'opposite_weight',
	'opposite_minutes', 'opposite_story_themes', 'opposite_target'
];
const rows = [header.join(',')];
const tally = new Map();
const oppTally = new Map();
let n = 0;
let zero = 0;
const mins = (g) => (g.playtime.com_min === g.playtime.pub ? `${g.playtime.pub}` : `${g.playtime.com_min}-${g.playtime.pub}`);

for (const first of ['theme', 'mechanic']) {
	for (const th of oneOrTwo(gw.themes))
		for (const me of oneOrTwo(gw.mechanics))
			for (const p of steps.players)
				for (const cx of steps.complexity)
					for (const t of steps.time)
						for (const s of steps.setting) {
							const c = { first, theme: th, mechanic: me, players: p.id, complexity: cx.id, time: t.id, setting: s.id };
							const [best, second] = recommend(games, c, steps, gw, 2);
							const opp = opposite(games, c, steps, gw, best);
							const exact = pool.filter((g) => matchesAll(g, c, steps)).length;
							if (!exact) zero++;
							n++;
							tally.set(best.game.name, (tally.get(best.game.name) ?? 0) + 1);
							if (opp) oppTally.set(opp.game.name, (oppTally.get(opp.game.name) ?? 0) + 1);
							const g = best.game;
							rows.push(
								[
									first, th.join(' + '), me.join(' + '), p.label, cx.label, t.label, s.label, exact,
									g.name, g.bgg_id, best.total.toFixed(1), g.weight, g.pop_rank, mins(g),
									`${g.min_players}-${g.max_players}`, best.matched.theme.join(' + '),
									best.matched.mechanic.join(' + '), g.story_themes.join(' + '), second?.game.name,
									opp?.game.name, opp?.game.weight, opp ? mins(opp.game) : '',
									opp?.game.story_themes.join(' + '),
									opp ? `weight ${opp.target.complexity.lo.toFixed(2)}-${opp.target.complexity.hi.toFixed(2)}; ${opp.target.time.label}` : ''
								]
									.map(esc)
									.join(',')
							);
						}
}
writeFileSync(join(HERE, `${gw.key}_outcomes.csv`), '﻿' + rows.join('\n') + '\n', 'utf8');

const top = [...tally].sort((a, b) => b[1] - a[1]);
const topOpp = [...oppTally].sort((a, b) => b[1] - a[1]);
console.log(`${gw.name}: ${n} paths, ${tally.size} distinct picks, ${oppTally.size} distinct opposites; paths with 0 exact matches: ${zero}`);
console.log('picks:', top.map(([k, v]) => `${k} ${v} (${((100 * v) / n).toFixed(1)}%)`).join('; '));
console.log('opposites (top 15):', topOpp.slice(0, 15).map(([k, v]) => `${k} ${v}`).join('; '));
