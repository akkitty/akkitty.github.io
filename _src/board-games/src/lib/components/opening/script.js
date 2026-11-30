// The opening's words. On-screen text is the author's, copied as written from
// _vision/storyboard.md ("### 1. Opening"). Do not edit wording here without the author.

export const TEXT = {
	thought: 'what board games does akki want to bring to board game night?',
	arrive:
		"I’ve been looking forward to game night the whole month guys, I thought this finals week would be my final week. so what do we feel like playing?",
	friend: "dude my brain is kind of fried today to learn any new rules. why don’t we just play catan?",
	catan: 'catan?',
	final: " I don’t want to play catan again"
};

// The meeple's short description of each game, copied as written from the user's board_game_themes.csv
// (the bubble map's game list, scripts/data/board_game_themes.csv). The CSV has 12 of the 20 shelf games;
// the other 8 keep the TODO placeholder until the user writes them.
export const DESCRIPTIONS = {
	"Avalon": "A hidden-role game set in Camelot where Arthur’s loyal knights complete quests while Mordred’s minions sabotage them.",
	"Azul": "Players draft colourful tiles from shared factory displays to decorate a Portuguese palace wall, losing points for tiles they waste.",
	"Carcassone": "Players draw and place landscape tiles to build a medieval French countryside, scoring cities, roads, monasteries and fields with their meeples.",
	"Citadels": "Players secretly choose characters like the Assassin, Thief and Architect each round to collect gold and build a city.",
	"Codenames": "Two teams of spies race to find their agents on a grid of words, guided by one-word clues from their spymaster.",
	"Everdell": "Woodland critters build a city in the valley of Everdell, placing workers to gather resources and play construction and critter cards.",
	"Hanabi": "A cooperative card game where players hold their cards facing outward and give limited clues to build a fireworks display.",
	"No Thanks!": "A simple card game where players pay chips to avoid taking cards worth negative points.",
	"Race for the Galaxy": "Players build galactic empires with cards representing worlds and technologies, secretly choosing which phases happen each round.",
	"Sushi Go Party!": "An expanded Sushi Go! for up to eight players, letting the group choose which sushi dishes are on the menu.",
	"Terraforming Mars": "Corporations compete to make Mars habitable by raising temperature and oxygen and placing oceans, cities and greenery using project cards.",
	"Wingspan": "Bird enthusiasts attract birds to wildlife habitats, chaining their abilities to lay eggs, gather food and score points.",
};
export const describe = (game) => DESCRIPTIONS[game] ?? `[description of ${game} — TODO]`;

// The 20 shelf games, the author's list and spelling. Race for the Galaxy, and Codenames replace
// Roll for the Galaxy and WordARound; Sushi Go Party! stays (the photo is the Party tin) (user, 2026-11-29: the shelf uses the photographed games).
export const GAMES = [
	'Avalon',
	'Azul',
	'Camel Up 2nd Edition',
	'Carcassone',
	'Century: Golem Edition',
	'Citadels',
	'Courtisans',
	'Dune: Imperium',
	'Everdell',
	'Hanabi',
	'Giza',
	'No Thanks!',
	'Parks',
	'Race for the Galaxy',
	'San Francisco',
	'Sky Team',
	'Sushi Go Party!',
	'Terraforming Mars',
	'Wingspan',
	'Codenames'
];

// The games that lie flat on the shelf (in stacks); the rest stand like books. Chosen from the real
// box sizes: the longest box (San Francisco, too tall to stand), two more long ones under it, and
// the small boxes. Layout in timeline.js (TIERS).
export const FLAT = ['San Francisco', 'Wingspan', 'Giza', 'Sky Team', 'Parks', 'No Thanks!', 'Hanabi'];

export const PICKS = 4;

// UI wording written by Claude (not the author's); flagged for review.
export const UI = {
	pickHint: (n) => `Choose ${PICKS} games · ${n}/${PICKS}`,
	auto: 'Auto-play',
	next: 'Next',
	back: 'Back',
	replay: 'Replay'
};

// Screen-reader descriptions of each beat, written by Claude to describe the pictures. For review.
export const SR = {
	pick: 'Beat 1 of 6. A blue wooden meeple stands in front of a tall shelf of board games. Choose 4 games from the shelf; each game is a button.',
	pluck: (games) =>
		`Beat 2 of 6. A giant paper hand plucks the chosen games, ${games.join(', ')}, from the shelf and stacks them on the meeple's outstretched arms.`,
	walk: 'Beat 3 of 6. The meeple wobbles side to side over to a table, like a doll moved by a child. A green meeple and a red meeple are already sitting there; the blue meeple stands at the head.',
	place: (game, i) => `Beat 4 of 6. The hand puts ${game} on the table (game ${i + 1} of 4).`,
	friend: 'Beat 5 of 6. The green meeple speaks.',
	catan: 'The blue meeple repeats the word, and a Catan box glitches onto the table like something out of a horror film.',
	final: 'Beat 6 of 6. Close-up of the blue meeple, head in its hands.'
};
