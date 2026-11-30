<script>
	import { asset } from '$app/paths';
	import { THEMES } from './landscape-layout.js';

	/**
	 * Small pop-up for one game in the bubble map.
	 * Picture: the gameplay photo if there is one, else the box image (BGG thumbnail); if neither, none.
	 * Missing description: left out.
	 */
	let { game, onclose, onhover, style = '', docked = false, id = undefined, linkEl = $bindable(), height = $bindable(0) } = $props();

	let imgFailed = $state(false);
	let boxFailed = $state(false);
	$effect(() => {
		game.bgg_id;
		imgFailed = false;
		boxFailed = false;
	});

	const players = $derived.by(() => {
		const { min_players: a, max_players: b } = game;
		if (a == null && b == null) return null;
		if (a == null || b == null || a === b) return `${a ?? b} player${(a ?? b) === 1 ? '' : 's'}`;
		return `${a}–${b} players`;
	});
	const time = $derived(game.playtime ? `${game.playtime} min` : null);
	const theme = $derived(THEMES[game.main_theme]);
</script>

<div
	class="popup"
	class:docked
	bind:offsetHeight={height}
	{style}
	{id}
	role="dialog"
	tabindex="-1"
	aria-label={game.name}
	onpointerenter={() => onhover?.(true)}
	onpointerleave={() => onhover?.(false)}
>
	<button class="close" type="button" aria-label="Close" onclick={onclose}>×</button>
	{#if game.image && !imgFailed}
		<img src={asset(/** @type {any} */ (game.image))} alt="" onerror={() => (imgFailed = true)} />
	{:else if game.box && !boxFailed}
		<div class="boxwrap">
			<img
				class="box"
				src={asset(/** @type {any} */ (game.box))}
				width={game.box_w}
				height={game.box_h}
				alt=""
				onerror={() => (boxFailed = true)}
			/>
		</div>
	{/if}
	<div class="body">
		<p class="theme"><span class="dot" style:background={theme.swatch}></span>{theme.label}</p>
		<h3 translate="no">{game.name}</h3>
		<p class="facts">
			{#if game.year}<span>{game.year}</span>{/if}
			{#if players}<span>{players}</span>{/if}
			{#if time}<span>{time}</span>{/if}
		</p>
		{#if game.description}<p class="desc">{game.description}</p>{/if}
		<a bind:this={linkEl} href={game.bgg_url} target="_blank" rel="noopener">See it on BoardGameGeek<span aria-hidden="true"> ↗</span></a>
	</div>
</div>

<style>
	.popup {
		position: absolute;
		z-index: 5;
		width: 15rem;
		background: var(--card);
		color: var(--ink);
		border-radius: 8px;
		box-shadow: 0 8px 28px rgb(60 40 20 / 0.24);
		/* never taller than the map; a long description scrolls inside, not the page */
		max-height: min(30rem, 100%);
		overflow: hidden auto;
		overscroll-behavior: contain;
		font-size: 0.875rem;
		line-height: 1.4;
	}
	.popup.docked {
		left: 0.5rem !important;
		right: 0.5rem;
		top: auto;
		bottom: 0.5rem;
		width: auto;
		display: grid;
		grid-template-columns: auto 1fr;
		max-height: 80%;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	.docked img {
		width: 4.5rem;
		height: 4.5rem;
		aspect-ratio: 1;
		margin: 0.7rem 0 0 0.7rem;
		border-radius: 6px;
	}
	.boxwrap {
		display: flex;
		justify-content: center;
		align-items: center;
		height: 8.5rem;
		padding: 0.6rem;
		background: var(--paper-deep);
	}
	img.box {
		width: auto;
		height: 100%;
		max-width: 100%;
		aspect-ratio: auto;
		object-fit: contain;
		background: none;
		border-radius: 2px;
		transform: rotate(-2deg);
		box-shadow: 0 1px 3px rgb(60 40 20 / 0.3);
	}
	.docked .boxwrap {
		width: 4.5rem;
		height: 4.5rem;
		margin: 0.7rem 0 0 0.7rem;
		padding: 0;
		background: none;
	}
	.docked img.box {
		margin: 0;
		width: auto;
		height: 100%;
		border-radius: 2px;
	}
	.docked .body {
		grid-column: 2;
	}
	img {
		display: block;
		width: 100%;
		aspect-ratio: 16 / 10;
		object-fit: cover;
		background: #eee;
	}
	.body {
		padding: 0.6rem 0.8rem 0.75rem;
	}
	.theme {
		margin: 0;
		font-family: var(--font-ui);
		font-size: 0.8125rem;
		color: var(--ink-muted);
		display: flex;
		align-items: center;
		gap: 0.35rem;
	}
	.dot {
		width: 0.65rem;
		height: 0.65rem;
		border-radius: 50%;
		display: inline-block;
	}
	h3 {
		margin: 0.15rem 1.4rem 0.2rem 0;
		font-size: 1.05rem;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}
	.facts {
		margin: 0 0 0.4rem;
		color: var(--ink-muted);
		display: flex;
		flex-wrap: wrap;
		gap: 0 0.6rem;
		font-variant-numeric: tabular-nums;
	}
	.facts span + span::before {
		content: '·';
		margin-right: 0.6rem;
		color: #999;
	}
	.desc {
		margin: 0 0 0.5rem;
	}
	a {
		color: var(--focus);
		font-weight: 600;
		text-underline-offset: 2px;
		text-decoration-thickness: 1px;
		transition: text-decoration-thickness 120ms ease;
	}
	@media (hover: hover) {
		a:hover {
			text-decoration-thickness: 2px;
		}
		.close:hover {
			background: var(--paper-deep);
		}
	}
	.close:active {
		transform: scale(0.92);
	}
	.popup:focus {
		outline: none;
	}
	a:focus-visible,
	.close:focus-visible {
		outline: 3px solid var(--focus);
		outline-offset: 2px;
	}
	.close {
		position: absolute;
		top: 0.3rem;
		right: 0.3rem;
		z-index: 1;
		width: 1.9rem;
		height: 1.9rem;
		border: 0;
		border-radius: 50%;
		background: rgb(255 253 248 / 0.9);
		color: #1a1a1a;
		font-size: 1.2rem;
		line-height: 1;
		cursor: pointer;
		transition:
			background-color 120ms ease,
			transform 120ms ease;
	}
</style>
