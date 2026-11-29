// Scroll-linked hand-offs between sections 1 → 2 → 3 (storyboard: "Those words transition into the
// title"; "Only 'catan' falls down from the title to make up the new line").
//
// Both use the same trick: the arriving words are moved (translate + scale) so that, at the start of
// the scroll range, they sit exactly on top of the departing words, then slide home as the reader
// scrolls. The two cross-fade at the start. Only transform, opacity and a mask edge change, set
// straight on the elements, so nothing re-renders while scrolling. Under reduced motion nothing is
// touched.
//
// 1 → 2 is one scene: the opening's last line is set exactly like the title (same font, size,
// colour and column), and while it is on screen the title is pulled up (negative margin) so its
// subtitle follows straight after the opening's picture. As the reader scrolls, the title stays
// where the line was, the picture slides up under it and dissolves at its lower edge, and the
// subtitle rises into place. No empty band, no jump.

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

/** Mask out the part of each art element above screen y `cut` (see Opening.svelte --cut). */
function cutArt(art, tops, cut, y, feather) {
	art.forEach((el, i) => {
		el.style.setProperty('--cut', `${Math.round(cut - (tops[i] - y))}px`);
		el.style.setProperty('--feather', `${Math.round(feather)}px`);
	});
}
function clearArt(art) {
	for (const el of art ?? []) {
		el.style.removeProperty('--cut');
		el.style.removeProperty('--feather');
		el.style.opacity = '';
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
			lineSize: g.openingLine ? fontSize(g.openingLine) : 0,
			lineH: g.openingLine ? g.openingLine.offsetHeight : 0,
			artTops: (g.openingArt ?? []).map((el) => pageBox(el).y)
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
			clearArt(g.openingArt);
			return;
		}
		const y = window.scrollY;

		// 1 → 2: the opening's last line becomes the title, over the scroll from the opening to the title.
		if (g.openingLine && m.line) {
			const [y0, y1] = [m.openingTop, m.titleTop];
			const top = glide(g.title, m.line, m.title, m.lineSize / m.titleSize, y, y0, y1);
			// Line and title are set alike, so a short cross-fade only shows the words that differ.
			const fadeEnd = y0 + 0.12 * (y1 - y0);
			hold(g.openingLine, y, y0, fadeEnd);
			const fade = clamp((y - y0) / Math.max(1, fadeEnd - y0));
			g.title.style.opacity = String(fade);
			g.openingLine.style.opacity = String(1 - fade);
			// The picture slides up under the title and dissolves at the title's lower edge, so the
			// title never sits on top of the meeple (Claude's choice) and nothing leaves a gap.
			const k = m.lineSize / m.titleSize;
			const s = k + (1 - k) * ease(clamp((y - y0) / Math.max(1, y1 - y0)));
			const bottom = top + m.lineH + (m.titleH * s - m.lineH) * fade;
			cutArt(g.openingArt ?? [], m.artTops, bottom, y, Math.min(48, Math.max(0, y - y0)));
			// The story's buttons step back early, so no bar sits between the picture and the subtitle.
			const controls = g.openingArt?.[1];
			if (controls) controls.style.opacity = String(1 - clamp((y - y0) / Math.max(1, 0.3 * (y1 - y0))));
		} else {
			clear(g.title, g.openingTop);
			clearArt(g.openingArt);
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
			clearArt(g.openingArt);
			const header = g.title?.closest('header');
			if (header) header.style.marginTop = '';
		}
	};
}
