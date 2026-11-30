// Per-gateway config for the recommendation flowchart (sections 6, 7 and 9). DRAFT.
//
// - `themes` / `mechanics`: the user's curated table (storyboard section 9, "Curated themes and mechanics"),
//   spelled exactly as in the BGG data (all 9 games checked by _analysis/flowchart/build_flowchart_data.py:
//   every name exists in the data and is tagged on that game; "TableauBuilding" is BGG's own spelling).
// - `weight`, `players`, `playtime`: from the 2021 BGG data (static/data/flowchart-top500.json).
//   playtime.pub = publisher's listed time; com_min / com_max = community-voted range (com_max always equals pub).
// - `themeStory`: which bubble-map theme each curated theme belongs to (Claude's mapping, same as
//   TAG_TO_STORY in build_flowchart_data.py). A game without the exact BGG tag but with that bubble-map theme
//   gets half credit, so e.g. Bohnanza (Farming; user's themes nature + economic) counts half for "Economic".
// - `themeRelated` (optional): other BGG theme tags close to a curated theme (Claude's choice); a game with one
//   of them also gets half credit. Used where the curated theme has few or no other games (Medical, Spies,
//   Food), so the theme step doesn't hand every path to the same handful of games.
// - `storyThemes`: the user's bubble-map themes for the game (main, sub), from scripts/data/board_game_themes.csv.
// - `family`: spin-offs and versions of the same game in the top 500. They are never recommended
//   (user, 2026-11-29). Every gateway game is excluded from every flowchart too.
// - `timeBands` (optional): overrides the default playtime ladder in options.js (used for the short games).
//
// Switch the dev page with ?game=<key>, e.g. /dev/flowchart?game=azul.

export const GATEWAYS = {
	catan: {
		id: 13,
		name: 'Catan',
		themes: ['Economic'],
		themeStory: { Economic: 'economic' },
		mechanics: ['Dice Rolling', 'Negotiation', 'Network and Route Building', 'Trading', 'Variable Set-up'],
		weight: 2.31,
		players: { min: 3, max: 4, best: 4, good: [3, 4] },
		playtime: { pub: 120, com_min: 60, com_max: 120 },
		storyThemes: ['economic', 'nature'],
		family: [278] // Catan Card Game
	},
	carcassonne: {
		id: 822,
		name: 'Carcassonne',
		themes: ['City Building', 'Medieval'],
		themeStory: { 'City Building': 'economic', Medieval: 'history' },
		mechanics: ['Area Majority / Influence', 'Map Addition', 'Tile Placement'],
		weight: 1.91,
		players: { min: 2, max: 5, best: 2, good: [2, 3, 4] },
		playtime: { pub: 45, com_min: 30, com_max: 45 },
		storyThemes: ['nature', 'history'],
		family: [4390, 7717] // Hunters and Gatherers, The Castle
	},
	'ticket-to-ride': {
		// Plain Ticket to Ride (user, 2026-11-29). The curated table names Europe; its themes and mechanics are all
		// tagged on plain Ticket to Ride too. Europe stays excluded as a spin-off.
		id: 9209,
		name: 'Ticket to Ride',
		themes: ['Trains'],
		themeStory: { Trains: 'economic' },
		themeRelated: { Trains: ['Transportation'] },
		mechanics: ['End Game Bonuses', 'Hand Management', 'Network and Route Building', 'Push Your Luck'],
		weight: 1.84,
		players: { min: 2, max: 5, best: 4, good: [2, 3, 4, 5] },
		playtime: { pub: 60, com_min: 30, com_max: 60 },
		storyThemes: ['history', 'economic'],
		family: [14996, 31627, 21348] // Europe, Nordic Countries, Märklin
	},
	pandemic: {
		id: 30549,
		name: 'Pandemic',
		themes: ['Medical'],
		themeStory: { Medical: null },
		// No other top-500 game is tagged Medical, so the nearest tags count half (Claude's choice).
		themeRelated: { Medical: ['Biology', 'Environmental'] },
		mechanics: ['Action Points', 'Cooperative Game', 'Hand Management', 'Variable Player Powers'],
		weight: 2.41,
		players: { min: 2, max: 4, best: 4, good: [2, 3, 4] },
		playtime: { pub: 45, com_min: 45, com_max: 45 },
		storyThemes: ['horror', 'nature'],
		// Legacy Season 1 and 2, The Cure, Iberia, Reign of Cthulhu
		family: [161936, 221107, 150658, 198928, 192153]
	},
	splendor: {
		id: 148228,
		name: 'Splendor',
		themes: ['Economic'],
		themeStory: { Economic: 'economic' },
		mechanics: ['Race', 'Set Collection', 'TableauBuilding'],
		weight: 1.8,
		players: { min: 2, max: 4, best: 3, good: [2, 3, 4] },
		playtime: { pub: 30, com_min: 30, com_max: 30 },
		storyThemes: ['economic', 'history'],
		family: []
	},
	azul: {
		id: 230802,
		name: 'Azul',
		themes: ['Art'],
		themeStory: { Art: 'art' },
		mechanics: ['Pattern Building', 'Set Collection', 'Tile Placement'],
		weight: 1.76,
		players: { min: 2, max: 4, best: 2, good: [2, 3, 4] },
		playtime: { pub: 45, com_min: 30, com_max: 45 },
		storyThemes: ['art', 'history'],
		family: [256226, 287954] // Stained Glass of Sintra, Summer Pavilion
	},
	codenames: {
		id: 178900,
		name: 'Codenames',
		themes: ['Spies/Secret Agents'],
		themeStory: { 'Spies/Secret Agents': null },
		themeRelated: { 'Spies/Secret Agents': ['Murder/Mystery', 'Mystery / Cri', 'Polic', 'Mafia'] },
		mechanics: ['Communication Limits', 'Deduction', 'Team-Based Game'],
		weight: 1.28,
		players: { min: 2, max: 8, best: 6, good: [4, 5, 6, 7, 8] },
		playtime: { pub: 15, com_min: 15, com_max: 15 },
		storyThemes: ['party', 'war'],
		family: [198773, 224037], // Pictures, Duet
		timeBands: 'short'
	},
	'sushi-go': {
		id: 133473,
		name: 'Sushi Go!',
		themes: ['Food / Cooking'],
		themeStory: { 'Food / Cooking': null },
		themeRelated: { 'Food / Cooking': ['Farming', 'Gardening', 'Pub, Bars, Bistros...'] },
		mechanics: ['Drafting', 'Set Collection', 'Simultaneous Action Selection'],
		weight: 1.16,
		players: { min: 2, max: 5, best: 4, good: [3, 4, 5] },
		playtime: { pub: 15, com_min: 15, com_max: 15 },
		storyThemes: ['party', 'economic'],
		family: [192291], // Sushi Go Party!
		timeBands: 'short'
	},
	'love-letter': {
		id: 129622,
		name: 'Love Letter',
		themes: ['Renaissance'],
		themeStory: { Renaissance: 'history' },
		mechanics: ['Deduction', 'Hand Management', 'Player Elimination', 'Score-and-Reset Game'],
		weight: 1.19,
		players: { min: 2, max: 4, best: 4, good: [3, 4] },
		playtime: { pub: 20, com_min: 20, com_max: 20 },
		storyThemes: ['party', 'history'],
		family: [],
		timeBands: 'short'
	}
};

/**
 * Dotted options (the user's sketch: "dotted squares are mechanics or themes NOT in the chosen game"), offered
 * after the gateway's own on the mechanics and theme steps. Claude suggested these (the commonest tags the
 * gateway lacks among eligible games within 0.8 weight of it); the user accepted them as they are (2026-11-30).
 * Single-theme gateways get no dotted themes (the user's rule): their theme step stays skipped. Spelled
 * exactly as in the BGG data.
 */
export const DOTTED = {
	catan: { mechanics: ['Drafting', 'Variable Player Powers', 'Cooperative Game'] },
	carcassonne: { mechanics: ['Dice Rolling', 'Drafting', 'Cooperative Game'], themes: ['Fantasy', 'Animals'] },
	'ticket-to-ride': { mechanics: ['Set Collection', 'Drafting', 'Dice Rolling'] },
	pandemic: { mechanics: ['Dice Rolling', 'Drafting', 'Deck, Bag, and Pool Building'] },
	splendor: { mechanics: ['Hand Management', 'Drafting', 'Dice Rolling'] },
	azul: { mechanics: ['Drafting', 'Hand Management', 'Push Your Luck'] },
	codenames: { mechanics: ['Hand Management', 'Betting and Bluffing', 'Push Your Luck'] },
	'sushi-go': { mechanics: ['Hand Management', 'Betting and Bluffing', 'Push Your Luck'] },
	'love-letter': { mechanics: ['Set Collection', 'Betting and Bluffing', 'Push Your Luck'] }
};

export const DEFAULT_GATEWAY = 'catan';

/** Games the user doesn't want recommended, as a pick or an opposite, from any gateway (the user's rule). */
export const NEVER_RECOMMEND = {
	// all the user's, 2026-11-30
	140: 'Pit',
	2511: 'Sherlock Holmes Consulting Detective: The Thames Murders & Other Cases',
	239188: 'Chronicles of Crime',
	117959: 'Las Vegas',
	173090: 'The Game'
};

/** Never recommended from any gateway: all gateway games, their families and NEVER_RECOMMEND. */
export const EXCLUDED_IDS = new Set([
	...Object.values(GATEWAYS).flatMap((g) => [g.id, ...g.family]),
	...Object.keys(NEVER_RECOMMEND).map(Number)
]);

/** @param {string | null | undefined} key */
export function getGateway(key) {
	const k = key && key in GATEWAYS ? key : DEFAULT_GATEWAY;
	const gw = GATEWAYS[/** @type {keyof typeof GATEWAYS} */ (k)];
	const d = /** @type {Record<string, {mechanics?: string[], themes?: string[]}>} */ (DOTTED)[k] ?? {};
	return {
		key: k,
		...gw,
		dottedMechanics: (d.mechanics ?? []).filter((m) => !gw.mechanics.includes(m)),
		// never on a single-theme gateway (the user's rule, 2026-11-30)
		dottedThemes: gw.themes.length === 1 ? [] : (d.themes ?? []).filter((t) => !gw.themes.includes(t))
	};
}
