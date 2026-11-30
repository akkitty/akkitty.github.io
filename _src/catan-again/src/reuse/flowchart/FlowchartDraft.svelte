<!--
	DRAFT recommendation flowchart (sections 6, 7 and 9), for the user to vet. Data-driven: the gateway game
	comes from gateways.js, the step order from flow.js / options.js, matching and scoring from score.js.
	Every visible word here is Claude's placeholder wording (see NEXT.md, "Not the user's").

	<FlowchartDraft gatewayKey="catan" games={rows} />                  asks which category to start from
	<FlowchartDraft gatewayKey="catan" first="length" games={rows} />   starts from section 5's pick
	`first` takes theme | mechanic | complexity | time, or section 5's ids themes | mechanics | complexity | length.
-->
<script>
	import { tick } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import { asset } from '$app/paths';
	import { start, CATEGORIES } from './flow.js';
	import { gameRange, stepOrder, normaliseCategory, singleTheme } from './options.js';
	import { recommend, opposite, matchesAll, eligible, nearVia, MAX_POINTS, POINTS, FINAL_OPTIONS } from './score.js';
	import RadarChart from './RadarChart.svelte';

	let { gatewayKey = 'catan', first = null, games = [] } = $props();

	// The parent re-mounts this component ({#key}) when the gateway or first category changes.
	const flow = $derived(start(gatewayKey, first));
	const gw = $derived(flow.gateway);
	const steps = $derived(flow.steps);
	const pool = $derived(eligible(games, gw));
	/** The gateway game's own data row, for its radar chart (it is never in `pool`). */
	const gwGame = $derived(games.find((g) => g.bgg_id === gw.id) ?? null);
	const given = $derived(flow.first); // first category handed in by the story (step 1 then skipped)

	const CAT_LABEL = { theme: 'Theme', mechanic: 'Mechanics', complexity: 'Complexity', time: 'Length' };
	const MULTI = ['theme', 'mechanic'];

	/** @type {Record<string, any>} */
	let vals = $state({});
	/** Unconfirmed picks for the "one or two" steps. */
	let draft = $state({ theme: /** @type {string[]} */ ([]), mechanic: /** @type {string[]} */ ([]) });

	const firstCat = $derived(given ?? normaliseCategory(vals.first));
	// Step keys in order: 'first' (unless given), then the categories in flow order, players last.
	// A single-theme gateway has no theme step: its theme is in flow.preset (options.js presetChoices).
	const ORDER = $derived([...(given ? [] : ['first']), ...(firstCat ? stepOrder(firstCat, gw) : [])]);
	const catLabel = (id) => (id === 'theme' && singleTheme(gw) ? `Theme: ${gw.themes[0]}` : CAT_LABEL[id]);
	const answered = (k) => (k === 'first' ? firstCat != null : vals[k] != null);
	const current = $derived(firstCat ? (ORDER.find((k) => !answered(k)) ?? 'done') : 'first');
	const shown = $derived(current === 'done' ? ORDER : ORDER.slice(0, ORDER.indexOf(current) + 1));

	const choicesFrom = (v) => ({
		first: firstCat,
		theme: v.theme ?? flow.preset.theme,
		mechanic: v.mechanic,
		players: v.players,
		complexity: v.complexity,
		time: v.time
	});
	const choices = $derived(choicesFrom(vals));

	/** Games still matching every choice made up to and including step k. */
	function countUpTo(k) {
		const v = {};
		for (const key of ORDER) {
			if (key !== 'first') v[key] = vals[key];
			if (key === k) break;
		}
		return pool.filter((g) => matchesAll(g, choicesFrom(v), steps, gw)).length;
	}
	// Live count: confirmed answers plus the picks being made on the open "one or two" step.
	const liveCount = $derived.by(() => {
		const v = { ...vals };
		if (MULTI.includes(current) && draft[current].length) v[current] = draft[current];
		return pool.filter((g) => matchesAll(g, choicesFrom(v), steps, gw)).length;
	});

	const result = $derived.by(() => {
		if (current !== 'done' || !pool.length) return null;
		// The final branch: FINAL_OPTIONS games, plus the next two as runners-up in the breakdown.
		const top = recommend(games, choices, steps, gw, FINAL_OPTIONS + 2);
		const finals = top.slice(0, FINAL_OPTIONS);
		return { top, finals, opp: opposite(games, choices, steps, gw, top[0], finals) };
	});

	/** @type {Record<string, HTMLElement>} */
	const stepEls = $state({});

	async function scrollToCurrent() {
		await tick();
		stepEls[current]?.scrollIntoView({ behavior: prefersReducedMotion.current ? 'auto' : 'smooth', block: 'nearest' });
	}

	/** Drop the answer to `key` and every later one. */
	function dropFrom(key) {
		const next = { ...vals };
		const i = ORDER.indexOf(key);
		for (const k of ORDER.slice(i)) delete next[k];
		return next;
	}

	function answer(key, value) {
		if (key === 'first') {
			// A new first category changes the whole order: start the questions again.
			vals = { first: value };
			draft = { theme: [], mechanic: [] };
		} else {
			const next = dropFrom(key);
			next[key] = value;
			vals = next;
		}
		scrollToCurrent();
	}

	function toggle(key, id) {
		const cur = draft[key];
		const picks = cur.includes(id) ? cur.filter((x) => x !== id) : cur.length < 2 ? [...cur, id] : [cur[1], id];
		draft = { ...draft, [key]: picks };
		// Editing a confirmed step re-opens it (and drops later answers).
		if (vals[key] != null) vals = dropFrom(key);
	}

	function restart() {
		vals = {};
		draft = { theme: [], mechanic: [] };
		scrollToCurrent();
	}

	const plural = (cat) => (cat === 'theme' ? 'themes' : 'mechanics');
	const fmtTime = (g) => {
		const [a, b] = gameRange(g);
		return a === b ? `${a} min` : `${a}–${b} min`;
	};
	const fmtPlayers = (g) => (g.min_players === g.max_players ? `${g.min_players}` : `${g.min_players}–${g.max_players}`);
	const pct = (n) => Math.round((100 * n) / MAX_POINTS);
	const full = (cat) => POINTS[cat] + (firstCat === cat ? POINTS.first : 0);
	const bgg = (g) => `https://boardgamegeek.com/boardgame/${g.bgg_id}`;
	const themeVar = (s) => (s === 'party' ? 'var(--theme-party-solid)' : s ? `var(--theme-${s})` : 'var(--ink-muted)');

	/** Image failures (file missing on the server): show the placeholder instead. */
	let broken = $state(/** @type {Record<number, boolean>} */ ({}));
</script>

{#snippet countTag(k)}
	{@const n = countUpTo(k)}
	<p class="after-count" class:zero={n === 0}>{n} of {pool.length} still match every choice so far</p>
{/snippet}

{#snippet box(g)}
	<a class="box" href={bgg(g)} target="_blank" rel="noopener noreferrer" tabindex="-1" aria-hidden="true">
		{#if g.box && !broken[g.bgg_id]}
			<img
				src={asset(g.box)}
				width={g.box_w}
				height={g.box_h}
				alt=""
				onerror={() => (broken = { ...broken, [g.bgg_id]: true })}
			/>
		{:else}
			<span class="ph" style:background={themeVar(g.story_themes[0])}><span>{g.name}</span></span>
		{/if}
	</a>
{/snippet}

{#snippet gameFacts(g)}
	<ul class="facts">
		<li><span>Weight</span> {g.weight.toFixed(2)} / 5</li>
		<li><span>Players</span> {fmtPlayers(g)}{g.best_players ? ` (best ${g.best_players})` : ''}</li>
		<li><span>Time</span> {fmtTime(g)}</li>
		<li><span>Popularity</span> #{g.pop_rank} most rated</li>
		<li><span>BGG rating</span> {g.bayes.toFixed(2)} (rank {g.bgg_rank})</li>
		<li><span>Year</span> {g.year}</li>
	</ul>
	<p class="bgg-link">
		<a href={bgg(g)} target="_blank" rel="noopener noreferrer">{g.name} on BoardGameGeek<span class="sr-only"> (opens in a new tab)</span></a>
	</p>
{/snippet}

<div class="flow">
	<p class="draft-banner">DRAFT for vetting: every label and sentence on this page is placeholder wording.</p>

	<div class="counter" aria-live="polite">
		<div class="counter-text">
			<strong>{liveCount}</strong> of {pool.length} top-500 games match every choice
			{#if liveCount === 0}<span class="zero-note"> · the pick will be the closest game</span>{/if}
		</div>
		<div class="bar" aria-hidden="true"><div class="fill" style:width="{pool.length ? (100 * liveCount) / pool.length : 0}%"></div></div>
	</div>

	<section class="step start">
		<p class="step-no">Start</p>
		<h2 class="gw-name">{gw.name}</h2>
		<p class="small">
			Weight {gw.weight} · {gw.players.min}–{gw.players.max} players · {gw.playtime.com_min === gw.playtime.pub
				? `${gw.playtime.pub}`
				: `${gw.playtime.com_min}–${gw.playtime.pub}`} min · themes: {gw.themes.join(', ')} · mechanics: {gw.mechanics.join(', ')}
		</p>
		{#if gwGame}<RadarChart game={gwGame} />{/if}
		{#if given}<p class="small">Starting from: {catLabel(given).toLowerCase()}</p>{/if}
	</section>

	{#each shown as key, i (key)}
		<div class="connector" aria-hidden="true"></div>
		<section class="step" class:active={key === current} bind:this={stepEls[key]}>
			<p class="step-no">Step {i + 1}</p>
			{#if key === 'first'}
				<h3>What do you want to start from?</h3>
				<div class="options">
					{#each CATEGORIES as id (id)}
						<button class="opt" aria-pressed={firstCat === id} onclick={() => answer('first', id)}>{catLabel(id)}</button>
					{/each}
				</div>
			{:else if MULTI.includes(key)}
				{@const list = steps[key]}
				<h3>Pick one or two {plural(key)}</h3>
				{#if list.some((o) => o.dotted)}
					<p class="small note">Solid: {steps.owner} {plural(key)}. Dotted: not in {gw.name}.</p>
				{/if}
				<div class="options">
					{#each list as o (o.id)}
						<button class="opt" class:dotted={o.dotted} aria-pressed={draft[key].includes(o.id)} onclick={() => toggle(key, o.id)}>
							{o.label}{#if o.dotted}<span class="sr-only"> (not in {gw.name})</span>{/if}
						</button>
					{/each}
				</div>
				{#if vals[key] == null}
					<button class="next" disabled={!draft[key].length} onclick={() => answer(key, [...draft[key]])}>
						Continue{draft[key].length ? ` with ${draft[key].length}` : ''}
					</button>
				{/if}
			{:else if key === 'players'}
				<h3>How many players?</h3>
				<div class="options">
					{#each steps.players as o (o.id)}
						<button class="opt" class:gw={o.highlight} aria-pressed={vals.players === o.id} onclick={() => answer('players', o.id)}>
							{o.label}{#if o.note}<span class="tag">{o.note}</span>{/if}
						</button>
					{/each}
				</div>
			{:else if key === 'complexity'}
				<h3>How complex?</h3>
				<div class="options">
					{#each steps.complexity as o (o.id)}
						<button class="opt" class:gw={o.highlight} aria-pressed={vals.complexity === o.id} onclick={() => answer('complexity', o.id)}>
							{o.label}<span class="range">weight {o.lo.toFixed(1)}–{o.hi.toFixed(1)}</span>
						</button>
					{/each}
				</div>
			{:else if key === 'time'}
				<h3>How long?</h3>
				<div class="options">
					{#each steps.time as o (o.id)}
						<button class="opt" class:gw={o.highlight} aria-pressed={vals.time === o.id} onclick={() => answer('time', o.id)}>
							{o.label}{#if o.note}<span class="tag">{o.note}</span>{/if}
						</button>
					{/each}
				</div>
			{/if}
			{#if key !== 'first' && vals[key] != null}{@render countTag(key)}{/if}
		</section>
	{/each}

	{#if result}
		<div class="connector" aria-hidden="true"></div>
		<section class="step result" bind:this={stepEls.done}>
			<p class="step-no">Your games</p>
			<ol class="finals">
				{#each result.finals as best, rank (best.game.bgg_id)}
					{@const p = best.parts}
					<li class="final">
						<div class="game">
							{@render box(best.game)}
							<div class="game-head">
								<p class="small">{rank + 1} of {result.finals.length}</p>
								<h2 class="pick-name">{best.game.name}</h2>
								<p class="small">Score {best.total.toFixed(1)} of {MAX_POINTS} ({pct(best.total)}%)</p>
							</div>
							<div class="game-body">
								{@render gameFacts(best.game)}
								<RadarChart game={best.game} reference={gwGame} />
							</div>
						</div>
						<h4>Why it matched</h4>
						<ul class="why">
							<li>
								Themes: {best.matched.theme.length
									? best.matched.theme.join(', ')
									: best.matched.near.length
										? best.matched.near.map((t) => `not tagged ${t}, but close: ${nearVia(best.game, t, gw)}`).join('; ')
										: 'none of yours'}
							</li>
							<li>Mechanics: {best.matched.mechanic.length ? best.matched.mechanic.join(', ') : 'none of yours'}</li>
							<li>Players: {p.players >= 7 ? 'fits' : p.players > 0 ? 'fits, not a favourite count' : 'does not fit'}</li>
							<li>Weight: {p.complexity >= full('complexity') ? 'in your range' : p.complexity > 0 ? 'close to your range' : 'outside your range'}</li>
							<li>Time: {p.time >= full('time') ? 'in your range' : p.time > 0 ? 'close to your range' : 'outside your range'}</li>
						</ul>
						<details class="parts">
							<summary>Score breakdown</summary>
							<table>
								<tbody>
									{#each Object.entries(p) as [k, v] (k)}
										<tr><th scope="row">{k}{k === firstCat ? ' (first)' : ''}</th><td>{v.toFixed(1)}</td></tr>
									{/each}
								</tbody>
							</table>
						</details>
					</li>
				{/each}
			</ol>
			<details class="parts">
				<summary>Runners-up</summary>
				<ol start={result.finals.length + 1}>
					{#each result.top.slice(result.finals.length) as r (r.game.bgg_id)}
						<li>{r.game.name} <span class="small">({r.total.toFixed(1)}, weight {r.game.weight.toFixed(2)}, #{r.game.pop_rank})</span></li>
					{/each}
				</ol>
			</details>

			{#if result.opp}
				{@const o = result.opp}
				<div class="opposite">
					<p class="step-no">Something different</p>
					<div class="game">
						{@render box(o.game)}
						<div class="game-head"><h3 class="pick-name">{o.game.name}</h3></div>
						<div class="game-body">
							{@render gameFacts(o.game)}
							<RadarChart game={o.game} reference={gwGame} />
						</div>
					</div>
					<p class="small">
						Aimed at: weight {o.target.complexity.lo.toFixed(1)}–{o.target.complexity.hi.toFixed(1)}, {o.target.time.label.toLowerCase()}; a different theme
						({o.game.story_themes.join(', ')}){#if o.matched.mechanic.length}; shares {o.matched.mechanic.join(', ')}{/if}.
					</p>
				</div>
			{/if}
			<button class="next" onclick={restart}>Start over</button>
		</section>
	{/if}
</div>

<style>
	.flow {
		width: 100%;
		max-width: calc(44rem + 2 * var(--gutter));
		margin-inline: auto;
		padding: 0 var(--gutter) 30vh;
		font-family: var(--font-ui);
	}
	.draft-banner {
		font-size: var(--step--1);
		color: var(--todo);
		border: 1px dashed var(--todo);
		background: var(--todo-bg);
		padding: 0.4rem 0.7rem;
		border-radius: 4px;
	}
	.counter {
		position: sticky;
		top: 0;
		z-index: 2;
		background: var(--paper);
		padding: 0.6rem 0 0.5rem;
		border-bottom: 1px solid var(--rule);
		font-size: var(--step--1);
	}
	.counter strong {
		font-size: var(--step-1);
	}
	.zero-note {
		color: var(--ink-muted);
	}
	.bar {
		height: 6px;
		background: var(--paper-deep);
		border-radius: 3px;
		margin-top: 0.35rem;
		overflow: hidden;
	}
	.fill {
		height: 100%;
		background: var(--meeple-blue);
		transition: width 0.4s ease;
	}
	@media (prefers-reduced-motion: reduce) {
		.fill {
			transition: none;
		}
	}
	.step {
		background: var(--card);
		border: 1px solid var(--rule);
		border-radius: 6px;
		padding: 0.9rem 1rem 1rem;
		opacity: 0.8;
	}
	.step.active,
	.step.start,
	.step.result {
		opacity: 1;
		border-color: var(--ink-muted);
	}
	.start {
		margin-top: 1rem;
		border-left: 6px solid var(--catan-red);
	}
	.gw-name,
	.pick-name {
		font-family: var(--font-display);
		font-size: var(--step-2);
		margin: 0 0 0.3rem;
		overflow-wrap: anywhere;
	}
	h3 {
		font-size: var(--step-0);
		margin: 0 0 0.6rem;
	}
	h4 {
		margin: 0.8rem 0 0.3rem;
		font-size: var(--step--1);
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}
	.step-no {
		margin: 0 0 0.2rem;
		font-size: var(--step--1);
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--ink-muted);
	}
	.connector {
		width: 2px;
		height: 1.6rem;
		margin-left: 1.5rem;
		background: repeating-linear-gradient(var(--ink-muted) 0 4px, transparent 4px 8px);
	}
	.options {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	@media (min-width: 640px) {
		.options {
			flex-direction: row;
			flex-wrap: wrap;
		}
	}
	.opt,
	.next {
		min-height: 44px;
		padding: 0.5rem 0.9rem;
		border: 2px solid var(--ink);
		border-radius: 6px;
		background: var(--card);
		color: var(--ink);
		cursor: pointer;
		text-align: left;
		font-size: var(--step--1);
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 0.1rem;
	}
	.opt:hover {
		background: var(--paper-deep);
	}
	.opt.gw {
		border-color: var(--catan-red);
	}
	/* Not in the gateway game (the user's sketch: dotted squares). */
	.opt.dotted {
		border-style: dotted;
		border-width: 3px;
		padding: calc(0.5rem - 1px) calc(0.9rem - 1px);
	}
	.opt[aria-pressed='true'] {
		background: var(--ink);
		color: var(--paper);
		border-color: var(--ink);
	}
	.tag,
	.range {
		font-size: 0.78em;
		opacity: 0.8;
	}
	.opt.gw .tag {
		color: var(--catan-red);
		font-weight: 600;
		opacity: 1;
	}
	.opt[aria-pressed='true'] .tag {
		color: var(--paper);
	}
	.next {
		margin-top: 0.7rem;
		background: var(--meeple-blue);
		color: #fff;
		border-color: var(--meeple-blue);
		align-items: center;
	}
	.next:disabled {
		opacity: 0.4;
		cursor: default;
	}
	.after-count {
		margin: 0.6rem 0 0;
		font-size: var(--step--1);
		color: var(--ink-muted);
	}
	.after-count.zero {
		color: var(--catan-red);
	}
	.note {
		margin: -0.3rem 0 0.5rem;
	}
	.result {
		border-left: 6px solid var(--meeple-blue);
	}
	/* Box image at the side of the game's details. */
	/* Phone: box beside the name, facts full width below. Wider: box in its own column beside both. */
	.game {
		display: grid;
		grid-template-columns: 5.5rem minmax(0, 1fr);
		grid-template-areas: 'box head' 'body body';
		gap: 0.4rem 0.9rem;
		align-items: start;
	}
	.game-head {
		grid-area: head;
		align-self: center;
	}
	.game-body {
		grid-area: body;
	}
	.box {
		grid-area: box;
		display: block;
	}
	@media (min-width: 640px) {
		.game {
			grid-template-columns: 8.5rem minmax(0, 1fr);
			grid-template-areas: 'box head' 'box body';
		}
		.game-head {
			align-self: end;
		}
	}
	.box img {
		display: block;
		width: 100%;
		height: auto;
		border-radius: 3px;
		box-shadow: 0 1px 3px rgb(0 0 0 / 0.25);
	}
	.ph {
		display: flex;
		align-items: flex-end;
		aspect-ratio: 3 / 4;
		width: 100%;
		border-radius: 3px;
		padding: 0.4rem;
		color: #fff;
		font-size: 0.7rem;
		font-weight: 600;
		line-height: 1.15;
		overflow: hidden;
	}
	.ph span {
		text-shadow: 0 1px 2px rgb(0 0 0 / 0.6);
	}
	.facts {
		list-style: none;
		padding: 0;
		margin: 0.4rem 0 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(7rem, 1fr));
		gap: 0.25rem 1rem;
		font-size: var(--step--1);
	}
	.facts span {
		display: block;
		color: var(--ink-muted);
		font-size: 0.85em;
	}
	.bgg-link {
		margin: 0.5rem 0 0;
		font-size: var(--step--1);
	}
	.bgg-link a {
		display: inline-block;
		padding: 0.6rem 0;
		color: var(--meeple-blue);
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.why {
		margin: 0;
		padding-left: 1.1rem;
		font-size: var(--step--1);
	}
	.parts {
		margin-top: 0.7rem;
		font-size: var(--step--1);
	}
	.parts table {
		border-collapse: collapse;
		margin: 0.4rem 0;
	}
	.parts th {
		text-align: left;
		font-weight: normal;
		color: var(--ink-muted);
		padding-right: 1rem;
	}
	.parts td {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.finals {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 1.2rem;
	}
	.final + .final {
		padding-top: 1rem;
		border-top: 1px solid var(--rule);
	}
	.game-head .small {
		margin: 0;
	}
	.opposite {
		margin-top: 1.2rem;
		padding-top: 0.9rem;
		border-top: 1px dashed var(--rule);
	}
</style>
