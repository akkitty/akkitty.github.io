// The chosen game's stats as the chapter's text boxes (the user's sketch, right column, top to bottom).
// Wording from DETAILS in copy.js; numbers from game-stats.json. Short captions under the numbers
// ("best", "min", "r/boardgames", "BGG rank", "owners on BGG") are Claude's.
import { DETAILS } from '../../copy.js';
import { BggMark, Brains, Clocks, Meeples, OwnersGlobe, RedditMark } from './Icons.jsx';
import { fmt, range } from './details.js';

const L = DETAILS.labels;

export function statSteps(g) {
	const designers = g.designers.join(' and ');
	const time = range(g.com_min_playtime, g.com_max_playtime);
	const players = range(g.min_players, g.max_players);
	return [
		<div key="lead" translate="no">
			<p className="ch-lead">{DETAILS.statsLead(g.name)}</p>
			<p>{DETAILS.published(g.name, g.year_published, designers)}</p>
		</div>,

		<div key="numbers" className="ch-figs">
			<div className="ch-fig">
				<h3 className="ch-label cap">{L.players}</h3>
				<Meeples min={g.min_players} max={g.max_players} best={g.best_players} />
				<p className="ch-num">
					{players} <span className="ch-cap">· best {g.best_players}</span>
				</p>
			</div>
			<div className="ch-fig">
				<h3 className="ch-label cap">{L.complexity}</h3>
				<Brains weight={g.weight} uid={`w${g.bgg_id}`} />
				<p className="ch-num">
					{g.weight.toFixed(2)} <span className="ch-cap">/ 5</span>
				</p>
			</div>
			<div className="ch-fig">
				<h3 className="ch-label cap">{L.time}</h3>
				<Clocks minutes={g.com_max_playtime || g.mfg_playtime} />
				<p className="ch-num">
					{time} <span className="ch-cap">min</span>
				</p>
			</div>
		</div>,

		<p key="desc" className="ch-desc">
			{g.description}
		</p>,

		<div key="counts" className="ch-counts">
			<div className="ch-count">
				<RedditMark />
				<p>
					<span className="ch-num">{fmt(g.rec_comments)}</span>
					<span className="ch-cap">r/boardgames recommendations</span>
				</p>
			</div>
			<div className="ch-count">
				<BggMark />
				<p>
					<span className="ch-num">#{fmt(g.bgg_rank)}</span>
					<span className="ch-cap">BGG rank</span>
				</p>
			</div>
			<div className="ch-count ch-owners">
				<OwnersGlobe count={g.owners_scale} />
				<p>
					<span className="ch-num">{fmt(g.num_owned)}</span>
					<span className="ch-cap">owners on BGG · {g.owners_scale} of 10</span>
				</p>
			</div>
		</div>,

		<div key="chips" className="ch-chipsets">
			<div>
				<h3 className="ch-label cap">{L.mechanics}</h3>
				<ul className="ch-chips">
					{g.mechanics.map((m) => (
						<li key={m}>{m}</li>
					))}
				</ul>
			</div>
			<div>
				<h3 className="ch-label cap">{L.theme}</h3>
				<ul className="ch-chips is-theme">
					{g.themes.map((m) => (
						<li key={m}>{m}</li>
					))}
				</ul>
			</div>
		</div>
	];
}
