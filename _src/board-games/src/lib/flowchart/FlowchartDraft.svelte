<!--
	DRAFT recommendation flowchart (sections 6 and 7), for the user to vet. Data-driven: the gateway game
	comes from gateways.js, options from options.js, matching and scoring from score.js.
	Every visible word here is Claude's placeholder wording (see NEXT.md, "Not the user's").

	<FlowchartDraft gatewayKey="catan" games={rows} />
-->
<script>
	import { tick } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import { getGateway } from './gateways.js';
	import { buildSteps, gameRange } from './options.js';
	import { recommend, opposite, matchesAll, eligible, MAX_POINTS } from './score.js';

	let { gatewayKey = 'catan', games = [] } = $props();

	const gw = $derived(getGateway(gatewayKey));
	const steps = $derived(buildSteps(gw));
	const pool = $derived(eligible(games, gw));

	// Step keys in order. 'a' = picks in the first category, 'b' = picks in the other one.
	const ORDER = ['first', 'a', 'b', 'players', 'complexity', 'time', 'setting'];

	/** @type {Record<string, any>} */
	let vals = $state({});
	/** Unconfirmed picks for the "one or two" steps. */
	let draft = $state({ a: /** @type {string[]} */ ([]), b: /** @type {string[]} */ ([]) });

	// The parent re-mounts this component ({#key}) when the gateway changes, so answers start empty.

	const firstCat = $derived(vals.first);
	const secondCat = $derived(firstCat === 'theme' ? 'mechanic' : 'theme');
	const current = $derived(ORDER.find((k) => vals[k] == null) ?? 'done');
	const shown = $derived(current === 'done' ? ORDER : ORDER.slice(0, ORDER.indexOf(current) + 1));

	function choicesFrom(v) {
		return {
			first: v.first,
			theme: v.first === 'theme' ? v.a : v.b,
			mechanic: v.first === 'mechanic' ? v.a : v.b,
			players: v.players,
			complexity: v.complexity,
			time: v.time,
			setting: v.setting
		};
	}
	const choices = $derived(choicesFrom(vals));

	/** Games still matching every choice made up to and including step k. */
	function countUpTo(k) {
		const v = {};
		for (const key of ORDER) {
			v[key] = vals[key];
			if (key === k) break;
		}
		const c = choicesFrom(v);
		return pool.filter((g) => matchesAll(g, c, steps)).length;
	}
	// Live count: confirmed answers plus the picks being made on the open "one or two" step.
	const liveCount = $derived.by(() => {
		const v = { ...vals };
		if ((current === 'a' || current === 'b') && draft[current].length) v[current] = draft[current];
		const c = choicesFrom(v);
		return pool.filter((g) => matchesAll(g, c, steps)).length;
	});

	const result = $derived.by(() => {
		if (current !== 'done' || !pool.length) return null;
		const top = recommend(games, choices, steps, gw, 4);
		return { top, opp: opposite(games, choices, steps, gw, top[0]) };
	});

	/** @type {Record<string, HTMLElement>} */
	const stepEls = $state({});

	async function answer(key, value) {
		const i = ORDER.indexOf(key);
		const next = { ...vals, [key]: value };
		// Changing an earlier answer drops every later one.
		for (const later of ORDER.slice(i + 1)) delete next[later];
		if (key === 'first') draft = { a: [], b: [] };
		if (key === 'a') draft = { ...draft, b: [] };
		vals = next;
		await tick();
		const nextKey = ORDER.find((k) => vals[k] == null) ?? 'done';
		stepEls[nextKey]?.scrollIntoView({
			behavior: prefersReducedMotion.current ? 'auto' : 'smooth',
			block: 'nearest'
		});
	}

	function toggle(key, id) {
		const cur = draft[key];
		let picks = cur.includes(id) ? cur.filter((x) => x !== id) : cur.length < 2 ? [...cur, id] : [cur[1], id];
		draft = { ...draft, [key]: picks };
		// Editing a confirmed step re-opens it (and drops later answers).
		if (vals[key] != null) {
			const next = { ...vals };
			for (const k of ORDER.slice(ORDER.indexOf(key))) delete next[k];
			vals = next;
		}
	}

	function restart() {
		vals = {};
		draft = { a: [], b: [] };
		stepEls.first?.scrollIntoView({ behavior: prefersReducedMotion.current ? 'auto' : 'smooth', block: 'center' });
	}

	const listFor = (cat) => (cat === 'theme' ? steps.theme : steps.mechanic);
	const plural = (cat) => (cat === 'theme' ? 'themes' : 'mechanics');

	const fmtTime = (g) => {
		const [a, b] = gameRange(g);
		return a === b ? `${a} min` : `${a}–${b} min`;
	};
	const fmtPlayers = (g) => (g.min_players === g.max_players ? `${g.min_players}` : `${g.min_players}–${g.max_players}`);
	const pct = (n) => Math.round((100 * n) / MAX_POINTS);
	const settingLabel = (id) => steps.setting.find((s) => s.id === id)?.label ?? id;
</script>

{#snippet countTag(k)}
	{@const n = countUpTo(k)}
	<p class="after-count" class:zero={n === 0}>{n} of {pool.length} still match every choice so far</p>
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
{/snippet}

<div class="flow">
	<p class="draft-banner">DRAFT for vetting: every label and sentence on this page is placeholder wording.</p>

	<div class="counter" aria-live="polite">
		<div class="counter-text">
			<strong>{liveCount}</strong> of {pool.length} top-500 games match every choice
			{#if liveCount === 0 && current !== 'first'}<span class="zero-note"> · the pick will be the closest game</span>{/if}
		</div>
		<div class="bar" aria-hidden="true"><div class="fill" style:width="{pool.length ? (100 * liveCount) / pool.length : 0}%"></div></div>
	</div>

	<!-- 1. Start -->
	<section class="step start">
		<p class="step-no">Start</p>
		<h2 class="gw-name">{gw.name}</h2>
		<p class="small">
			Weight {gw.weight} · {gw.players.min}–{gw.players.max} players · {gw.playtime.com_min === gw.playtime.pub
				? `${gw.playtime.pub}`
				: `${gw.playtime.com_min}–${gw.playtime.pub}`} min · themes: {gw.themes.join(', ')} · mechanics: {gw.mechanics.join(', ')}
		</p>
	</section>

	{#each shown as key (key)}
		<div class="connector" aria-hidden="true"></div>
		<section class="step" class:active={key === current} bind:this={stepEls[key]}>
			{#if key === 'first'}
				<p class="step-no">Step 1</p>
				<h3>What do you want to start from?</h3>
				<div class="options">
					{#each [['theme', 'Theme'], ['mechanic', 'Mechanics']] as [id, label] (id)}
						<button class="opt" aria-pressed={vals.first === id} onclick={() => answer('first', id)}>{label}</button>
					{/each}
				</div>
			{:else if key === 'a' || key === 'b'}
				{@const cat = key === 'a' ? firstCat : secondCat}
				{@const list = listFor(cat)}
				<p class="step-no">Step {key === 'a' ? 2 : 3}</p>
				<h3>{list.length === 1 ? `${steps.owner} ${cat}` : `Pick one or two of ${steps.owner} ${plural(cat)}`}</h3>
				{#if list.length === 1}
					<p class="small note">{gw.name} has only one {cat} in the curated table.</p>
				{/if}
				<div class="options">
					{#each list as o (o.id)}
						<button class="opt" aria-pressed={draft[key].includes(o.id)} onclick={() => toggle(key, o.id)}>{o.label}</button>
					{/each}
				</div>
				{#if vals[key] == null}
					<button class="next" disabled={!draft[key].length} onclick={() => answer(key, [...draft[key]])}>
						Continue{draft[key].length ? ` with ${draft[key].length}` : ''}
					</button>
				{/if}
			{:else if key === 'players'}
				<p class="step-no">Step 4</p>
				<h3>How many players?</h3>
				<div class="options">
					{#each steps.players as o (o.id)}
						<button class="opt" class:gw={o.highlight} aria-pressed={vals.players === o.id} onclick={() => answer('players', o.id)}>
							{o.label}{#if o.note}<span class="tag">{o.note}</span>{/if}
						</button>
					{/each}
				</div>
			{:else if key === 'complexity'}
				<p class="step-no">Step 5</p>
				<h3>How complex?</h3>
				<div class="options">
					{#each steps.complexity as o (o.id)}
						<button class="opt" class:gw={o.highlight} aria-pressed={vals.complexity === o.id} onclick={() => answer('complexity', o.id)}>
							{o.label}<span class="range">weight {o.lo.toFixed(1)}–{o.hi.toFixed(1)}</span>
						</button>
					{/each}
				</div>
			{:else if key === 'time'}
				<p class="step-no">Step 6</p>
				<h3>How long?</h3>
				<div class="options">
					{#each steps.time as o (o.id)}
						<button class="opt" class:gw={o.highlight} aria-pressed={vals.time === o.id} onclick={() => answer('time', o.id)}>
							{o.label}{#if o.note}<span class="tag">{o.note}</span>{/if}
						</button>
					{/each}
				</div>
			{:else if key === 'setting'}
				<p class="step-no">Step 7</p>
				<h3>Finally, a theme</h3>
				<p class="open-q">
					Open question: this reads "finally ask for a theme" as a broader setting, using the bubble map's 9
					themes. To be decided by the user.
				</p>
				<div class="options">
					{#each steps.setting as o (o.id)}
						<button class="opt" class:gw={o.highlight} aria-pressed={vals.setting === o.id} onclick={() => answer('setting', o.id)}>
							{o.label}{#if o.note}<span class="tag">{o.note}</span>{/if}
						</button>
					{/each}
				</div>
			{/if}
			{#if vals[key] != null && key !== 'first'}{@render countTag(key)}{/if}
		</section>
	{/each}

	{#if result}
		{@const best = result.top[0]}
		<div class="connector" aria-hidden="true"></div>
		<section class="step result" bind:this={stepEls.done}>
			<p class="step-no">Your game</p>
			<h2 class="pick-name">{best.game.name}</h2>
			<p class="small">Score {best.total.toFixed(1)} of {MAX_POINTS} ({pct(best.total)}%)</p>
			{@render gameFacts(best.game)}
			<h4>Why it matched</h4>
			<ul class="why">
				<li>
					Themes: {best.matched.theme.length
						? best.matched.theme.join(', ')
						: best.parts[firstCat === 'theme' ? 'first' : 'second'] > 0
							? `not tagged ${choices.theme.join(', ')}, but the same broad theme (${best.game.story_themes.join(', ')})`
							: 'none of yours'}
				</li>
				<li>Mechanics: {best.matched.mechanic.length ? best.matched.mechanic.join(', ') : 'none of yours'}</li>
				<li>Players: {best.parts.players >= 7 ? 'fits' : best.parts.players > 0 ? 'fits, not a favourite count' : 'does not fit'}</li>
				<li>Weight: {best.parts.complexity >= 20 ? 'in your range' : best.parts.complexity > 0 ? 'close to your range' : 'outside your range'}</li>
				<li>Time: {best.parts.time >= 15 ? 'in your range' : best.parts.time > 0 ? 'close to your range' : 'outside your range'}</li>
				<li>
					Setting: {vals.setting === 'any'
						? 'no preference'
						: best.parts.setting > 0
							? settingLabel(vals.setting)
							: `not ${settingLabel(vals.setting)} (${best.game.story_themes.join(', ') || 'no theme'})`}
				</li>
			</ul>
			<details class="parts">
				<summary>Score breakdown and runners-up</summary>
				<table>
					<tbody>
						{#each Object.entries(best.parts) as [k, v] (k)}
							<tr><th scope="row">{k}</th><td>{v.toFixed(1)}</td></tr>
						{/each}
					</tbody>
				</table>
				<ol start="2">
					{#each result.top.slice(1) as r (r.game.bgg_id)}
						<li>{r.game.name} <span class="small">({r.total.toFixed(1)}, weight {r.game.weight.toFixed(2)}, #{r.game.pop_rank})</span></li>
					{/each}
				</ol>
			</details>

			{#if result.opp}
				{@const o = result.opp}
				<div class="opposite">
					<p class="step-no">Something different</p>
					<h3 class="pick-name">{o.game.name}</h3>
					{@render gameFacts(o.game)}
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
	.open-q {
		font-size: var(--step--1);
		color: var(--todo);
		margin: -0.3rem 0 0.6rem;
	}
	.result {
		border-left: 6px solid var(--meeple-blue);
	}
	.facts {
		list-style: none;
		padding: 0;
		margin: 0.4rem 0 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr));
		gap: 0.25rem 1rem;
		font-size: var(--step--1);
	}
	.facts span {
		display: block;
		color: var(--ink-muted);
		font-size: 0.85em;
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
	.opposite {
		margin-top: 1.2rem;
		padding-top: 0.9rem;
		border-top: 1px dashed var(--rule);
	}
</style>
