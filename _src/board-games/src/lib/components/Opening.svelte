<!--
	Section 1, the opening: a short scrapbook story that ends on " I don't want to play catan again".
	Storyboard: _vision/storyboard.md, "### 1. Opening".

	Props (all optional)
	- onchoose({ chosen })            the reader picked 4 games (names, in pick order)
	- onstep({ index, id, beat })     a step started
	- onfinish({ chosen, text, rect, element })
	      the last line is on screen. text is the line exactly as written; rect is its
	      getBoundingClientRect() (viewport px) plus pageX/pageY (document px) and fontSize, so the
	      title section can take the words over from there. element is the line's DOM node.
	- autoplay      start with auto-play on (default false: the reader clicks through)
	- reducedMotion true/false to force; default follows the reader's system setting
	- height        px height; default window.innerHeight

	Layout: words above the picture, controls below. Click/tap the picture, Enter, Space or the
	right arrow go on; the left arrow or Back goes back.
-->
<script>
	import { onDestroy, tick } from 'svelte';
	import { Tween, prefersReducedMotion } from 'svelte/motion';
	import { cubicInOut } from 'svelte/easing';
	import ScrapDefs from '#lib/art/ScrapDefs.svelte';
	import Shelf from '#lib/art/Shelf.svelte';
	import Table from '#lib/art/Table.svelte';
	import GameBox from '#lib/art/GameBox.svelte';
	import Meeple, { ASPECT as MEEPLE_ASPECT } from '#lib/art/Meeple.svelte';
	import Hand, { TIP, ASPECT as HAND_ASPECT } from '#lib/art/Hand.svelte';
	import SpeechBubble from '#lib/art/SpeechBubble.svelte';
	import ThoughtBubble from '#lib/art/ThoughtBubble.svelte';
	import { MEEPLE, PAPER } from '#lib/art/color.js';
	import { GAMES, PICKS, UI } from './opening/script.js';
	import {
		buildSteps,
		stateAfter,
		initialState,
		clone,
		SHELF,
		TABLE,
		FRIENDS,
		HAND_SIZE,
		CATAN_BOX
	} from './opening/timeline.js';

	let { onchoose, onstep, onfinish, autoplay = false, reducedMotion = null, height = null } = $props();

	let innerHeight = $state(0);
	let stageW = $state(0);
	let stageH = $state(0);
	let finalEl = $state();

	let reduced = $derived(reducedMotion ?? prefersReducedMotion.current);
	let rootH = $derived(height ?? (innerHeight || 700));

	let chosen = $state([]);
	let idx = $state(0);
	let done = $state(true);
	// svelte-ignore state_referenced_locally
	let auto = $state(autoplay);
	let steps = $derived(buildSteps(chosen));
	let step = $derived(steps[idx]);
	let last = $derived(steps.length - 1);

	// ---- tweened scene ----
	const s0 = initialState();
	const ease = { easing: cubicInOut };
	const camT = new Tween(s0.cam, ease);
	const mainT = new Tween(pickXY(s0.main), ease);
	const handT = new Tween(pickXY(s0.hand), ease);
	const gameT = Object.fromEntries(GAMES.map((g) => [g, new Tween(box(s0.games[g]), ease)]));
	let mainPose = $state(s0.main.pose);
	let handPose = $state(s0.hand.pose);
	let where = $state(Object.fromEntries(GAMES.map((g) => [g, 'shelf'])));
	let catan = $state(s0.catan);

	function pickXY(o) {
		return { x: o.x, y: o.y, s: o.s ?? 0, rot: o.rot ?? 0 };
	}
	function box(o) {
		return { x: o.x, y: o.y, w: o.w, h: o.h, rot: o.rot ?? 0 };
	}
	function setIf(t, v, duration) {
		if (JSON.stringify(t.target) === JSON.stringify(v)) return;
		t.set(v, { duration });
	}

	/** Move everything to state s. durs: per-part durations; ms: default duration. */
	function apply(s, durs = {}, ms = 0, instant = false) {
		const d = (k) => (instant ? 0 : (durs[k] ?? ms));
		setIf(camT, s.cam, d('cam'));
		setIf(mainT, pickXY(s.main), d('main'));
		setIf(handT, pickXY(s.hand), d('hand'));
		for (const g of GAMES) setIf(gameT[g], box(s.games[g]), d('games'));
		mainPose = s.main.pose;
		handPose = s.hand.pose;
		where = Object.fromEntries(GAMES.map((g) => [g, s.games[g].where]));
		catan = s.catan;
	}

	// ---- playing steps ----
	let token = 0;
	const wait = (ms) => new Promise((r) => setTimeout(r, ms));

	async function play(i) {
		const my = ++token;
		idx = i;
		done = false;
		onstep?.({ index: i, id: steps[i].id, beat: steps[i].beat });
		if (reduced) {
			// no motion: cut to the end of the step (a short fade covers the cut)
			const pause = steps[i].id === 'catan' ? 700 : 0;
			if (pause) await wait(pause);
			if (my !== token) return;
			apply(stateAfter(steps, i), {}, 0, true);
			done = true;
			return;
		}
		let s = stateAfter(steps, i - 1);
		apply(s, {}, 0, true);
		for (const kf of steps[i].keyframes) {
			s = clone(s);
			kf.fn(s);
			apply(s, kf.durs ?? {}, kf.ms);
			await wait(kf.ms);
			if (my !== token) return;
		}
		done = true;
	}

	function finishNow() {
		token++;
		apply(stateAfter(steps, idx), {}, 0, true);
		done = true;
	}

	function next() {
		clearTimeout(pickTimer);
		if (idx === 0) {
			if (chosen.length === PICKS) play(1);
		} else if (!done) finishNow();
		else if (idx < last) play(idx + 1);
	}

	function back() {
		if (idx === 0) return;
		token++;
		idx -= 1;
		apply(stateAfter(steps, idx), {}, 0, true);
		done = true;
		onstep?.({ index: idx, id: steps[idx].id, beat: steps[idx].beat });
	}

	function replay() {
		token++;
		clearTimeout(pickTimer);
		chosen = [];
		idx = 0;
		apply(initialState(), {}, 0, true);
		done = true;
		onstep?.({ index: 0, id: 'pick', beat: 1 });
	}

	let pickTimer;
	function toggle(g) {
		if (idx !== 0) return;
		clearTimeout(pickTimer);
		if (chosen.includes(g)) chosen = chosen.filter((c) => c !== g);
		else if (chosen.length < PICKS) chosen = [...chosen, g];
		if (chosen.length === PICKS) {
			onchoose?.({ chosen: [...chosen] });
			pickTimer = setTimeout(() => idx === 0 && chosen.length === PICKS && play(1), 800);
		}
	}

	// auto-play, and steps that go on by themselves
	$effect(() => {
		if (!done || idx === 0) return;
		let ms;
		if (step.autoNext) ms = reduced ? 2200 : 300; // reduced: hold the cut so beat 2 is seen
		else if (auto && idx < last) ms = Math.max(2600, (step.speech?.text.length ?? 0) * 55);
		else return;
		const t = setTimeout(next, ms);
		return () => clearTimeout(t);
	});

	// hand-off: tell the page where the last line is
	$effect(() => {
		if (!(done && idx === last && step.id === 'final')) return;
		const picks = [...chosen];
		tick().then(() =>
			requestAnimationFrame(() => {
				if (!finalEl || idx !== last) return;
				const r = finalEl.getBoundingClientRect();
				onfinish?.({
					chosen: picks,
					text: step.speech.text,
					element: finalEl,
					rect: {
						x: r.x,
						y: r.y,
						width: r.width,
						height: r.height,
						pageX: r.x + window.scrollX,
						pageY: r.y + window.scrollY,
						fontSize: parseFloat(getComputedStyle(finalEl).fontSize)
					}
				});
			})
		);
	});

	onDestroy(() => {
		token++;
		clearTimeout(pickTimer);
	});

	function onkeydown(e) {
		if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
		const tag = e.target?.tagName;
		if (['BUTTON', 'INPUT', 'TEXTAREA', 'SELECT', 'A'].includes(tag)) return;
		if (!inView()) return;
		if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
			if (idx === 0 && chosen.length < PICKS) return;
			e.preventDefault();
			next();
		} else if (e.key === 'ArrowLeft') {
			e.preventDefault();
			back();
		}
	}
	let rootEl = $state();
	function inView() {
		if (!rootEl) return false;
		const r = rootEl.getBoundingClientRect();
		return r.bottom > window.innerHeight * 0.4 && r.top < window.innerHeight * 0.6;
	}

	// ---- camera: fit the camera rect into the stage ----
	let k = $derived(stageW && stageH ? Math.min(stageW / camT.current.w, stageH / camT.current.h) : 1);
	let tx = $derived(stageW / 2 - (camT.current.x + camT.current.w / 2) * k);
	let ty = $derived(stageH / 2 - (camT.current.y + camT.current.h / 2) * k);

	// ---- speech ----
	const TEXT_COLOR = { main: MEEPLE.blue.text, left: MEEPLE[FRIENDS.left.color].text, right: MEEPLE[FRIENDS.right.color].text };
	const SPEAKER = { main: 'The blue meeple', left: 'The red meeple', right: 'The green meeple' };
	let speech = $derived(step.speech && (done || idx === 0) ? step.speech : null);
	let speakerX = $derived.by(() => {
		if (!speech) return 50;
		const wx = speech.who === 'main' ? mainT.current.x : FRIENDS[speech.who].x;
		return stageW ? ((tx + wx * k) / stageW) * 100 : 50;
	});
	let live = $derived(
		step.sr + (speech && idx > 0 ? ` ${SPEAKER[speech.who]} says: ${speech.text}` : idx === 0 ? ` ${speech?.text ?? ''}` : '')
	);
	let selectedCount = $derived(chosen.length);

	function meepleStyle(m, s = m.s) {
		const w = s * MEEPLE_ASPECT;
		return `transform: translate(${m.x - w / 2}px, ${m.y - s}px) rotate(${m.rot ?? 0}deg)`;
	}
	let handStyle = $derived.by(() => {
		const [fx, fy] = TIP[handPose];
		const w = HAND_SIZE * HAND_ASPECT;
		const h = handT.current;
		return `transform: translate(${h.x - fx * w}px, ${h.y - fy * HAND_SIZE}px) rotate(${h.rot}deg); transform-origin: ${fx * 100}% ${fy * 100}%`;
	});
</script>

<svelte:window bind:innerHeight {onkeydown} />

<section
	class="opening"
	class:reduced
	bind:this={rootEl}
	style:height="{rootH}px"
	style:--paper={PAPER}
	aria-label="Opening: a short story"
>
	<ScrapDefs />
	<p class="sr-only" aria-live="polite">{live}</p>

	<div class="words" class:talking={idx > 0}>
		{#if speech}
			{#if speech.kind === 'thought'}
				<ThoughtBubble color={TEXT_COLOR[speech.who]} tailX={speakerX}>
					<p class="line">{speech.text}</p>
				</ThoughtBubble>
				<p class="hint" aria-hidden="true">{UI.pickHint(selectedCount)}</p>
			{:else if speech.kind === 'final'}
				<p class="final" bind:this={finalEl} style:color={TEXT_COLOR.main} id="opening-final-line">{speech.text}</p>
			{:else}
				{#key idx}
					<SpeechBubble color={TEXT_COLOR[speech.who]} tailX={speakerX} seed={idx + 2}>
						{#if speech.spooky}
							<p class="line spooky" aria-label={speech.text}>
								{#each speech.text.split('') as ch, i (i)}
									<span class="shake" style:animation-delay="{-i * 83}ms" aria-hidden="true">{ch}</span>
								{/each}
							</p>
						{:else}
							<p class="line" class:todo={speech.todo}>{speech.text}</p>
						{/if}
					</SpeechBubble>
				{/key}
			{/if}
		{/if}
	</div>

	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div class="stage" bind:clientWidth={stageW} bind:clientHeight={stageH} onclick={() => idx > 0 && next()}>
		<div class="world" aria-hidden={idx === 0 ? undefined : 'true'} style:transform="translate({tx}px, {ty}px) scale({k})">
			<div class="el" style:z-index="1"><Shelf /></div>
			<div class="el" style:z-index="1" style:transform="translate({TABLE.x}px, {TABLE.y}px)">
				<Table width={TABLE.w} height={TABLE.h} layer="back" />
			</div>
			<div class="el" style:z-index="3" style={meepleStyle(mainT.current)}>
				<Meeple color="blue" pose={mainPose} size={mainT.current.s} />
			</div>
			<div class="el" style:z-index="4" style:transform="translate({TABLE.x}px, {TABLE.y}px)">
				<Table width={TABLE.w} height={TABLE.h} layer="front" />
			</div>
			{#each ['left', 'right'] as side (side)}
				{@const f = FRIENDS[side]}
				<div class="el" style:z-index="6" style={meepleStyle(f)}>
					<Meeple color={f.color} pose="standing" size={f.s} />
				</div>
			{/each}

			{#each GAMES as g (g)}
				{@const t = gameT[g].current}
				{@const n = chosen.indexOf(g)}
				{@const picked = n >= 0 && idx === 0}
				<button
					type="button"
					class="el game"
					class:picked
					inert={idx !== 0}
					aria-pressed={n >= 0}
					aria-label={g}
					style:z-index={where[g] === 'shelf' ? 2 : 5}
					style:transform="translate({t.x - t.w / 2}px, {t.y - t.h / 2 - (picked ? 7 : 0)}px) rotate({t.rot}deg)"
					onclick={(e) => {
						e.stopPropagation();
						toggle(g);
					}}
				>
					<GameBox name={g} width={t.w} height={t.h} color={SHELF[g].color} />
					{#if picked}<span class="badge" aria-hidden="true">{n + 1}</span>{/if}
				</button>
			{/each}

			{#if catan !== 'hidden'}
				<div
					class="el catan"
					style:z-index="5"
					style:transform="translate({CATAN_BOX.x - CATAN_BOX.w / 2}px, {CATAN_BOX.y - CATAN_BOX.h / 2}px)"
				>
					<div class="ghost red"><GameBox name="Catan" variant="catan" width={CATAN_BOX.w} height={CATAN_BOX.h} torn={false} /></div>
					<div class="ghost green"><GameBox name="Catan" variant="catan" width={CATAN_BOX.w} height={CATAN_BOX.h} torn={false} /></div>
					<div class="real"><GameBox name="Catan" variant="catan" width={CATAN_BOX.w} height={CATAN_BOX.h} /></div>
				</div>
			{/if}

			<div class="el hand" style:z-index="8" style={handStyle}>
				<Hand pose={handPose} size={HAND_SIZE} />
			</div>
		</div>
		{#if reduced}
			{#key idx}<div class="veil" aria-hidden="true"></div>{/key}
		{/if}
	</div>

	<div class="controls">
		<button type="button" class="ctl" onclick={back} disabled={idx === 0}>‹ {UI.back}</button>
		<label class="auto">
			<input type="checkbox" role="switch" bind:checked={auto} />
			<span>{UI.auto}</span>
		</label>
		{#if idx === last && done}
			<button type="button" class="ctl" onclick={replay}>{UI.replay}</button>
		{:else}
			<button
				type="button"
				class="ctl primary"
				class:ready={done && (idx > 0 || selectedCount === PICKS)}
				onclick={next}
				disabled={idx === 0 && selectedCount < PICKS}
			>
				{UI.next} ›
			</button>
		{/if}
	</div>
</section>

<style>
	.opening {
		position: relative;
		display: flex;
		flex-direction: column;
		width: 100%;
		max-width: 40rem;
		margin: 0 auto;
		background: var(--paper);
		overflow: hidden;
		box-sizing: border-box;
	}

	.words {
		flex: none;
		min-height: 5.5rem;
		padding: 0.75rem 1rem 0;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
	}
	/* room for the longest line, so the picture doesn't jump between steps */
	.words.talking {
		min-height: 9.5rem;
	}
	@media (min-width: 30rem) {
		.words.talking {
			min-height: 7.5rem;
		}
	}
	.line {
		margin: 0;
		font-size: 1.05rem;
		line-height: 1.4;
		font-weight: 600;
	}
	.todo {
		font-style: italic;
		font-weight: 500;
	}
	.hint {
		margin: 0.2rem 0 0;
		font-size: 0.9rem;
		color: #4a4036;
	}
	.final {
		margin: 0;
		padding-bottom: 0.25rem;
		font-size: clamp(1.9rem, 9vw, 3rem);
		line-height: 1.05;
		font-weight: 800;
		letter-spacing: -0.01em;
		animation: rise 700ms ease-out both;
	}

	.spooky {
		font-family: Georgia, 'Times New Roman', serif;
		font-size: 1.7rem;
		font-weight: 700;
		color: #a8231a;
		letter-spacing: 0.06em;
		text-shadow: 0 0 6px rgb(168 35 26 / 0.45);
	}
	.shake {
		display: inline-block;
		animation: shake 0.42s steps(2) infinite;
	}

	.stage {
		position: relative;
		flex: 1 1 auto;
		min-height: 0;
		overflow: hidden;
		cursor: pointer;
	}
	.world {
		position: absolute;
		left: 0;
		top: 0;
		transform-origin: 0 0;
	}
	/* The world has no width of its own (everything in it is absolute), so the global
	   `svg, img { max-width: 100% }` reset would shrink the art to 0 px wide. */
	.world :global(svg),
	.world :global(img) {
		max-width: none;
	}
	.el {
		position: absolute;
		left: 0;
		top: 0;
		transform-origin: 50% 100%;
	}

	.game {
		padding: 0;
		margin: 0;
		border: 0;
		background: none;
		cursor: pointer;
		transform-origin: 50% 50%;
		border-radius: 2px;
		-webkit-tap-highlight-color: transparent;
	}
	.game:focus-visible {
		outline: 3px solid #1c4f9c;
		outline-offset: 3px;
	}
	.game.picked :global(svg) {
		filter: drop-shadow(0 0 0 #1c4f9c) drop-shadow(0 0 3px #1c4f9c);
	}
	.badge {
		position: absolute;
		right: -8px;
		top: -8px;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: #1c4f9c;
		color: #fff;
		font: 700 12px/20px system-ui, sans-serif;
		text-align: center;
		box-shadow: 0 0 0 2px var(--paper);
	}

	.hand {
		pointer-events: none;
	}

	.catan {
		pointer-events: none;
	}
	.catan > div {
		position: absolute;
		left: 0;
		top: 0;
	}
	.ghost {
		opacity: 0.55;
		mix-blend-mode: multiply;
	}
	.ghost.red {
		transform: translate(-3px, 1px);
		filter: sepia(1) saturate(6) hue-rotate(-30deg);
		animation: ghost-r 1.6s steps(1) both;
	}
	.ghost.green {
		transform: translate(3px, -1px);
		filter: sepia(1) saturate(5) hue-rotate(60deg);
		animation: ghost-g 1.6s steps(1) both;
	}
	.real {
		animation: glitch 1.6s steps(1) both;
	}

	.veil {
		position: absolute;
		inset: 0;
		background: var(--paper);
		pointer-events: none;
		animation: veil 320ms ease-out forwards;
	}

	.controls {
		flex: none;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		padding: 0.5rem 1rem calc(0.5rem + env(safe-area-inset-bottom));
	}
	.ctl {
		min-width: 5.5rem;
		min-height: 44px;
		padding: 0 1rem;
		font: 600 1rem/1 system-ui, sans-serif;
		color: #2a241d;
		background: #fffdf6;
		border: 2px solid #2a241d;
		border-radius: 999px;
		cursor: pointer;
	}
	.ctl:disabled {
		opacity: 0.4;
		cursor: default;
	}
	.ctl.primary.ready {
		background: #1c4f9c;
		border-color: #1c4f9c;
		color: #fff;
	}
	.ctl:focus-visible,
	.auto input:focus-visible {
		outline: 3px solid #1c4f9c;
		outline-offset: 2px;
	}
	.auto {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		min-height: 44px;
		font: 500 0.95rem system-ui, sans-serif;
		color: #2a241d;
		cursor: pointer;
	}
	.auto input {
		width: 1.2rem;
		height: 1.2rem;
		accent-color: #1c4f9c;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(0.3em);
		}
	}
	@keyframes shake {
		0% {
			transform: translate(0, 0) rotate(0);
		}
		25% {
			transform: translate(-1.5px, 1px) rotate(-4deg);
		}
		50% {
			transform: translate(1px, -1.5px) rotate(3deg);
		}
		75% {
			transform: translate(1.5px, 1px) rotate(-2deg);
		}
	}
	@keyframes glitch {
		0% {
			opacity: 0;
		}
		8% {
			opacity: 1;
			transform: translate(-6px, 0) skewX(-12deg);
			clip-path: inset(10% 0 55% 0);
		}
		16% {
			transform: translate(5px, 2px);
			clip-path: inset(50% 0 10% 0);
		}
		24% {
			opacity: 0.2;
			transform: none;
			clip-path: none;
		}
		32% {
			opacity: 1;
			transform: translate(3px, -2px) skewX(8deg);
			clip-path: inset(0 0 70% 0);
		}
		44% {
			transform: translate(-4px, 1px);
			clip-path: inset(30% 0 30% 0);
		}
		56% {
			transform: none;
			clip-path: none;
		}
		70% {
			transform: translate(2px, 0) skewX(-6deg);
		}
		76%,
		100% {
			transform: none;
			opacity: 1;
		}
	}
	@keyframes ghost-r {
		0% {
			opacity: 0;
		}
		8% {
			opacity: 0.8;
			transform: translate(-12px, 2px);
		}
		32% {
			transform: translate(-8px, -3px);
		}
		56% {
			transform: translate(-5px, 1px);
		}
		76%,
		100% {
			opacity: 0.55;
			transform: translate(-3px, 1px);
		}
	}
	@keyframes ghost-g {
		0% {
			opacity: 0;
		}
		8% {
			opacity: 0.8;
			transform: translate(12px, -2px);
		}
		32% {
			transform: translate(8px, 3px);
		}
		56% {
			transform: translate(5px, -1px);
		}
		76%,
		100% {
			opacity: 0.55;
			transform: translate(3px, -1px);
		}
	}
	@keyframes veil {
		from {
			opacity: 1;
		}
		to {
			opacity: 0;
		}
	}

	.reduced .shake,
	.reduced .real,
	.reduced .ghost,
	.reduced .final {
		animation: none;
	}
	.reduced .veil {
		animation-duration: 260ms;
	}
	@media (prefers-reduced-motion: reduce) {
		.shake,
		.real,
		.ghost,
		.final {
			animation: none;
		}
	}
</style>
