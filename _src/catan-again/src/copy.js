// The user's words, from their sketch (2026-11-30). Use them as written; do not edit wording here
// without the user's say-so. `todo` marks a gap the user still has to fill (shown in pink on the page).
// Changes, all the user's decisions (2026-11-30): "28%" -> "2.8%" (to match the data); "x games" = the
// standalone games in the user's BGG collection (39 distinct ids, public/data/collection.json); the first
// "...." = the threads and comments in the Reddit data (_analysis/reddit/README.md); "gems like ...." =
// Parks and Courtisans ("and" added by Claude to join the two names). Later the same day: the user's new
// sentence "my ungrateful friends won't even try the games with mechanics I know they'll like." joins the
// shelf box (capital M added, as it starts a sentence); the separate "Ungrateful friends..." box is gone.
// Round 3 (user): comma after "Catan to beginners"; the "and then" box deleted.
// Restyle (2026-11-30): key figures split out as { n } parts so they set in red serif; wording unchanged.

export const TITLE = { before: 'I don’t want to play ', catan: 'Catan', after: ' again.' };
export const BYLINE = 'By Akash Chindam for The Pudding Cup';

export const INTRO = [
	[{ t: 'There are ' }, { n: 'thousands' }, { t: ' of board games out there, and yet my friends love to beg to play Catan.' }],
	[
		{ t: 'My shelf holds ' },
		{ n: '39 games' },
		{
			t: ' but we’ve only ever played a fraction of them. My ungrateful friends won’t even try the games with mechanics I know they’ll like.'
		}
	],
	[
		{
			t: 'So why do people default to the same old games? Do they even statistically do that? It’s 2026. So I guess let’s ask reddit to find out.'
		}
	],
	[
		{ t: 'I scraped Reddit for ' },
		{ n: '21,894' },
		{ t: ' threads and ' },
		{ n: '671,974' },
		{
			t: ' comments to find out who the heck is still recommending Catan to beginners, with gems like Parks and Courtisans easily accessible now.'
		}
	]
];

export const REDDIT_HEADING = 'here’s what I found';
export const REDDIT = [
	[
		{
			t: 'I scraped r/boardgames for recommendation threads over the past 10 years, saving every comment. I then took a list of the top 4,300 games (from BGG) and counted the mentions of each one.'
		}
	],
	[{ t: 'I found that the top ' }, { n: '2.2%' }, { t: ' of games make up ' }, { n: '50%' }, { t: ' of all mentions.' }],
	[{ t: 'However, when compared to overall ranking...' }, { br: true }, { t: 'These ubiquitous games don’t even break the ' }, { n: 'top 100' }],
	[{ t: 'This is explained by an idea called ‘gateway games’' }]
];

export const GATEWAY = [
	[
		{ t: 'gateway games are those that make people realise there’s more to this hobby than snakes and ladders and monopoly. They have an ' },
		{ u: 'appealing theme' },
		{ t: ' and ' },
		{ u: 'approachable mechanics' },
		{ t: ' and are hence very popular, but rarely the best in the genre.' }
	],
	[{ t: 'Do you have a favorite?' }]
];

// Section 4, game details (the user's thumbnail "8 game details", 2026-11-30). <game>, <year> and <designer>
// are filled from public/data/game-stats.json. Apostrophes added by Claude in "let's" and "you've".
export const DETAILS = {
	statsLead: (game) => `${game} has the following stats.`,
	published: (game, year, designers) => `${game} published ${year} designed by ${designers}`,
	labels: {
		players: 'player count',
		complexity: 'complexity',
		time: 'play time',
		mechanics: 'Mechanics',
		theme: 'Theme'
	},
	handover: 'let’s find your new favorite. Pick your favorite part of the game you’ve chosen'
};

// Section 5, flowchart (the user's thumbnail "9 flowchart", 2026-11-30), as written.
export const FLOWCHART = {
	heading: 'Exploring',
	approved: 'Akash approved. This game is in my personal collection',
	note: 'Let’s find you some new games you haven’t tried before, starting with ones you have.',
	// shown on its own line in a dashed box, like the dotted options themselves (user, 2026-12-01)
	shelfBadge: 'On Akash’s shelf',
	noteDotted: 'Dotted options are not in your beginning game, in case you want to explore past those bounds.',
	// the hint when Next is pressed before answering the current question
	nudge: {
		first: 'Click on a category',
		theme: 'Click on a theme',
		mechanic: 'Click on a mechanic',
		players: 'Click on a player count',
		complexity: 'Click on a complexity',
		time: 'Click on a play time'
	},
	results: {
		best: 'Your best match',
		shelf: 'From Akash’s shelf',
		shelfAll: 'Matches everything you chose',
		shelfMiss: 'Doesn’t match: ',
		different: 'Something totally different',
		differentNote: 'Maybe you want to try something totally different than what you think you want'
	}
};
