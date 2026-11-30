// Scraping Reddit, drawn: a feed of comment shapes streams up past a marker, and the board game named
// in each one is picked out as it passes. The comments are drawn, not real (no usernames, no quotes);
// the names are the 30 most-mentioned games in public/data/reddit-mentions.json, in that order.
// One CSS loop (linear, it is a constant stream) with every pick on the same clock, so it all stays in
// step on the compositor. Reduced motion: the feed stands still with a few names picked.
import { memo } from 'react';

export const CARD_H = 76;
export const CARD_GAP = 10;
const PITCH = CARD_H + CARD_GAP;
const N = 14;
const PERIOD = 26; // seconds for one loop

// Word-shape widths per card (Claude's drawing): [first line], [before name, after name]
const SHAPES = [
	[72, 18, 30],
	[58, 26, 12],
	[80, 10, 34],
	[64, 30, 0],
	[50, 14, 24],
	[76, 22, 16],
	[60, 0, 38]
];

function RedditFeed({ names, height, running }) {
	if (!names?.length || !height) return null;
	const L = N * PITCH;
	const markY = Math.round(height * 0.42);
	const cards = Array.from({ length: N }, (_, i) => {
		const name = names[i % names.length];
		const center = i * PITCH + CARD_H / 2;
		const tCross = ((((center - markY) / L) % 1) + 1) % 1;
		return { i, name, shape: SHAPES[i % SHAPES.length], delay: ((tCross - 1) * PERIOD).toFixed(2) };
	});
	const list = (copy) =>
		cards.map((c) => (
			<li key={`${copy}-${c.i}`} className="rf-card" style={{ height: CARD_H }}>
				<span className="rf-avatar" />
				<span className="rf-lines">
					<span className="rf-word" style={{ width: `${c.shape[0]}%` }} />
					<span className="rf-row">
						{c.shape[1] > 0 && <span className="rf-word" style={{ width: `${c.shape[1]}%` }} />}
						<span className="rf-name" style={{ animationDelay: `${c.delay}s` }} translate="no">
							{c.name}
						</span>
						{c.shape[2] > 0 && <span className="rf-word" style={{ width: `${c.shape[2]}%` }} />}
					</span>
				</span>
			</li>
		));
	return (
		<div className={`rf${running ? ' rf-running' : ''}`} style={{ height, '--rf-period': `${PERIOD}s`, '--rf-loop': `${-L}px` }}>
			<span className="rf-mark" style={{ top: markY }} />
			<ul className="rf-track">
				{list('a')}
				{list('b')}
			</ul>
		</div>
	);
}

export default memo(RedditFeed);
