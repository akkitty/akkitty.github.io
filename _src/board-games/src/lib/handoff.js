// Scroll-linked hand-offs between sections 1 → 2 → 3 (storyboard: "Those words transition into the
// title"; "Only 'catan' falls down from the title to make up the new line").
//
// Both use the same trick: the arriving words are moved (translate + scale) so that, at the start of
// the scroll range, they sit exactly on top of the departing words, then slide home as the reader
// scrolls. The two cross-fade at the start. Only transform and opacity change, set straight on the
// elements, so nothing re-renders while scrolling. Under reduced motion nothing is touched.

const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Layout box in document px, ignoring any transforms (so our own moves don't feed back). */
function pageBox(el) {
	let x = 0;
	let y = 0;
	for (let e = el; e; e = e.offsetParent) {
		x += e.offsetLeft;
		y += e.offsetTop;
	}
	return { x, y };
}

/** Where the text itself starts (a centred line's box is wider than its words). */
function textBox(el) {
	const range = document.createRange();
	range.selectNodeContents(el);
	const r = range.getBoundingClientRect();
	return { x: r.left + window.scrollX, y: r.top + window.scrollY };
}

const fontSize = (el) => parseFloat(getComputedStyle(el).fontSize);

/**
 * Move `el` (whose own place is `to`, document px) so it glides on screen from where `from` was
 * when the scroll range started (y0) to its own place when the range ends (y1). Before y0 it sits
 * on `from`; after y1 it is untouched.
 */
function glide(el, from, to, k, y, y0, y1) {
	const yc = Math.min(y1, Math.max(y0, y));
	const e = ease((yc - y0) / Math.max(1, y1 - y0));
	const startScreen = from.y - y0;
	const endScreen = to.y - y1;
	const dy = startScreen + (endScreen - startScreen) * e - to.y + yc;
	const dx = (from.x - to.x) * (1 - e);
	const s = k + (1 - k) * e;
	el.style.transformOrigin = '0 0';
	el.style.transform = `translate(${dx}px, ${dy}px) scale(${s})`;
}

/** Keep `el` still on screen from y0 on (it scrolls normally before), while it fades out. */
function hold(el, y, y0, y1) {
	el.style.transform = `translateY(${Math.min(y1, Math.max(y0, y)) - y0}px)`;
}

function clear(...els) {
	for (const el of els) {
		if (!el) continue;
		el.style.transform = '';
		el.style.transformOrigin = '';
		el.style.opacity = '';
	}
}

/**
 * @param {() => {
 *   openingLine: HTMLElement | null,  // the opening's last line, only while it is on screen
 *   openingTop: HTMLElement,           // the opening's slot
 *   title: HTMLElement,                // the title's <h1>
 *   titleCatan: HTMLElement,           // "Catan" inside the title
 *   heading: HTMLElement,              // the map's heading
 *   headingCatan: HTMLElement,         // "catan" inside it
 *   headingRest: HTMLElement[],        // the other words of the heading
 *   reduced: boolean
 * }} get
 */
export function handoffs(get) {
	let m = null; // measurements, refreshed on resize / layout change
	let raf = 0;

	function measure() {
		const g = get();
		if (!g.title || !g.titleCatan || !g.headingCatan || !g.openingTop) return (m = null);
		m = {
			openingTop: pageBox(g.openingTop).y,
			titleTop: pageBox(g.title.closest('header') ?? g.title).y,
			headingTop: pageBox(g.heading).y,
			title: pageBox(g.title),
			titleSize: fontSize(g.title),
			titleCatan: pageBox(g.titleCatan),
			titleCatanSize: fontSize(g.titleCatan),
			headingCatan: pageBox(g.headingCatan),
			headingCatanSize: fontSize(g.headingCatan),
			line: g.openingLine ? textBox(g.openingLine) : null,
			lineSize: g.openingLine ? fontSize(g.openingLine) : 0
		};
		// Screen y where the heading lands: just below where "Catan" sat in the title.
		const catanScreen = m.titleCatan.y - m.titleTop;
		m.dropTo = Math.min(window.innerHeight * 0.6, catanScreen + window.innerHeight * 0.08);
	}

	function frame() {
		raf = 0;
		const g = get();
		if (g.reduced || !m) {
			clear(g.title, g.openingTop, g.openingLine, g.titleCatan, g.headingCatan, ...g.headingRest);
			return;
		}
		const y = window.scrollY;

		// 1 → 2: the opening's last line becomes the title, over the scroll from the opening to the title.
		if (g.openingLine && m.line) {
			const [y0, y1] = [m.openingTop, m.titleTop];
			glide(g.title, m.line, m.title, m.lineSize / m.titleSize, y, y0, y1);
			const fadeEnd = y0 + 0.2 * (y1 - y0);
			hold(g.openingLine, y, y0, fadeEnd);
			const fade = clamp((y - y0) / Math.max(1, fadeEnd - y0));
			g.title.style.opacity = String(fade);
			g.openingLine.style.opacity = String(1 - fade);
			// The picture fades too, so the title never sits on top of the meeple (Claude's choice).
			g.openingTop.style.opacity = String(1 - clamp((y - y0) / Math.max(1, 0.4 * (y1 - y0))));
		} else {
			clear(g.title, g.openingTop);
		}

		// 2 → 3: only "catan" falls from the title into the map's heading; the rest fades in. The
		// move ends with the heading a little below where "Catan" sat, so the word drops into place.
		const y0 = m.titleTop;
		const y1 = Math.max(y0 + 1, m.headingTop - m.dropTo);
		glide(g.headingCatan, m.titleCatan, m.headingCatan, m.titleCatanSize / m.headingCatanSize, y, y0, y1);
		const swapEnd = y0 + 0.12 * (y1 - y0);
		hold(g.titleCatan, y, y0, swapEnd);
		const swap = clamp((y - y0) / Math.max(1, swapEnd - y0));
		g.headingCatan.style.opacity = String(swap);
		g.titleCatan.style.opacity = String(1 - swap);
		const rest = String(clamp((y - (y0 + 0.55 * (y1 - y0))) / Math.max(1, 0.45 * (y1 - y0))));
		for (const el of g.headingRest) el.style.opacity = rest;
	}

	const schedule = () => {
		if (!raf) raf = requestAnimationFrame(frame);
	};
	const remeasure = () => {
		measure();
		schedule();
	};

	window.addEventListener('scroll', schedule, { passive: true });
	window.addEventListener('resize', remeasure);
	const ro = new ResizeObserver(remeasure);
	ro.observe(document.body);
	document.fonts?.ready.then(remeasure);
	remeasure();

	return {
		/** Call when the opening's last line appears or goes away, or reduced motion changes. */
		update: remeasure,
		destroy() {
			window.removeEventListener('scroll', schedule);
			window.removeEventListener('resize', remeasure);
			ro.disconnect();
			cancelAnimationFrame(raf);
			const g = get();
			clear(g.title, g.openingTop, g.openingLine, g.titleCatan, g.headingCatan, ...g.headingRest);
		}
	};
}
