// Enumerate every distinct flowchart path for one gateway and write <gateway>_outcomes.csv for vetting.
// Uses the site's own scoring code, so the table always matches the page.
//   node enumerate_outcomes.mjs                (Catan)
//   node enumerate_outcomes.mjs azul           (any key in gateways.js)
//   node enumerate_outcomes.mjs all            (all 9; also writes summary.csv and picks_needing_images.json)
// A path = first category (4) x theme picks x mechanic picks x players x complexity x time. Only the first
// category changes the score (it gets extra weight); the order of the later steps doesn't.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const LIB = join(HERE, '../../_src/board-games/src/lib/flowchart');
const imp = (f) => import(new URL('file:///' + join(LIB, f).replace(/\\/g, '/')).href);
const { GATEWAYS } = await imp('gateways.js');
const { start, CATEGORIES } = await imp('flow.js');
const { oneOrTwo } = await imp('options.js');
const { recommend, opposite, matchesAll, eligible } = await imp('score.js');

const data = JSON.parse(readFileSync(join(HERE, '../../_src/board-games/static/data/flowchart-top500.json'), 'utf8'));
const games = data.games;

const esc = (v) => {
	const s = String(v ?? '');
	return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const mins = (g) => (g.playtime.com_min === g.playtime.pub ? `${g.playtime.pub}` : `${g.playtime.com_min}-${g.playtime.pub}`);
const header = [
	'first', 'themes', 'mechanics', 'players', 'complexity', 'playtime', 'exact_matches',
	'pick', 'pick_id', 'score', 'pick_weight', 'pick_pop_rank', 'pick_minutes', 'pick_players',
	'matched_themes', 'near_themes', 'matched_mechanics', 'pick_story_themes', 'runner_up', 'opposite', 'opposite_id',
	'opposite_weight', 'opposite_minutes', 'opposite_story_themes', 'opposite_target'
];

function run(key) {
	const { gateway: gw, steps } = start(key);
	const pool = eligible(games, gw);
	const rows = [header.join(',')];
	const tally = new Map();
	const oppTally = new Map();
	const ids = new Set();
	let n = 0;
	let zero = 0;
	for (const first of CATEGORIES)
		for (const th of oneOrTwo(gw.themes))
			for (const me of oneOrTwo(gw.mechanics))
				for (const p of steps.players)
					for (const cx of steps.complexity)
						for (const t of steps.time) {
							const c = { first, theme: th, mechanic: me, players: p.id, complexity: cx.id, time: t.id };
							const [best, second] = recommend(games, c, steps, gw, 2);
							const opp = opposite(games, c, steps, gw, best);
							const exact = pool.filter((g) => matchesAll(g, c, steps, gw)).length;
							if (!exact) zero++;
							n++;
							tally.set(best.game.name, (tally.get(best.game.name) ?? 0) + 1);
							ids.add(best.game.bgg_id);
							if (opp) {
								oppTally.set(opp.game.name, (oppTally.get(opp.game.name) ?? 0) + 1);
								ids.add(opp.game.bgg_id);
							}
							const g = best.game;
							rows.push(
								[
									first, th.join(' + '), me.join(' + '), p.label, cx.label, t.label, exact,
									g.name, g.bgg_id, best.total.toFixed(1), g.weight, g.pop_rank, mins(g),
									`${g.min_players}-${g.max_players}`, best.matched.theme.join(' + '), best.matched.near.join(' + '),
									best.matched.mechanic.join(' + '), g.story_themes.join(' + '), second?.game.name,
									opp?.game.name, opp?.game.bgg_id, opp?.game.weight, opp ? mins(opp.game) : '',
									opp?.game.story_themes.join(' + '),
									opp ? `weight ${opp.target.complexity.lo.toFixed(2)}-${opp.target.complexity.hi.toFixed(2)}; ${opp.target.time.label}` : ''
								]
									.map(esc)
									.join(',')
							);
						}
	writeFileSync(join(HERE, `${gw.key}_outcomes.csv`), '﻿' + rows.join('\n') + '\n', 'utf8');
	const top = [...tally].sort((a, b) => b[1] - a[1]);
	const topOpp = [...oppTally].sort((a, b) => b[1] - a[1]);
	const pc = (v) => ((100 * v) / n).toFixed(1);
	console.log(`\n${gw.name}: ${n} paths, ${tally.size} distinct picks, ${oppTally.size} distinct opposites; 0 exact matches on ${zero}`);
	console.log('  picks:', top.slice(0, 12).map(([k, v]) => `${k} ${pc(v)}%`).join('; '));
	console.log('  opposites:', topOpp.slice(0, 6).map(([k, v]) => `${k} ${pc(v)}%`).join('; '));
	return {
		key: gw.key, name: gw.name, paths: n, distinct: tally.size, top: top[0][0], topShare: +pc(top[0][1]),
		second: top[1]?.[0], secondShare: top[1] ? +pc(top[1][1]) : 0, top10Share: +pc(top.slice(0, 10).reduce((a, x) => a + x[1], 0)),
		opposites: oppTally.size, topOpp: topOpp[0]?.[0], topOppShare: topOpp[0] ? +pc(topOpp[0][1]) : 0, zeroExact: zero, ids
	};
}

const arg = process.argv[2] ?? 'catan';
const keys = arg === 'all' ? Object.keys(GATEWAYS) : [arg];
const out = keys.map(run);
if (arg === 'all') {
	const cols = ['key', 'name', 'paths', 'distinct', 'top', 'topShare', 'second', 'secondShare', 'top10Share', 'opposites', 'topOpp', 'topOppShare', 'zeroExact'];
	writeFileSync(join(HERE, 'summary.csv'), [cols.join(','), ...out.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n') + '\n');
	const all = [...new Set(out.flatMap((r) => [...r.ids]))].sort((a, b) => a - b);
	writeFileSync(join(HERE, 'picks_needing_images.json'), JSON.stringify(all) + '\n');
	console.log(`\n${all.length} distinct games appear as a pick or an opposite across all 9 gateways`);
}
