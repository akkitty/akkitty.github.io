// The story's "stops": the scroll positions the Next button (NextButton.svelte) and wheel / swipe / key
// paging (pager.svelte.js) move between, one per section, scroll step or hand-off. Every stop is a scroll position (document px) where something has
// finished arriving, so a click never lands halfway through an animation:
//
//   top          the opening (page top), so paging up returns to it
//   title        the opening's last line has become the title (handoff.js ends the morph at the
//                title header's top)
//   map-heading  "catan" has fallen into "If not catan, then what?" (handoff.js: heading at `dropTo`)
//   map          the map heading at the top of the screen, the map below it
//   overchoice   each 3b step card centred on screen
//   gateway      section 4's top (arch centred, facing); its two text cards centred; its two chart
//                steps just past the step line (Scrolly offset 0.6), where the graphs switch
//   catan        section 5's paragraph, then its question screen
//   …            the tops of sections 6–9 and Methods
//
// Sections built later can add their own: any element with `data-stop` is a stop at its top, or with
// `data-stop="center"` centred on screen. Positions are read from the layout (offsetTop), so the
// hand-offs' own transforms don't move them. Call `computeStops()` again after resizes.

/** Layout top in document px, ignoring transforms (same as handoff.js). */
function pageTop(el) {
	let y = 0;
	for (let e = el; e; e = e.offsetParent) y += e.offsetTop;
	return y;
}

const vh = () => window.innerHeight;
const top = (el, gap = 0) => pageTop(el) - gap;
const centre = (el) => pageTop(el) + el.offsetHeight / 2 - vh() / 2;
// Just past the line where Scrolly (offset 0.6) makes the step active and ScrollTrigger ends.
const trigger = (el) => pageTop(el) - vh() * 0.6 + 4;

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

/** Where the map heading ends its fall (mirrors handoff.js `dropTo`). */
function headingLanding(reduced) {
	const heading = $('#landscape-heading');
	if (!heading) return [];
	const header = $('header.title');
	const catan = header?.querySelector('h1 .catan');
	if (reduced || !header || !catan) return [];
	const catanScreen = pageTop(catan) - pageTop(header);
	const dropTo = Math.min(vh() * 0.6, catanScreen + vh() * 0.08);
	return [{ name: 'map-heading', y: pageTop(heading) - dropTo }];
}

/**
 * @param {{ reduced?: boolean }} [opts]
 * @returns {{ name: string, y: number }[]} sorted, clamped to the page, near-duplicates removed
 */
export function computeStops({ reduced = false } = {}) {
	const list = [];
	const add = (name, els, at) => els.forEach((el, i) => el && list.push({ name: els.length > 1 ? `${name}-${i + 1}` : name, y: at(el) }));

	list.push({ name: 'top', y: 0 });
	add('title', [$('header.title')], (el) => top(el));
	list.push(...headingLanding(reduced));
	add('map', [$('#landscape-heading')], (el) => top(el, 16));
	add('overchoice', $$('#overchoice [data-step]'), centre);
	add('gateway', [$('#gateway')], (el) => top(el));
	add('gateway-card', $$('#gateway [data-step]:has(.step-card)'), centre);
	add('gateway-chart', $$('#gateway [data-step]:not(:has(.step-card))'), trigger);
	add('catan', [$('#catan')], (el) => top(el));
	add('catan-question', [$('#catan-question')?.closest('.stage')], (el) => top(el));
	for (const id of ['flowchart', 'recommendation', 'conclusion', 'replay', 'methods']) add(id, [$(`#${id}`)], (el) => top(el));
	add('stop', $$('[data-stop]'), (el) => (el.dataset.stop === 'center' ? centre(el) : top(el)));

	const max = document.documentElement.scrollHeight - vh();
	const out = [];
	for (const s of list
		.map((s) => ({ name: s.name, y: Math.round(Math.min(max, Math.max(0, s.y))) }))
		.sort((a, b) => a.y - b.y)) {
		// Two stops closer than a fifth of a screen read as one: keep the later (further along) one.
		const prev = out[out.length - 1];
		if (prev && s.y - prev.y < vh() * 0.2) out.pop();
		out.push(s);
	}
	return out;
}

/** The first stop below scroll position `y` (with a small threshold), or null at the end. */
export function nextStop(stops, y, threshold = 8) {
	return stops.find((s) => s.y > y + threshold) ?? null;
}

/** The last stop above scroll position `y` (with a small threshold), or null at the top. */
export function prevStop(stops, y, threshold = 8) {
	return stops.findLast((s) => s.y < y - threshold) ?? null;
}

/**
 * Where free scrolling starts: from the top of Methods (long text at the end) to the bottom of the
 * page, wheel, swipe and keys scroll natively instead of paging. Infinity if there is no such part.
 */
export function freeScrollStart() {
	const el = $('#methods');
	if (!el) return Infinity;
	return Math.min(document.documentElement.scrollHeight - vh(), pageTop(el));
}
