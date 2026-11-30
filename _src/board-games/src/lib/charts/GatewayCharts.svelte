<!--
	Section 4 · Gateway: the two graphs, one bar chart with two states (stage 0 → 1).

	stage 0  "Most recommended": ranked horizontal bars, comments on r/boardgames that name each game
	         (once per comment). The top 6 (the JSON's `highlight` list) in blue, the rest grey. As many of
	         the top 25 as fit the panel.
	stage 1  "Overall ranking on BoardGameGeek": the same chart, re-sorted by BGG rank. The BGG top 10
	         (`bgg_top`; top 5 on a small panel), then the 6 highlighted games at their real ranks, each
	         between its BGG neighbours (`bgg_context`, grey), with a "…" row wherever ranks are skipped.
	         Bar length = BGG rating (Bayesian average), axis from 0.

	Transition (FLIP-style row reorder, one GSAP timeline played forward / reversed):
	rows in both graphs slide to their new place (Gloomhaven #8 → #1); graph-1 rows not in graph 2 slide
	down out of the panel and fade; the BGG top 10 rise from below the panel past the 6 blue rows, which
	sink below the "…" breaks. Bar widths morph from comments to rating; axis, rank numbers and values
	cross-fade. Reduced motion: an instant swap.

	Data: static/data/gateway-graphs.json (fetched; no numbers are written here).
	Chart wording is Claude's (NEXT.md, "Not the user's").

	<GatewayCharts stage={0 | 1} />
-->
<script>
	import { onMount, untrack } from 'svelte';
	import { asset } from '$app/paths';
	import { prefersReducedMotion } from 'svelte/motion';

	let { stage = 0 } = $props();

	const fmt = (n) => n.toLocaleString('en-US');
	const pct = (s) => `${(s * 100).toFixed(1)}%`;
	const rating = (v) => v.toFixed(2);

	/** @type {any} */
	let data = $state(null);
	let failed = $state(false);
	let W = $state(0);
	let H = $state(0);
	let fontFamily = $state('system-ui, sans-serif');
	let plotEl = $state();
	/** @type {any} */ let gsap = null;
	let gsapReady = $state(false);

	/* ---------- data ---------- */
	const hlIds = $derived(new Set(data ? data.highlight.map((g) => g.bgg_id) : []));
	const recommended = $derived(data ? [...data.recommended].sort((a, b) => a.rec_rank - b.rec_rank) : []);

	/* ---------- text measuring ---------- */
	/** @type {CanvasRenderingContext2D | null} */ let ctx = null;
	function measure(text, size, weight = 400) {
		if (typeof document === 'undefined') return text.length * size * 0.55;
		ctx ??= document.createElement('canvas').getContext('2d');
		if (!ctx) return text.length * size * 0.55;
		ctx.font = `${weight} ${size}px ${fontFamily}`;
		return ctx.measureText(text).width;
	}
	function fit(text, size, max, weight = 400) {
		if (measure(text, size, weight) <= max) return text;
		let t = text;
		while (t.length > 3 && measure(t + '…', size, weight) > max) t = t.slice(0, -1);
		return t.trimEnd() + '…';
	}
	function niceStep(max, n) {
		const raw = max / n;
		const p = 10 ** Math.floor(Math.log10(raw));
		for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= raw) return m * p;
		return 10 * p;
	}

	/* ---------- layout: both graphs share the x geometry ---------- */
	const compact = $derived(W < 520);
	const fs = $derived(compact ? 11 : 13);
	const BRK = $derived(compact ? 0.5 : 0.6); // a "…" row is this fraction of a full row

	/** Stack rows (and "…" breaks) from the axis down; returns row height. */
	function stack(list, axisH, maxRow) {
		const units = list.reduce((s, r) => s + (r.break ? BRK : 1), 0);
		const rowH = Math.min((H - axisH) / units, maxRow);
		let y = axisH;
		for (const r of list) {
			const h = (r.break ? BRK : 1) * rowH;
			r.y = y + h / 2;
			y += h;
		}
		return rowH;
	}

	const L = $derived.by(() => {
		if (!data || !W || !H) return null;
		const axisH = compact ? 17 : 20;
		const maxRow = compact ? 24 : 28;

		// graph 1: the top K by recommendations, K = as many as fit (all 25 on a desktop)
		const minRow = compact ? 15 : 18;
		const K = Math.max(6, Math.min(recommended.length, Math.floor((H - axisH) / minRow)));
		const r1 = recommended.slice(0, K).map((r) => ({ ...r }));
		const rowH1 = stack(r1, axisH, maxRow);

		// graph 2: the BGG top N, then each highlighted game between its BGG neighbours (`bgg_context`:
		// the next rank above and below; close highlights already merged into one run by the generator),
		// "…" wherever ranks are skipped. Fit on a small panel, in order: top 5 instead of 10, then
		// tighter rows (down to MIN2), then drop the neighbours around the lowest highlights.
		const MIN2 = compact ? 10 : 11;
		const ctxIds = new Set(data.bgg_context.map((g) => g.bgg_id));
		const hlByRank = [...data.highlight].sort((a, b) => b.bgg_rank - a.bgg_rank); // lowest first
		const build2 = (topN, dropCtx) => {
			const keep = [...data.bgg_top].sort((a, b) => a.bgg_rank - b.bgg_rank).slice(0, topN);
			for (const h of data.highlight) if (!keep.some((g) => g.bgg_id === h.bgg_id)) keep.push(h);
			for (const c of data.bgg_context) if (!dropCtx(c)) keep.push(c);
			keep.sort((a, b) => a.bgg_rank - b.bgg_rank || (a.name < b.name ? -1 : 1));
			/** @type {any[]} */
			const out = [];
			keep.forEach((g, i) => {
				const prev = keep[i - 1];
				// ties share a rank (two games at 430, then 432): the next rank is prev + games at prev
				const tied = prev ? keep.filter((q) => q.bgg_rank === prev.bgg_rank).length : 0;
				if (prev && g.bgg_rank > prev.bgg_rank + tied) out.push({ break: true, key: `brk-${g.bgg_rank}` });
				out.push({ ...g });
			});
			return out;
		};
		const units2 = (list) => list.reduce((s, r) => s + (r.break ? BRK : 1), 0);
		const fits = (list) => (H - axisH) / units2(list) >= MIN2;
		let topN = data.bgg_top.length;
		let dropped = 0; // highlights (lowest first) shown without their neighbours
		const dropFor = (n) => {
			const ids = new Set(hlByRank.slice(0, n).map((h) => h.bgg_rank));
			// a context row goes only if every highlight it sits next to has been dropped
			return (c) => {
				const near = data.highlight.filter((h) => Math.abs(h.bgg_rank - c.bgg_rank) <= 2);
				return near.length > 0 && near.every((h) => ids.has(h.bgg_rank));
			};
		};
		let r2 = build2(topN, () => false);
		if (!fits(r2) && compact) {
			topN = 5;
			r2 = build2(topN, () => false);
		}
		while (!fits(r2) && dropped < hlByRank.length) {
			dropped++;
			r2 = build2(topN, dropFor(dropped));
		}
		const rowH2 = stack(r2, axisH, maxRow);

		// shared x geometry
		const rankW = measure('000', 11);
		const rankX = Math.ceil(rankW) + 2;
		const nameX = rankX + 8;
		const all = [...r1, ...r2.filter((r) => !r.break)];
		const longest = Math.max(...all.map((r) => measure(r.name, fs, hlIds.has(r.bgg_id) ? 600 : 400)));
		const labelW = Math.min(longest, W * (compact ? 0.4 : 0.3));
		const barX = nameX + labelW + 10;
		const maxC = Math.max(...r1.map((r) => r.rec_comments));
		const maxR = Math.max(...r2.filter((r) => !r.break).map((r) => r.bayes_avg_rating));
		const valueW = measure(fmt(maxC), 11) + 8;
		const barMax = Math.max(40, W - barX - valueW);
		const x1 = (v) => (v / maxC) * barMax;
		const x2 = (v) => (v / maxR) * barMax;
		const thick = Math.max(5, Math.min(compact ? 9 : 12, Math.min(rowH1, rowH2) * 0.55));

		const s1 = niceStep(maxC, compact ? 3 : 5);
		const ticks1 = [];
		for (let v = 0; v <= maxC; v += s1) ticks1.push(v);
		const ticks2 = [];
		for (let v = 0; v <= maxR; v += 2) ticks2.push(v);

		// One record per game: where it is in each graph (null = not in that graph).
		/** @type {Map<number, any>} */
		const rows = new Map();
		const get = (r) => {
			if (!rows.has(r.bgg_id)) rows.set(r.bgg_id, { key: r.bgg_id, name: r.name, hl: hlIds.has(r.bgg_id), a: null, b: null });
			return rows.get(r.bgg_id);
		};
		for (const r of r1) {
			get(r).a = { y: r.y, w: x1(r.rec_comments), rank: r.rec_rank, val: fmt(r.rec_comments), d: r };
		}
		for (const r of r2) {
			if (r.break) continue;
			const rec = recommended.find((q) => q.bgg_id === r.bgg_id);
			get(r).b = {
				y: r.y,
				w: x2(r.bayes_avg_rating),
				rank: r.bgg_rank,
				val: rating(r.bayes_avg_rating),
				d: { ...r, rec_rank: r.rec_rank ?? rec?.rec_rank }
			};
		}
		// Games missing from one graph start/end off the panel, below it: the entering block rises
		// as a column (its top row just under the edge); leaving rows drop by most of a panel.
		const list = [...rows.values()];
		const entering = list.filter((r) => !r.a);
		const leaving = list.filter((r) => !r.b);
		const inShift = entering.length ? H - Math.min(...entering.map((r) => r.b.y)) + rowH2 : 0;
		const outShift = H * 0.8;
		for (const r of entering) r.a = { y: r.b.y + inShift, w: r.b.w, rank: null, val: null };
		for (const r of leaving) r.b = { y: r.a.y + outShift, w: r.a.w, rank: null, val: null };
		for (const r of list) {
			r.label = fit(r.name, fs, labelW, r.hl ? 600 : 400);
			r.kind = !r.a.rank ? 'in' : !r.b.rank ? 'out' : r.hl ? 'hl' : 'move';
			r.showVal1 = r.hl && r.a.val;
			r.showVal2 = (r.hl || r.b.rank === 1) && r.b.val;
		}

		return {
			axisH,
			rowH1,
			rowH2,
			rankX,
			nameX,
			barX,
			thick,
			x1,
			x2,
			ticks1,
			ticks2,
			rows: list,
			breaks: r2.filter((r) => r.break),
			r1,
			r2,
			topN,
			dropped
		};
	});

	/* ---------- motion: one timeline, played forward (0 → 1) or reversed ---------- */
	// p[key] = 0 (graph 1) … 1 (graph 2) per row; p.ax = axis/legend cross-fade; p.brk = "…" rows.
	/** @type {Record<string, number>} */
	let p = $state({ ax: 0, brk: 0 });
	let shownStage = 0;
	/** @type {any} */ let tl = null;

	function build() {
		tl?.kill();
		tl = null;
		if (!L) return;
		const init = { ax: 0, brk: 0 };
		for (const r of L.rows) init[r.key] = 0;
		p = init;
		if (!gsap) return;
		tl = gsap.timeline({ paused: true });
		const by = (k) => L.rows.filter((r) => r.kind === k);
		// grey rows leave first, bottom ones first
		by('out')
			.sort((a, b) => b.a.y - a.a.y)
			.forEach((r, i) => tl.to(p, { [r.key]: 1, duration: 0.6, ease: 'power2.in' }, i * 0.012));
		// the 6 blue rows sink, the last-recommended first (it lands highest)
		by('hl')
			.sort((a, b) => b.a.rank - a.a.rank)
			.forEach((r, i) => tl.to(p, { [r.key]: 1, duration: 1.15, ease: 'power3.inOut' }, 0.12 + i * 0.05));
		// games in both lists slide to their new rank
		by('move').forEach((r) => tl.to(p, { [r.key]: 1, duration: 1.05, ease: 'power3.inOut' }, 0.2));
		// the BGG top 10 and the highlights' neighbours flood up from below, #1 first
		const ins = by('in').sort((a, b) => a.b.y - b.b.y);
		const gap = Math.min(0.045, 0.8 / Math.max(1, ins.length));
		ins.forEach((r, i) => tl.to(p, { [r.key]: 1, duration: 1.0, ease: 'power3.out' }, 0.3 + i * gap));
		tl.to(p, { ax: 1, duration: 0.7, ease: 'power1.inOut' }, 0.3);
		tl.to(p, { brk: 1, duration: 0.35, ease: 'power1.out' }, 1.1);
		tl.progress(shownStage);
	}

	function snap(s) {
		if (tl) {
			tl.pause();
			tl.progress(s);
		} else {
			for (const k in p) p[k] = s;
		}
	}

	// Layout or GSAP changes rebuild (snapping to the current stage); stage changes animate.
	$effect(() => {
		L;
		gsapReady;
		untrack(() => {
			shownStage = stage;
			build();
			if (!tl) snap(stage);
		});
	});
	$effect(() => {
		const s = stage;
		untrack(() => {
			if (s === shownStage) return;
			shownStage = s;
			tip = null;
			if (!tl || prefersReducedMotion.current) return snap(s);
			tl.timeScale(s === 1 ? 1 : 1.15);
			if (s === 1) tl.play();
			else tl.reverse();
		});
	});

	/* ---------- per-frame geometry ---------- */
	const lerp = (a, b, t) => a + (b - a) * t;
	function geo(r) {
		const t = p[r.key] ?? 0;
		const y = lerp(r.a.y, r.b.y, t);
		const w = lerp(r.a.w, r.b.w, t);
		let op = 1;
		if (r.kind === 'out') op = 1 - Math.min(1, t * 2.5);
		if (r.kind === 'in') op = Math.min(1, t * 2.2);
		// numbers swap quickly mid-move, so a row never shows two ranks for long
		const swap = Math.min(1, Math.max(0, (t - 0.4) / 0.2));
		return { t, y, w, op, swap };
	}

	/* ---------- hover / tap details ---------- */
	/** @type {{x:number,y:number,lines:string[],title:string} | null} */
	let tip = $state(null);
	function showTip(e, r) {
		const box = plotEl.getBoundingClientRect();
		tip = { x: e.clientX - box.left, y: e.clientY - box.top, title: r.name, lines: tipLines(r) };
	}
	function tipLines(r) {
		if (shownStage === 0) {
			const d = r.a.d;
			return [`${fmt(d.rec_comments)} comments`, `${pct(d.share)} of all ${fmt(data.meta.total_rec_comments)}`, `#${d.rec_rank} most recommended`];
		}
		const d = r.b.d;
		const out = [`BGG rating ${rating(d.bayes_avg_rating)}`, `BGG rank ${fmt(d.bgg_rank)} of ${fmt(data.meta.bgg_games)}`];
		if (d.rec_rank) out.push(`#${fmt(d.rec_rank)} most recommended`);
		return out;
	}
	const tipStyle = $derived.by(() => {
		if (!tip) return '';
		const left = Math.min(Math.max(tip.x + 12, 0), Math.max(0, W - 200));
		const top = tip.y > H * 0.6 ? tip.y - 76 : tip.y + 14;
		return `left:${left}px;top:${top}px`;
	});

	onMount(() => {
		fontFamily = getComputedStyle(plotEl).fontFamily || fontFamily;
		let cancelled = false;
		fetch(asset('data/gateway-graphs.json'))
			.then((r) => {
				if (!r.ok) throw new Error(`gateway-graphs.json: ${r.status}`);
				return r.json();
			})
			.then((d) => {
				if (!cancelled) data = d;
			})
			.catch(() => {
				if (!cancelled) failed = true;
			});
		import('gsap').then((m) => {
			if (cancelled) return;
			gsap = m.gsap;
			gsapReady = true;
		});
		return () => {
			cancelled = true;
			tl?.kill();
		};
	});

	const bar = (x0, yc, w, t) => {
		// Square at the baseline, 4px rounded data-end.
		const r = Math.min(4, w / 2, t / 2);
		const y0 = yc - t / 2;
		if (w <= 0.5) return '';
		return `M${x0},${y0}H${x0 + w - r}a${r},${r} 0 0 1 ${r},${r}V${y0 + t - r}a${r},${r} 0 0 1 ${-r},${r}H${x0}Z`;
	};
</script>

<div class="panel paper-shadow">
	<div class="paper torn inner">
		<header class="heads">
			<div class="head" class:on={stage === 0} aria-hidden={stage !== 0}>
				<h3 id="gw-title-1">Most recommended games on r/boardgames</h3>
				<p class="sub">Recommendation comments naming each game</p>
			</div>
			<div class="head" class:on={stage === 1} aria-hidden={stage !== 1}>
				<h3 id="gw-title-2">Overall ranking on BoardGameGeek</h3>
				<p class="sub">
					{#if data}Bar: BGG rating (Bayesian average, out of 10). Number: rank among {fmt(data.meta.bgg_games)} games{/if}
				</p>
			</div>
			<ul class="legend" aria-hidden="true">
				<li><span class="sw hl"></span>Top 6 most recommended</li>
				<li><span class="sw other"></span>Other game</li>
			</ul>
		</header>

		<div
			class="plot"
			role="presentation"
			bind:this={plotEl}
			bind:clientWidth={W}
			bind:clientHeight={H}
			onpointerleave={() => (tip = null)}
			onpointerdown={(e) => {
				if (!(/** @type {Element} */ (e.target).classList?.contains('hit'))) tip = null;
			}}
		>
			{#if L}
				<svg
					width={W}
					height={H}
					viewBox="0 0 {W} {H}"
					role="img"
					aria-labelledby={stage === 0 ? 'gw-title-1' : 'gw-title-2'}
					aria-describedby={stage === 0 ? 'gw-table-1' : 'gw-table-2'}
				>
					<defs>
						<clipPath id="gw-clip"><rect x="-40" y="0" width={W + 80} height={H + 1} /></clipPath>
					</defs>

					<!-- axes: comments (graph 1) and rating (graph 2), cross-faded -->
					<g opacity={1 - p.ax} style:visibility={p.ax > 0.99 ? 'hidden' : 'visible'}>
						{#each L.ticks1 as v (v)}
							<line class="grid" x1={L.barX + L.x1(v)} x2={L.barX + L.x1(v)} y1={L.axisH - 4} y2={H} />
							<text class="tick-top" x={L.barX + L.x1(v)} y={L.axisH - 8} text-anchor={v === 0 ? 'start' : 'middle'}>
								{fmt(v)}
							</text>
						{/each}
					</g>
					<g opacity={p.ax} style:visibility={p.ax < 0.01 ? 'hidden' : 'visible'}>
						{#each L.ticks2 as v (v)}
							<line class="grid" x1={L.barX + L.x2(v)} x2={L.barX + L.x2(v)} y1={L.axisH - 4} y2={H} />
							<text class="tick-top" x={L.barX + L.x2(v)} y={L.axisH - 8} text-anchor={v === 0 ? 'start' : 'middle'}>
								{v}
							</text>
						{/each}
					</g>

					<!-- "…" where BGG ranks are skipped (graph 2) -->
					<g opacity={p.brk} style:visibility={p.brk < 0.01 ? 'hidden' : 'visible'}>
						{#each L.breaks as b (b.key)}
							<text class="brk" x={L.nameX} y={b.y} dy="0.05em">…</text>
						{/each}
					</g>

					<!-- the rows: grey under blue, so the falling blue rows stay readable -->
					<g clip-path="url(#gw-clip)">
						{#each [...L.rows].sort((a, b) => Number(a.hl) - Number(b.hl)) as r (r.key)}
							{@const g = geo(r)}
							{#if g.op > 0.01 && g.y < H + L.rowH1}
								<g class="row" class:hl={r.hl} opacity={g.op}>
									{#if r.a.rank}<text class="rank" x={L.rankX} y={g.y} dy="0.35em" text-anchor="end" opacity={r.b.rank ? 1 - g.swap : 1}>{r.a.rank}</text>{/if}
									{#if r.b.rank}<text class="rank" x={L.rankX} y={g.y} dy="0.35em" text-anchor="end" opacity={r.a.rank ? g.swap : 1}>{fmt(r.b.rank)}</text>{/if}
									<text class="name" x={L.nameX} y={g.y} dy="0.35em" font-size={fs}>{r.label}</text>
									<path class="bar" d={bar(L.barX, g.y, g.w, L.thick)} />
									{#if r.showVal1}<text class="val" x={L.barX + g.w + 5} y={g.y} dy="0.35em" opacity={1 - g.swap}>{r.a.val}</text>{/if}
									{#if r.showVal2}<text class="val" x={L.barX + g.w + 5} y={g.y} dy="0.35em" opacity={g.swap}>{r.b.val}</text>{/if}
								</g>
							{/if}
						{/each}
					</g>

					<!-- hover / tap targets for the shown graph -->
					{#each L.rows as r (r.key)}
						{@const s = stage === 0 ? r.a : r.b}
						{#if s.rank}
							<rect
								class="hit"
								x="0"
								y={s.y - (stage === 0 ? L.rowH1 : L.rowH2) / 2}
								width={W}
								height={stage === 0 ? L.rowH1 : L.rowH2}
								role="presentation"
								onpointerenter={(e) => showTip(e, r)}
								onpointermove={(e) => showTip(e, r)}
								onpointerdown={(e) => showTip(e, r)}
							/>
						{/if}
					{/each}
				</svg>
			{/if}

			{#if failed}
				<p class="failed">The chart data could not load. Reload the page to try again.</p>
			{/if}

			{#if tip}
				<div class="tip" style={tipStyle} aria-hidden="true">
					<strong>{tip.lines[0]}</strong>
					<span class="tip-name">{tip.title}</span>
					{#each tip.lines.slice(1) as l}<span>{l}</span>{/each}
				</div>
			{/if}
		</div>

		<!-- Phone: graph 2 shows the BGG top 5 instead of 10. The note keeps its line on both graphs
		     (hidden on graph 1), so switching graphs doesn't resize the plot. -->
		{#if data && L && L.topN < data.bgg_top.length}
			<p class="note" class:on={stage === 1} aria-hidden={stage !== 1}>Top {L.topN} shown</p>
		{/if}
		<p class="source">Sources: Reddit r/boardgames, 2015 to Nov 2026; BoardGameGeek ratings, 2021.</p>

		{#if L}
			<table id="gw-table-1" class="sr-only">
				<caption>Most recommended games on r/boardgames. The top 6 are highlighted.</caption>
				<thead>
					<tr>
						<th scope="col">Recommendation rank</th>
						<th scope="col">Game</th>
						<th scope="col">Comments</th>
					</tr>
				</thead>
				<tbody>
					{#each L.r1 as r (r.bgg_id)}
						<tr>
							<td>{r.rec_rank}</td>
							<th scope="row">{r.name}</th>
							<td>{fmt(r.rec_comments)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
			<table id="gw-table-2" class="sr-only">
				<caption>
					BoardGameGeek's top {L.topN} games and the overall rank of the 6 most recommended games, out of {fmt(
						data.meta.bgg_games
					)} games, with the games ranked just above and below them.
				</caption>
				<thead>
					<tr>
						<th scope="col">BGG rank</th>
						<th scope="col">Game</th>
						<th scope="col">BGG rating (Bayesian average)</th>
						<th scope="col">Recommendation rank</th>
					</tr>
				</thead>
				<tbody>
					{#each L.r2.filter((r) => !r.break) as r (r.bgg_id)}
						<tr>
							<td>{fmt(r.bgg_rank)}</td>
							<th scope="row">{r.name}</th>
							<td>{rating(r.bayes_avg_rating)}</td>
							<td>{r.rec_rank ? fmt(r.rec_rank) : ''}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}
	</div>
</div>

<style>
	.panel {
		--hl: var(--meeple-blue);
		--other: #c9bead;
		--grid: #ece4d6;
		width: 100%;
		/* on very wide screens the bars would run a long way from their labels: cap the panel and centre it */
		max-width: 68rem;
		margin-inline: auto;
		height: 100%;
		display: flex;
	}
	.inner {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		padding: calc(var(--tear-size) + 0.5rem) calc(var(--tear-size) + 0.6rem) calc(var(--tear-size) + 0.35rem);
		font-family: var(--font-ui);
		color: var(--ink);
	}

	/* Two headers stacked in one cell, crossfaded; one shared legend under them. */
	.heads {
		display: grid;
	}
	.head {
		grid-area: 1 / 1;
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 350ms ease,
			visibility 0s linear 350ms;
	}
	.head.on {
		opacity: 1;
		visibility: visible;
		transition: opacity 450ms ease 250ms;
	}
	h3 {
		font-family: var(--font-body);
		font-size: clamp(1rem, 0.85rem + 0.8vw, 1.45rem);
		line-height: 1.2;
		margin: 0 0 0.2rem;
		text-wrap: balance;
	}
	.sub {
		margin: 0 0 0.3rem;
		font-size: 0.75rem;
		line-height: 1.35;
		color: var(--ink-muted);
	}
	.legend {
		list-style: none;
		margin: 0 0 0.35rem;
		padding: 0;
		display: flex;
		gap: 0.2rem 1rem;
		flex-wrap: wrap;
		font-size: 0.75rem;
		color: var(--ink-muted);
	}
	.legend li {
		display: flex;
		align-items: center;
		gap: 0.35rem;
	}
	.sw {
		display: inline-block;
		width: 0.8rem;
		height: 0.55rem;
		border-radius: 0 2px 2px 0;
	}
	.sw.hl {
		background: var(--hl);
	}
	.sw.other {
		background: var(--other);
	}

	.plot {
		position: relative;
		flex: 1;
		min-height: 0;
	}
	svg {
		position: absolute;
		inset: 0;
		max-width: none;
		overflow: visible;
		font-family: var(--font-ui);
		font-variant-numeric: tabular-nums;
		user-select: none;
		-webkit-user-select: none;
	}

	.grid {
		stroke: var(--grid);
		stroke-width: 1;
	}
	.tick-top {
		font-size: 11px;
		fill: var(--ink-muted);
	}
	.rank {
		font-size: 11px;
		fill: var(--ink-muted);
	}
	.name {
		fill: var(--ink);
	}
	.row.hl .name {
		font-weight: 600;
	}
	.bar {
		fill: var(--other);
	}
	.row.hl .bar {
		fill: var(--hl);
	}
	.val {
		font-size: 11px;
		fill: var(--ink-muted);
	}
	.brk {
		font-size: 14px;
		fill: var(--ink-muted);
		letter-spacing: 0.1em;
	}
	.hit {
		fill: transparent;
		cursor: default;
	}

	.tip {
		position: absolute;
		z-index: 2;
		pointer-events: none;
		min-width: 9rem;
		max-width: 13rem;
		background: var(--card);
		border-radius: 6px;
		box-shadow: 0 4px 16px rgb(60 40 20 / 0.22);
		padding: 0.45rem 0.6rem;
		font-size: 0.75rem;
		line-height: 1.35;
		color: var(--ink-muted);
		display: flex;
		flex-direction: column;
	}
	.tip strong {
		font-size: 0.875rem;
		color: var(--ink);
		font-variant-numeric: tabular-nums;
	}
	.tip-name {
		color: var(--ink);
	}

	.note {
		margin: 0.3rem 0 0;
		font-size: 0.6875rem;
		line-height: 1.3;
		color: var(--ink-muted);
		visibility: hidden;
	}
	.note.on {
		visibility: visible;
	}
	.failed {
		margin: 1rem 0;
		font-size: 0.875rem;
		color: var(--ink-muted);
	}
	.source {
		margin: 0.35rem 0 0;
		font-size: 0.6875rem;
		line-height: 1.3;
		color: var(--ink-muted);
	}

	@media (min-width: 700px) {
		.inner {
			padding: calc(var(--tear-size) + 0.9rem) calc(var(--tear-size) + 1.1rem) calc(var(--tear-size) + 0.6rem);
		}
		.sub {
			font-size: 0.875rem;
		}
		.legend {
			font-size: 0.8125rem;
		}
		.source {
			font-size: 0.75rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.head,
		.head.on {
			transition: none;
		}
	}
</style>
