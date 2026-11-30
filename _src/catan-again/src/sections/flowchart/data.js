// Data for the flowchart chapter: the top-500 game rows (flowchart-top500.json, fetched once) and the map
// from a gateway game's bgg_id (the story's `chosen`) to its key in reuse/flowchart/gateways.js.
import { GATEWAYS } from '../../reuse/flowchart/gateways.js';

const base = import.meta.env.BASE_URL;
export const asset = (path) => `${base}${String(path).replace(/^\//, '')}`;

let cache = null;
export function loadFlowGames() {
	cache ??= fetch(asset('data/flowchart-top500.json'))
		.then((r) => (r.ok ? r.json() : Promise.reject(new Error(`flowchart-top500.json: ${r.status}`))))
		.then((d) => d.games);
	cache.catch(() => (cache = null));
	return cache;
}

const KEY_BY_ID = new Map(Object.entries(GATEWAYS).map(([k, g]) => [g.id, k]));
/** bgg_id -> gateway key; null (no pick) or unknown -> 'catan'. */
export const gatewayKey = (id) => KEY_BY_ID.get(id) ?? 'catan';
