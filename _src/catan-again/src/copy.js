// The user's words, from their sketch (2026-11-30). Use them as written; do not edit wording here
// without the user's say-so. `todo` marks a gap the user still has to fill (shown in pink on the page).
// Only change made: "28%" -> "2.8%" (the user's decision, 2026-11-30, to match the data).

export const TITLE = { before: "I don't want to play ", catan: 'Catan', after: ' again.' };

export const INTRO = [
	[{ t: 'There are thousands of board games out there, and yet my friends love to beg to play Catan.' }],
	[
		{ t: 'My shelf holds ' },
		{ todo: 'x' },
		{ t: ' games but we’ve only ever played a fraction of them.' }
	],
	[{ t: 'Ungrateful friends. I even buy games with mechanics they’ll enjoy!' }],
	[
		{
			t: 'So why do people default to the same old games? Do they even statistically do that? It’s 2026. So I guess let’s ask reddit to find out.'
		}
	],
	[
		{ t: 'I scraped Reddit for ' },
		{ todo: '....' },
		{ t: ' to find out who the heck is still recommending Catan to beginners with gems like ' },
		{ todo: '....' },
		{ t: ' easily accessible now.' }
	]
];

export const REDDIT_HEADING = 'here’s what I found';
export const REDDIT = [
	[
		{
			t: 'I scraped r/boardgames for recommendation threads over the past 10 years, saving every comment. I then took a list of the top 2000 games (from BGG) and counted the mentions of each one.'
		}
	],
	[{ t: 'I found that the top 2.8% of games make up 50% of all mentions.' }],
	[{ t: 'However, when compared to the games overall ranking...' }],
	[{ t: 'and then' }],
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

export const CHOSEN = [[{ todo: 'yet to do' }]];
