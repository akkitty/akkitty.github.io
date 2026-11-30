// Data for the flowchart chapter: the top-500 game rows (flowchart-top500.json, fetched once) and the map
// from a gateway game's bgg_id (the story's `chosen`) to its key in reuse/flowchart/gateways.js.
import { GATEWAYS } from '../../reuse/flowchart/gateways.js';

const base = import.meta.env.BASE_URL;
export const asset = (path) => `${base}${String(path).replace(/^\//, '')}`;

let cache = null;
export function loadFlowGames() {
	const json = (f) => fetch(asset(`data/${f}`)).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${f}: ${r.status}`))));
	// the short one-line descriptions written for the bubble map (200 of the 500 games have one)
	const blurbs = json('bubble-games.json')
		.then((b) => new Map((Array.isArray(b) ? b : (b.games ?? [])).map((g) => [g.bgg_id, g.description])))
		.catch(() => new Map());
	// the author's own collection (ids only): those games get an "Akash approved" sticker
	const owned = json('collection.json')
		.then((c) => new Set((c.games ?? []).map((g) => g.bgg_id)))
		.catch(() => new Set());
	cache ??= Promise.all([json('flowchart-top500.json'), blurbs, owned]).then(([d, desc, mine]) =>
		d.games.map((g) => ({ ...g, blurb: desc.get(g.bgg_id) ?? null, owned: mine.has(g.bgg_id) }))
	);
	cache.catch(() => (cache = null));
	return cache;
}

const KEY_BY_ID = new Map(Object.entries(GATEWAYS).map(([k, g]) => [g.id, k]));
/** bgg_id -> gateway key; null (no pick) or unknown -> 'catan'. */
export const gatewayKey = (id) => KEY_BY_ID.get(id) ?? 'catan';
