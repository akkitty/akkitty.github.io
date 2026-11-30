// Paged scrolling (the user asked for it: "after a certain amount of scrolling we basically click
// through to the next page instead of manually scrolling"). A wheel, trackpad or touch-swipe gesture,
// or a paging key, moves to the next or previous stop (#lib/stops.js, the same stops as the Next
// button). The move really scrolls (GSAP ScrollToPlugin), so the hand-offs, the section 4 scrub and
// the scroll steps all play on the way.
//
// One gesture, one stop: the rest of the gesture that started a move (trackpad inertia, a wheel still
// spinning) is swallowed until the input has been quiet for QUIET ms. A gesture has to travel THRESHOLD
// px before it pages, so a nudge does nothing.
//
// Interruptible (the user's decision, 2026-11-30): a *new* gesture during a move (wheel input after a
// quiet gap or in the other direction, a new swipe, a key press) redirects it: the same direction goes on
// to the stop after the one it was heading for; the other direction turns back to the previous stop from
// where the page is now.
//
// Left native (not paged):
// - ctrl + wheel (browser zoom, trackpad pinch) and two-finger touches (pinch);
// - the bubble map while zoomed in (`[data-zoomed]`: d3-zoom gets the wheel and the drag);
// - anything inside an element that can itself scroll in that direction, and `[data-native-scroll]`;
// - sideways gestures (e.g. the opening's shelf, `[data-pan-x]`) and keys aimed at form fields,
//   buttons, links and other focused controls (the opening keeps Enter, Space and the side arrows);
// - the free-scroll zone: Methods to the end of the page (long text);
// - a step longer than LONG screens is split into pages of CHUNK screens, so no text is jumped over.
// Reduced motion: the same paging, with instant jumps (like the Next button).

import { computeStops, nextStop, prevStop, freeScrollStart } from './stops.js';

const THRESHOLD = 45; // px of wheel / finger travel before a gesture pages
const QUIET = 220; // ms without input that ends a gesture
const LONG = 1.25; // a gap to the next stop longer than this many screens is paged in chunks
const CHUNK = 0.85; // screens per chunk
const COOLDOWN = 120; // ms after a move ends (from its first rendered frame) in which input still counts as the old gesture

/** Shared with NextButton (it dims while a move runs). */
export const pager = $state({ gliding: false });

let gsap = null;
let gsapLoading = null;
let tween = null;
let glide = null; // { dir, y } of the move under way
let stops = [];
let reducedQuery = null;
let attached = false;
let cooldownUntil = 0;
// Counted from the first frame after the move, so a slow frame (a section rendering after a jump)
// doesn't eat the cooldown.
function cooldown() {
	cooldownUntil = Infinity;
	requestAnimationFrame(() => requestAnimationFrame(() => (cooldownUntil = performance.now() + COOLDOWN)));
}

const reduced = () => !!reducedQuery?.matches;
const vh = () => window.innerHeight;

function loadGsap() {
	gsapLoading ??= Promise.all([import('gsap'), import('gsap/ScrollToPlugin')]).then(([m, { ScrollToPlugin }]) => {
		gsap = m.gsap;
		gsap.registerPlugin(ScrollToPlugin);
		return gsap;
	});
	return gsapLoading;
}

/** Recompute the stops (after layout changes). */
export function refreshStops() {
	stops = computeStops({ reduced: reduced() });
	return stops;
}
export const getStops = () => stops;

/**
 * Where a move in direction `dir` (1 down, -1 up) from the current scroll position goes:
 * { name, y } to page there, or null to leave the input native.
 */
function plan(dir, y = window.scrollY) {
	const free = freeScrollStart();
	if (dir > 0 && y >= free - 8) return null;
	if (dir < 0 && y > free + 8) return null;
	const to = dir > 0 ? nextStop(stops, y) : prevStop(stops, y);
	if (!to) {
		// Past the last stop: the rest of the page scrolls natively; above the first: nothing to do.
		return null;
	}
	if (Math.abs(to.y - y) > LONG * vh()) return { name: null, y: Math.round(y + dir * CHUNK * vh()) };
	return to;
}

/** Scroll to `to` ({name, y}); the Next button and every paging input use this. */
export async function scrollToStop(to) {
	if (!to) return;
	if (reduced()) {
		tween?.kill();
		window.scrollTo({ top: to.y, behavior: 'instant' });
		cooldown();
		return;
	}
	await loadGsap();
	tween?.kill();
	const dist = Math.abs(to.y - window.scrollY) / vh();
	glide = { dir: Math.sign(to.y - window.scrollY), y: to.y };
	pager.gliding = true;
	tween = gsap.to(window, {
		duration: Math.min(1.1, Math.max(0.7, 0.6 + 0.2 * dist)),
		ease: 'power2.inOut',
		scrollTo: { y: to.y, autoKill: true },
		onComplete: settle(to),
		onInterrupt: done
	});
}

function done() {
	pager.gliding = false;
	tween = null;
	glide = null;
	cooldown();
}

// Content above can still change height during the move (lazy 3D, images): if the stop moved,
// finish with a short correction.
const settle = (to) => () => {
	refreshStops();
	const s = to.name ? stops.find((t) => t.name === to.name) : null;
	if (s && Math.abs(s.y - window.scrollY) > 2) {
		tween = gsap.to(window, {
			duration: 0.3,
			ease: 'power1.out',
			scrollTo: { y: s.y, autoKill: true },
			onComplete: done,
			onInterrupt: done
		});
	} else done();
};

/** Go to the next (1) or previous (-1) stop, from the Next button or a gesture. */
export function page(dir) {
	refreshStops();
	if (tween && glide) return redirect(dir);
	const to = plan(dir);
	if (to) scrollToStop(to);
	return !!to;
}

/**
 * A new gesture during a move. Same direction: on to the stop after the one the move was heading for.
 * Other direction: back to the previous stop from the current position. Nothing there: stop where it is.
 */
function redirect(dir) {
	const from = glide && dir === glide.dir ? glide.y : window.scrollY;
	const to = plan(dir, from);
	if (to) {
		scrollToStop(to);
		return true;
	}
	if (glide && dir !== glide.dir) {
		tween?.kill();
		done();
	}
	return false;
}

// ---- input ----

const busy = () => pager.gliding || !!tween || performance.now() < cooldownUntil;
const moving = () => !!tween && !!glide;

/** Can `el` (or an ancestor up to the page) scroll by itself in direction dir? Then it gets the input. */
function nativeTarget(target, dir) {
	for (let el = target instanceof Element ? target : null; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
		if (el.hasAttribute('data-zoomed') || el.hasAttribute('data-native-scroll')) return true;
		if (el.scrollHeight > el.clientHeight + 1) {
			const oy = getComputedStyle(el).overflowY;
			if (oy === 'auto' || oy === 'scroll') {
				if (dir > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
			}
		}
	}
	return false;
}

// One gesture's state, shared by wheel and keys.
let lastInput = -Infinity;
let locked = false; // the gesture already paged (or arrived during a move): swallow the rest
let acc = 0;
let gestureDir = 0;

function wheelDelta(e) {
	const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? vh() : 1;
	return { dx: e.deltaX * unit, dy: e.deltaY * unit };
}

function onWheel(e) {
	if (e.ctrlKey || e.defaultPrevented) return;
	const { dx, dy } = wheelDelta(e);
	if (Math.abs(dx) > Math.abs(dy) || dy === 0) return;
	const dir = Math.sign(dy);
	if (nativeTarget(e.target, dir)) return;

	const now = e.timeStamp;
	const gap = now - lastInput;
	lastInput = now;
	// A new gesture: after a quiet gap, or turning the other way (an inertia tail never reverses).
	if (gap >= QUIET || dir !== gestureDir) {
		gestureDir = dir;
		acc = 0;
		locked = false;
	}
	if (locked) {
		e.preventDefault(); // the rest of a gesture that already paged
		return;
	}
	if (moving()) {
		// a new gesture during a move redirects it
		e.preventDefault();
		acc += dy;
		if (Math.abs(acc) >= THRESHOLD) {
			acc = 0;
			locked = true;
			redirect(dir);
		}
		return;
	}
	if (busy()) {
		e.preventDefault(); // the moment after a move: still the old gesture
		locked = true;
		return;
	}

	if (!plan(dir)) return; // free scroll (Methods, past the last stop)
	e.preventDefault();
	acc += dy;
	if (Math.abs(acc) >= THRESHOLD) {
		acc = 0;
		locked = true;
		page(dir);
	}
}

let touch = null;
function onTouchStart(e) {
	if (e.touches.length !== 1) {
		touch = null; // pinch or more: native
		return;
	}
	const t = e.touches[0];
	touch = { x: t.clientX, y: t.clientY, axis: null, fired: false, native: false, target: e.target };
}
function onTouchMove(e) {
	if (!touch) return;
	if (e.touches.length !== 1) {
		touch = null;
		return;
	}
	if (touch.native) return;
	const t = e.touches[0];
	const dx = t.clientX - touch.x;
	const dy = t.clientY - touch.y;
	if (!touch.axis) {
		if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
		touch.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
		if (touch.axis === 'x') {
			touch.native = true; // sideways: the shelf, the map, the browser
			return;
		}
		const dir = dy < 0 ? 1 : -1; // finger up = forward
		if (nativeTarget(touch.target, dir) || (!moving() && !plan(dir))) {
			touch.native = true;
			return;
		}
	}
	if (e.cancelable) e.preventDefault();
	if (touch.fired) return;
	if (Math.abs(dy) >= THRESHOLD) {
		touch.fired = true;
		// a new swipe during a move redirects it (page() does); every swipe is its own gesture
		page(dy < 0 ? 1 : -1);
	}
}
function onTouchEnd(e) {
	if (e.touches.length === 0) touch = null;
}

const KEYS = { PageDown: 1, PageUp: -1, ArrowDown: 1, ArrowUp: -1, ' ': 1 };
function onKey(e) {
	if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
	let dir = KEYS[e.key];
	if (!dir) return;
	if (e.key === ' ' && e.shiftKey) dir = -1;
	// Only when nothing in particular has focus: controls, fields and the map keep their keys.
	const a = document.activeElement;
	if (a && a !== document.body && a !== document.documentElement) {
		if (a.closest('a, button, input, textarea, select, summary, [contenteditable], [tabindex], [role]')) return;
	}
	if (nativeTarget(a, dir)) return;
	if (e.repeat) {
		e.preventDefault(); // holding a key: one stop per press
		return;
	}
	if (moving()) {
		e.preventDefault();
		redirect(dir); // a key press during a move redirects it
		return;
	}
	if (!plan(dir)) return;
	e.preventDefault();
	page(dir);
}

/** Start listening (once, from the page). Returns a function that stops it. */
export function attachPager() {
	if (attached) return () => {};
	attached = true;
	reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
	refreshStops();
	let t;
	const later = () => {
		clearTimeout(t);
		t = setTimeout(refreshStops, 150);
	};
	const ro = new ResizeObserver(later);
	ro.observe(document.body);
	window.addEventListener('resize', later);
	document.fonts?.ready.then(refreshStops);
	// Load GSAP when the browser is idle, so the first gesture doesn't wait for it.
	const idle = window.requestIdleCallback ?? ((f) => setTimeout(f, 1200));
	idle(() => !reduced() && loadGsap());

	const opts = { passive: false };
	window.addEventListener('wheel', onWheel, opts);
	window.addEventListener('touchstart', onTouchStart, { passive: true });
	window.addEventListener('touchmove', onTouchMove, opts);
	window.addEventListener('touchend', onTouchEnd, { passive: true });
	window.addEventListener('touchcancel', onTouchEnd, { passive: true });
	window.addEventListener('keydown', onKey);
	return () => {
		attached = false;
		clearTimeout(t);
		ro.disconnect();
		window.removeEventListener('resize', later);
		window.removeEventListener('wheel', onWheel, opts);
		window.removeEventListener('touchstart', onTouchStart);
		window.removeEventListener('touchmove', onTouchMove, opts);
		window.removeEventListener('touchend', onTouchEnd);
		window.removeEventListener('touchcancel', onTouchEnd);
		window.removeEventListener('keydown', onKey);
		tween?.kill();
		done();
	};
}
