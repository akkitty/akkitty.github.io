// Scroll-linked hand-offs between sections 1 → 2 → 3 (storyboard: "Those words transition into the
// title"; "Only 'catan' falls down from the title to make up the new line").
//
// Both use the same trick: the arriving words are moved (translate + scale) so that, at the start of
// the scroll range, they sit exactly on top of the departing words, then slide home as the reader
// scrolls. The two cross-fade at the start. Only transform, opacity and a mask edge change, set
// straight on the elements, so nothing re-renders while scrolling. Under reduced motion nothing is
// touched.
//
// 1 → 2 is one scene, pinned: the opening's last line is set exactly like the title (same font,
// size, colour and column) and the title's <h1> sits exactly on it. While the reader scrolls from
// the opening to the title, the whole title is held still on screen (so is the opening's picture):
// the line cross-fades into the h1 in place (only "catan" → "Catan" and "... pt 1" change), the
// story's buttons fade away, the picture eases down and a little smaller to become the title's
// picture, and the subtitle and byline rise into the gap between them. Nothing leaves the screen
// and nothing jumps; at the end of the range everything scrolls on together, as one title screen.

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

const fontSize = (el) => parseFloat(getComputedStyle(el).fontSize);

function clearStyles(els) {
	for (const el of els ?? []) {
		if (!el) continue;
		el.style.transform = '';
		el.style.transformOrigin = '';
		el.style.opacity = '';
		el.style.visibility = '';
	}
}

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
	return to.y - y + dy; // its top on screen now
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
		el.style.pointerEvents = '';
	}
}


/** Where the picture ends up: under the byline, as large as fits the rest of the screen. */
function artLayout(g, m) {
	const header = g.title.closest('header');
	const rest = header ? [...header.children].filter((c) => c !== g.title) : [];
	const lastText = rest[rest.length - 1];
	if (m.stage && lastText) {
		const textBottom = pageBox(lastText).y + lastText.offsetHeight - m.titleTop; // screen px at the end
		const to = textBottom + Math.min(24, window.innerHeight * 0.03);
		// The stage has empty paper above the drawing: line up the drawing itself, not the stage.
		// (Measured as a share of the stage's on-screen box, so our own transform doesn't matter.)
		const sr = g.openingArt[0].getBoundingClientRect();
		let top = Infinity;
		for (const el of g.openingArt[0].querySelectorAll('.world > .el')) {
			const r = el.getBoundingClientRect();
			const inside = r.bottom > sr.top && r.top < sr.bottom && r.right > sr.left && r.left < sr.right;
			if (r.width && r.height && inside) top = Math.min(top, r.top);
		}
		const empty = Number.isFinite(top) && sr.height ? Math.max(0, ((top - sr.top) / sr.height) * m.stage.h) : 0;
		const room = window.innerHeight - to - 32; // end clear of the next heading
		m.artScale = Math.max(0.45, Math.min(1, room / Math.max(1, m.stage.h - empty)));
		// stage top on screen at the start of the range is m.stage.y - m.openingTop
		m.artDrop = to - empty * m.artScale - (m.stage.y - m.openingTop);
	}
}

/**
 * @param {() => {
 *   openingLine: HTMLElement | null,  // the opening's last line, only while it is on screen
 *   openingArt: HTMLElement[],         // the opening's picture and controls (dissolve under the title)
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
		// Joined: pull the title up so its subtitle comes straight after the opening (the h1 itself
		// is moved onto the opening's line while that is on screen). The lift is measured from the
		// layout inside the header, so it doesn't depend on the margin it sets.
		const header = g.title.closest('header');
		if (header) {
			const lift = g.openingLine && !g.reduced
				? pageBox(g.title).y - pageBox(header).y + g.title.offsetHeight
				: 0;
			header.style.marginTop = lift ? `${-lift}px` : '';
		}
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
			titleH: g.title.offsetHeight,
			// The line is set like the title, so line and title are matched box to box.
			line: g.openingLine ? pageBox(g.openingLine) : null,
			stage: g.openingArt?.[0] ? { ...pageBox(g.openingArt[0]), h: g.openingArt[0].offsetHeight } : null
		};
		// "Catan" in the title is wider than "catan" in the line, so the words after it sit a little
		// further right. While the two cross-fade, both copies of those words meet halfway.
		m.wordShift = 0;
		const lc = g.openingLine?.querySelector('.catan-word');
		const la = g.openingLine?.querySelectorAll('.part')[1];
		const tc = g.title.querySelector('.catan');
		if (lc && la && tc && la.getClientRects()[0]) {
			const sameLine = Math.abs(la.getClientRects()[0].top - lc.getBoundingClientRect().top) < 4;
			if (sameLine) m.wordShift = tc.offsetWidth - lc.offsetWidth;
		}
		// Where the picture ends up: worked out on the first frame of the hand-off (artLayout), when
		// the opening's last scene has surely settled.
		m.artDrop = null;
		// Screen y where the heading lands: just below where "Catan" sat in the title.
		const catanScreen = m.titleCatan.y - m.titleTop;
		m.dropTo = Math.min(window.innerHeight * 0.6, catanScreen + window.innerHeight * 0.08);
	}

	function frame() {
		raf = 0;
		const g = get();
		if (g.reduced || !m) {
			const header = g.title?.closest('header');
			clear(g.title, g.openingTop, g.openingLine, g.titleCatan, g.headingCatan, header, ...g.headingRest);
			clearStyles([...(header ? [...header.children] : []), ...(g.openingArt ?? [])]);
			const ta = g.title?.querySelector('.after');
			if (ta) ta.style.left = '';
			return;
		}
		const y = window.scrollY;

		// 1 → 2: the opening's last line becomes the title in place; the scene is held still from the
		// opening's top (y0) to the title's top (y1) and plays as the reader scrolls through it.
		const header = g.title.closest('header');
		const titleRest = header ? [...header.children].filter((c) => c !== g.title) : [];
		const [stage, controls] = g.openingArt ?? [];
		if (g.openingLine && m.line && header) {
			const [y0, y1] = [m.openingTop, m.titleTop];
			const yc = Math.min(y1, Math.max(y0, y));
			const p = clamp((yc - y0) / Math.max(1, y1 - y0));
			const e = ease(p);
			const held = yc - y0; // how far the opening has scrolled while held still
			// The title is held at its final place on screen (its top at the screen top).
			header.style.transform = `translateY(${yc - y1}px)`;
			// The title lies over the opening while held: let clicks through to the story's buttons.
			header.style.pointerEvents = p < 1 ? 'none' : '';
			// The h1 sits on the line (normally a 0 px offset; this covers any rounding or column gap).
			const dx = (m.line.x - m.title.x) * (1 - e);
			const dy = (m.line.y - y0 - (m.title.y - y1)) * (1 - e);
			g.title.style.transform = dx || dy ? `translate(${dx}px, ${dy}px)` : '';
			// Line → h1: identical words overlap exactly, so a quick cross-fade only shows the changes.
			// Each stays near full strength in the middle (no dip in ink).
			const f = clamp(p / 0.18);
			g.title.style.opacity = String(Math.min(1, 2 * f));
			g.openingLine.style.opacity = String(Math.min(1, 2 * (1 - f)));
			g.openingLine.style.transform = `translateY(${held}px)`;
			const la = g.openingLine.querySelectorAll('.part')[1];
			const ta = g.title.querySelector('.after');
			if (la) la.style.left = `${m.wordShift * f}px`;
			if (ta) ta.style.left = `${-m.wordShift * (1 - f)}px`;
			// Subtitle and byline rise into place under the h1.
			const r = clamp((p - 0.3) / 0.5);
			titleRest.forEach((el, i) => {
				const ri = clamp(r * 1.15 - i * 0.15);
				el.style.opacity = String(ri);
				el.style.transform = `translateY(${(1 - ease(ri)) * 28}px)`;
			});
			// The picture eases down (and smaller if needed) to make room, and stays as the title's picture.
			if (stage && m.artDrop == null && p > 0) artLayout(g, m);
			if (stage && m.artDrop != null) {
				const s = 1 + (m.artScale - 1) * e;
				stage.style.transformOrigin = '50% 0';
				stage.style.transform = `translateY(${held + m.artDrop * e}px) scale(${s})`;
			}
			// The story's buttons step back early.
			if (controls) {
				const o = 1 - clamp(p / 0.25);
				controls.style.transform = `translateY(${held}px)`;
				controls.style.opacity = String(o);
				controls.style.visibility = o < 0.02 ? 'hidden' : '';
			}
		} else {
			clear(g.title, g.openingTop, header);
			clearStyles([...titleRest, stage, controls]);
			const ta = g.title.querySelector('.after');
			if (ta) ta.style.left = '';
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
			const header = g.title?.closest('header');
			clear(g.title, g.openingTop, g.openingLine, g.titleCatan, g.headingCatan, header, ...g.headingRest);
			clearStyles([...(header ? [...header.children] : []), ...(g.openingArt ?? [])]);
			if (header) header.style.marginTop = '';
		}
	};
}
