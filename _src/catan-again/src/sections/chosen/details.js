// game-stats.json (scripts/build_game_stats.py): the nine gateway games' details, keyed by gateway key.
// loadGameStats() -> Promise<Map<bgg_id, stats>>. Fetched once.
const url = `${import.meta.env.BASE_URL}data/game-stats.json`;
let cache = null;

export function loadGameStats() {
	cache ??= fetch(url)
		.then((r) => (r.ok ? r.json() : Promise.reject(new Error(`game-stats.json: ${r.status}`))))
		.then((d) => new Map(Object.values(d.games).map((g) => [g.bgg_id, g])));
	cache.catch(() => (cache = null));
	return cache;
}

const nf = new Intl.NumberFormat('en');
export const fmt = (n) => nf.format(n);

/** "2–5" or "4". */
export const range = (a, b) => (a === b || b == null ? `${a}` : `${a}–${b}`);
