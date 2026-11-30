<!--
	Section 1, the opening: a short scrapbook story that ends on " I don't want to play catan again".
	Storyboard: _vision/storyboard.md, "### 1. Opening".

	Props (all optional)
	- onchoose({ chosen })            the reader picked 4 games (names, in pick order)
	- onstep({ index, id, beat })     a step started
	- onfinish({ chosen, text, rect, element, art })
	      the last line is on screen. text is the line exactly as written; rect is its
	      getBoundingClientRect() (viewport px) plus pageX/pageY (document px) and fontSize, so the
	      title section can take the words over from there. element is the line's DOM node; art is
	      [picture, controls]: the page keeps the picture as the title's picture and fades the
	      controls (handoff.js, transforms only). Each still takes an optional --cut px property
	      (everything above it is masked out; not used by the page now).
	- autoplay      start with auto-play on (default false: the reader clicks through). Auto-play
	                also fills the 4 picks (one at a time, after a pause) if the reader doesn't.
	- reducedMotion true/false to force; default follows the reader's system setting
	- height        px height; default window.innerHeight

	Layout: words above the picture, controls below. Click/tap the picture, Enter, Space or the
	right arrow go on; the left arrow or Back goes back.
-->
<script>
	import { onDestroy, tick, untrack } from 'svelte';
	import { Tween, prefersReducedMotion } from 'svelte/motion';
	import { cubicInOut } from 'svelte/easing';
	import ScrapDefs from '#lib/art/ScrapDefs.svelte';
	import Shelf from '#lib/art/Shelf.svelte';
	import Table from '#lib/art/Table.svelte';
	import GameBox from '#lib/art/GameBox.svelte';
	import BoxPhoto from '#lib/art/BoxPhoto.svelte';
	import { frontSrc, sideSrc } from '#lib/art/shelfBoxes.js';
	import { asset } from '$app/paths';
	import Meeple, { ASPECT as MEEPLE_ASPECT } from '#lib/art/Meeple.svelte';
	import Hand, { TIP, ASPECT as HAND_ASPECT } from '#lib/art/Hand.svelte';
	import SpeechBubble from '#lib/art/SpeechBubble.svelte';
	import ThoughtBubble from '#lib/art/ThoughtBubble.svelte';
	import { MEEPLE } from '#lib/art/color.js';
	import { GAMES, PICKS, UI } from './opening/script.js';
	import {
		buildSteps,
		stateAfter,
		initialState,
		clone,
		SHELF,
		SHELF_W,
		SHELF_H,
		TABLE,
		FRIENDS,
		HAND_SIZE,
		CATAN_BOX,
		photoFor,
		isNarrow,
		panToShow,
		PAN_MAX
	} from './opening/timeline.js';
	import { shelfPan } from './opening/pan.js';

	let { onchoose, onstep, onfinish, autoplay = false, reducedMotion = null, height = null } = $props();

	let innerHeight = $state(0);
	let stageW = $state(0);
	let stageH = $state(0);
	let finalEl = $state();
	let stageEl = $state();
	let controlsEl = $state();

	let reduced = $derived(reducedMotion ?? prefersReducedMotion.current);
	let rootH = $derived(height ?? (innerHeight || 700));

	let chosen = $state([]);
	let idx = $state(0);
	let done = $state(true);
	let doneAt = 0; // when the current step finished, so auto-play counts reading time from then
	// svelte-ignore state_referenced_locally
	let auto = $state(autoplay);
	// phone: the meeple stands in front of the shelf in beat 1 and the shelf pans sideways
	let narrow = $derived(isNarrow(stageW));
	let steps = $derived(buildSteps(chosen, { narrow }));
	let step = $derived(steps[idx]);
	let last = $derived(steps.length - 1);

	// ---- tweened scene ----
	const s0 = initialState();
	const ease = { easing: cubicInOut };
	const camT = new Tween(s0.cam, ease);
	const mainT = new Tween(pickXY(s0.main), ease);
	const handT = new Tween(pickXY(s0.hand), ease);
	const gameT = Object.fromEntries(GAMES.map((g) => [g, new Tween(box(s0.games[g]), ease)]));
	const panT = new Tween(0, { easing: cubicInOut }); // phone shelf pan, world px (pan.js)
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
	function finished() {
		done = true;
		doneAt = performance.now();
	}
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
			finished();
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
		finished();
	}

	function finishNow() {
		token++;
		apply(stateAfter(steps, idx), {}, 0, true);
		finished();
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
		finished();
		onstep?.({ index: idx, id: steps[idx].id, beat: steps[idx].beat });
	}

	function replay() {
		token++;
		clearTimeout(pickTimer);
		chosen = [];
		idx = 0;
		apply(initialState(narrow), {}, 0, true);
		finished();
		onstep?.({ index: 0, id: 'pick', beat: 1 });
	}

	// phone or desktop layout of beat 1 (the stage width is only known after mount); the shelf pan
	// eases back to 0 once the story leaves beat 1
	$effect(() => {
		const n = narrow;
		untrack(() => {
			if (idx === 0 && done) apply(initialState(n), {}, 0, true);
		});
	});
	$effect(() => {
		if (idx !== 0 || !narrow) untrack(() => panT.set(0, { duration: reduced ? 0 : 900 }));
	});
	let panOn = $derived(narrow && idx === 0);

	const photo = (src) => (src ? asset(src) : null);

	// Fetch a picked game's photos now (lid for the table, spine for carrying a face-out box), so
	// they don't pop in later.
	const preloaded = new Map();
	function preloadFront(g) {
		if (preloaded.has(g) || typeof Image === 'undefined') return;
		const imgs = [frontSrc(g), sideSrc(g)].filter(Boolean).map((src) => {
			const img = new Image();
			img.decoding = 'async';
			img.src = asset(src);
			return img;
		});
		preloaded.set(g, imgs);
	}

	let pickTimer;
	function toggle(g) {
		if (idx !== 0) return;
		clearTimeout(pickTimer);
		if (chosen.includes(g)) chosen = chosen.filter((c) => c !== g);
		else if (chosen.length < PICKS) {
			chosen = [...chosen, g];
			preloadFront(g);
		}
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
		else if (auto && idx < last) {
			// Reading time counts from when the step finished, so ticking Auto-play on a line that
			// has already been read goes on almost at once instead of starting the wait again.
			const hold = Math.max(2600, (step.speech?.text.length ?? 0) * 55);
			ms = Math.max(700, hold - (performance.now() - doneAt));
		} else return;
		const t = setTimeout(next, ms);
		return () => clearTimeout(t);
	});

	// auto-play on beat 1: if the reader hasn't picked 4 games, pick the rest one at a time after
	// a pause (any pick by the reader restarts the pause). Picking 4 starts beat 2 as usual.
	$effect(() => {
		if (!auto || idx !== 0 || chosen.length >= PICKS) return;
		const wait = chosen.length ? 900 : 2200;
		const t = setTimeout(() => {
			const left = GAMES.filter((g) => !chosen.includes(g));
			toggle(left[Math.floor(Math.random() * left.length)]);
		}, wait);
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
					art: [stageEl, controlsEl].filter(Boolean),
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
	// (minus the phone shelf pan; the meeple adds it back, so it stays put while the shelf slides)
	let tx = $derived(stageW / 2 - (camT.current.x + camT.current.w / 2 + panT.current) * k);
	let ty = $derived(stageH / 2 - (camT.current.y + camT.current.h / 2) * k);

	// ---- speech ----
	const TEXT_COLOR = { main: MEEPLE.blue.text, left: MEEPLE[FRIENDS.left.color].text, right: MEEPLE[FRIENDS.right.color].text };
	const SPEAKER = { main: 'The blue meeple', left: 'The red meeple', right: 'The green meeple' };
	let speech = $derived(step.speech && (done || idx === 0) ? step.speech : null);
	let speakerX = $derived.by(() => {
		if (!speech) return 50;
		const wx = speech.who === 'main' ? mainT.current.x + panT.current : FRIENDS[speech.who].x;
		return stageW ? ((tx + wx * k) / stageW) * 100 : 50;
	});
	let live = $derived(
		step.sr + (speech && idx > 0 ? ` ${SPEAKER[speech.who]} says: ${speech.text}` : idx === 0 ? ` ${speech?.text ?? ''}` : '')
	);
	let selectedCount = $derived(chosen.length);
	// Tab order follows the shelf as it looks: top tier to bottom, left to right, a stack top to bottom.
	// (a stack counts as one place along the tier, at its leftmost box)
	const colX = (g) => (SHELF[g].stack ? Math.min(...GAMES.filter((o) => SHELF[o].stack === SHELF[g].stack).map((o) => SHELF[o].x)) : SHELF[g].x);
	const SHELF_ORDER = [...GAMES].sort((a, b) => SHELF[a].tier - SHELF[b].tier || colX(a) - colX(b) || SHELF[a].y - SHELF[b].y);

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
				<!-- Set like the title it turns into (same font, size, colour and column); "catan" in the
				     title's red. The text is the line exactly as written. -->
				{@const parts = speech.text.split('catan')}
				<p class="final" bind:this={finalEl} id="opening-final-line">
					{#each parts as part, i (i)}<span class="part">{part}</span>{#if i < parts.length - 1}<span class="catan-word">catan</span>{/if}{/each}
				</p>
			{:else}
				{#key idx}
					<SpeechBubble color={TEXT_COLOR[speech.who]} tailX={speakerX} seed={idx + 2}>
						{#if speech.spooky}
							<p class="line spooky">
								<span class="sr-only">{speech.text}</span>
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
	<!-- data-pan-x: on a phone in beat 1, sideways swipes here pan the shelf (pan.js), not the page -->
	<div
		class="stage"
		bind:this={stageEl}
		bind:clientWidth={stageW}
		bind:clientHeight={stageH}
		onclick={() => idx > 0 && next()}
		data-pan-x={panOn ? '' : undefined}
		use:shelfPan={{
			enabled: panOn,
			max: PAN_MAX,
			scale: k,
			get: () => panT.current,
			set: (v, ms) => panT.set(v, { duration: reduced ? 0 : ms }),
			reveal: (el) => (el.getAttribute?.('aria-label') in SHELF ? panToShow(el.getAttribute('aria-label'), panT.current, k, stageW) : null)
		}}
	>
		<div class="world" aria-hidden={idx === 0 ? undefined : 'true'} style:transform="translate({tx}px, {ty}px) scale({k})">
			<div class="el" style:z-index="1"><Shelf width={SHELF_W} height={SHELF_H} /></div>
			<div class="el" style:z-index="1" style:transform="translate({TABLE.x}px, {TABLE.y}px)">
				<Table width={TABLE.w} height={TABLE.h} layer="back" />
			</div>
			<div class="el" style:z-index="3" style={meepleStyle({ ...mainT.current, x: mainT.current.x + panT.current })}>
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

			{#each SHELF_ORDER as g (g)}
				{@const t = gameT[g].current}
				{@const n = chosen.indexOf(g)}
				{@const picked = n >= 0 && idx === 0}
				{@const sh = SHELF[g]}
				{@const onShelf = where[g] === 'shelf'}
				<!-- picked: lifts up, or slides out sideways if another box lies on top of it -->
				<button
					type="button"
					class="el game"
					class:picked
					inert={idx !== 0}
					aria-pressed={n >= 0}
					aria-label={g}
					style:z-index={onShelf ? 2 : where[g] === 'arms' && n < 2 ? 6 : 5}
					style:--hx="{onShelf ? sh.padX : 0}px"
					style:--ht="{onShelf ? sh.padTop : 0}px"
					style:transform="translate({t.x - t.w / 2 + (picked && !sh.clear ? -9 : 0)}px, {t.y - t.h / 2 - (picked && sh.clear ? 7 : 0)}px) rotate({t.rot}deg)"
					onclick={(e) => {
						e.stopPropagation();
						toggle(g);
					}}
				>
					<!-- On the shelf: the spine photo (turned to read like a real spine), or the lid for the
					     face-out boxes. Carried: the spine. On the table: the lid, turned over as it is put
					     down. The drawn box shows if a photo fails to load. -->
					<span class="art">
						<BoxPhoto
							src={photo(photoFor(g, where[g]).front ? frontSrc(g) : sideSrc(g))}
							width={t.w}
							height={t.h}
							rotate={photoFor(g, where[g]).rot}
							name={g}
							color={sh.color}
							turn={!reduced}
						/>
					</span>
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

	<div class="controls" bind:this={controlsEl}>
		<button type="button" class="ctl" onclick={back} disabled={idx === 0}><span aria-hidden="true">‹</span> {UI.back}</button>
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
				{UI.next} <span aria-hidden="true">›</span>
			</button>
		{/if}
	</div>
</section>

<style>
	/* No panel of its own: the opening sits straight on the page's paper, in the same column as
	   the title (Title.svelte), so the story and the title read as one scene. */
	.opening {
		position: relative;
		display: flex;
		flex-direction: column;
		width: 100%;
		max-width: calc(52rem + 2 * var(--gutter));
		margin: 0 auto;
		/* sideways only: after the story ends, the page eases the picture down under the title
		   (handoff.js), past the bottom of this box */
		overflow-x: clip;
		box-sizing: border-box;
	}

	.words {
		flex: none;
		min-height: 5.5rem;
		/* top padding = the title's top padding when the two are joined (Title.svelte .joined) */
		padding: 0.75rem var(--gutter) 0;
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
		font-family: var(--font-ui);
		font-size: var(--step--1);
		color: var(--ink-muted);
	}
	/* Same type as the title's h1, so the line can turn into it without a jump. */
	.final {
		margin: 0;
		font-family: var(--font-display);
		font-size: var(--step-4);
		line-height: 1.02;
		font-weight: 700;
		letter-spacing: -0.01em;
		color: var(--ink);
		animation: rise 700ms ease-out both;
	}
	/* the words after "catan" slide over to where they sit in the title (handoff.js sets left) */
	.part {
		position: relative;
	}
	.catan-word {
		color: var(--catan-red);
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

	/* The picture has no edge: the art fades into the paper at the stage's sides and bottom
	   instead of being cut off by a box. --cut (set by the page's hand-off) masks out everything
	   above it, so the picture dissolves as it scrolls under the title. */
	.stage,
	.controls {
		--cut: -1px;
		--feather: 0px;
		--cut-mask: linear-gradient(to bottom, transparent var(--cut), #000 calc(var(--cut) + var(--feather)));
	}
	.stage {
		position: relative;
		flex: 1 1 auto;
		min-height: 0;
		overflow: hidden;
		cursor: pointer;
		/* the page still scrolls vertically; sideways drags pan the phone shelf (pan.js) */
		touch-action: pan-y;
		--edges: linear-gradient(to right, transparent, #000 var(--gutter), #000 calc(100% - var(--gutter)), transparent),
			linear-gradient(to bottom, transparent, #000 0.75rem, #000 calc(100% - 2.5rem), transparent);
		-webkit-mask-image: var(--cut-mask), var(--edges);
		mask-image: var(--cut-mask), var(--edges);
		-webkit-mask-composite: source-in, source-in;
		mask-composite: intersect;
	}
	.controls {
		-webkit-mask-image: var(--cut-mask);
		mask-image: var(--cut-mask);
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
	/* Thin spines (and the little box on top of a stack) get an invisible, larger tap area. */
	.game::before {
		content: '';
		position: absolute;
		left: calc(-1 * var(--hx, 0px));
		right: calc(-1 * var(--hx, 0px));
		top: calc(-1 * var(--ht, 0px));
		bottom: 0;
	}
	/* White inner ring plus the focus blue, so it shows on the dark shelf as well as on the paper. */
	.game:focus-visible {
		outline: 3px solid #fff;
		outline-offset: 1px;
		box-shadow: 0 0 0 7px var(--focus);
	}
	.art {
		display: block;
		transition: translate 160ms ease-out;
	}
	@media (hover: hover) {
		.game:not([inert]):hover .art {
			translate: 0 -3px;
		}
	}
	/* the glow follows the photo's cut-out edge */
	.game.picked .art {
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
		background-color: var(--paper);
		background-image: var(--paper-grain);
		pointer-events: none;
		animation: veil 320ms ease-out forwards;
	}

	.controls {
		flex: none;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		padding: 0.5rem var(--gutter) calc(0.5rem + env(safe-area-inset-bottom));
	}
	/* Quiet controls on the same paper (no bar, no filled buttons until Next is ready). */
	.ctl {
		min-width: 5.5rem;
		min-height: 44px;
		padding: 0 1rem;
		font: 600 1rem/1 var(--font-ui);
		color: var(--ink);
		background: transparent;
		border: 1.5px solid currentColor;
		border-radius: 999px;
		cursor: pointer;
		transition: background-color 140ms ease-out, transform 140ms ease-out;
	}
	@media (hover: hover) {
		.ctl:not(:disabled):hover {
			background-color: var(--paper-deep);
		}
		.ctl.primary.ready:not(:disabled):hover {
			background-color: #163f7d;
		}
	}
	.ctl:not(:disabled):active {
		transform: scale(0.97);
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
		font: 500 0.95rem var(--font-ui);
		color: var(--ink);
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
	.reduced .art {
		transition: none;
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
