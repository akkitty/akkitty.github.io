// The opening's words. On-screen text is the author's, copied as written from
// _vision/storyboard.md ("### 1. Opening"). Do not edit wording here without the author.

export const TEXT = {
	thought: 'what board games does akki want to bring to board game night?',
	arrive:
		"I've been looking forward to game night the whole month guys, I thought this finals week would be my final week. so what do we feel like playing?",
	friend: "dude my brain is kind of fried today to learn any new rules. why don't we just play catan?",
	catan: 'catan?',
	final: " I don't want to play catan again"
};

// The meeple's short description of each game: TODO, the author will write them.
// Fill in DESCRIPTIONS['Azul'] = '...' and the placeholder disappears.
export const DESCRIPTIONS = {};
export const describe = (game) => DESCRIPTIONS[game] ?? `[description of ${game} — TODO]`;

// The 20 shelf games, the author's list and spelling.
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
	'Roll for the Galaxy',
	'San Francisco',
	'Sky Team',
	'Sushi Go Party!',
	'Terraforming Mars',
	'Wingspan',
	'WordARound'
];

// Long names go on the flat boxes so their labels stay readable.
export const FLAT = [
	'Century: Golem Edition',
	'Camel Up 2nd Edition',
	'Terraforming Mars',
	'Roll for the Galaxy',
	'Sushi Go Party!',
	'San Francisco'
];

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
