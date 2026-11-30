// The nine gateway games (gateway-graphs.json order: Catan, Ticket to Ride, Pandemic, ...), joined with the
// bubble map's theme and box art (bubble-games.json). Used by chapter 3 (the picker and the 3D bubbles) and
// chapter 4 (the chosen bubble). Fetched once.
//
// -> Promise<[{ id, name, src, aspect, theme, fill, gem }]>
//   fill: the bubble's flat theme colour (tokens.css); gem: its gem colour in the arch's sockets.

export const CATAN = 13; // the default when the reader scrolls on without choosing

const base = import.meta.env.BASE_URL;
const url = (path) => `${base}${path.replace(/^\//, '')}`;

// Gem colours for the three party games (one flat party colour on the bubbles, but eight gems should
// differ): blue, red and the party purple. Horror's near-black would read as an empty socket in the stone,
// so its gem is a lighter smoky charcoal. (Same rule as the board-games site.)
const PARTY_GEMS = ['#3a7fd0', '#e4483b', '#8a52c4'];
const HORROR_GEM = '#4a4250';

let cache = null;

export function loadGatewayGames() {
	cache ??= Promise.all(
		['data/gateway-graphs.json', 'data/bubble-games.json'].map((f) =>
			fetch(url(f)).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${f}: ${r.status}`))))
		)
	).then(([graphs, bubbles]) => {
		const byId = new Map(bubbles.map((b) => [b.bgg_id, b]));
		const css = getComputedStyle(document.documentElement);
		const token = (name, fallback) => css.getPropertyValue(name).trim() || fallback;
		let party = 0;
		const games = [];
		for (const g of graphs.gateway) {
			const b = byId.get(g.bgg_id);
			if (!b?.box) continue;
			const theme = b.main_theme;
			const fill = theme === 'party' ? token('--theme-party-solid', '#8a52c4') : token(`--theme-${theme}`, '#8a7f72');
			games.push({
				id: g.bgg_id,
				name: g.name,
				src: url(b.box),
				aspect: b.box_w / b.box_h,
				w: b.box_w,
				h: b.box_h,
				theme,
				fill,
				gem: theme === 'party' ? PARTY_GEMS[party++ % 3] : theme === 'horror' ? HORROR_GEM : fill
			});
		}
		return games;
	});
	cache.catch(() => (cache = null));
	return cache;
}
