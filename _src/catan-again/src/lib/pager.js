// Paged scrolling and the click-through (the user, 2026-11-30: boxes should come up smoothly on their own;
// "I wouldn't mind a clickthrough type interface as well").
//
// Stops: the page top, plus one per text box, taken from each Chapter step's ScrollTrigger (Chapter calls
// registerStep). A stop is the scroll position where that box sits settled on screen.
// - Wheel / trackpad: one gesture moves one stop (the rest of the gesture's inertia is swallowed until the
//   input is quiet for QUIET ms). A new gesture during a move redirects it (Emil: interruptible).
// - Keys: ArrowDown / PageDown / Space go on, ArrowUp / PageUp / Shift+Space go back, Home / End.
// - Next / Back buttons (Pager.jsx) call next() / prev().
// Left native: touch swipes (phones scroll normally; the buttons still page), ctrl+wheel (zoom), anything
// inside [data-native-scroll] or a box that can scroll itself, and keys aimed at form fields or buttons.
// Reduced motion: the same stops, jumped to instantly.

import { getLenis, reducedMotion } from './smooth.js';

const THRESHOLD = 30; // px of wheel travel before a gesture pages
const QUIET = 200; // ms without wheel input that ends a gesture
const DURATION = 1.0; // s per move
// Emil: on-screen movement eases in and out; this one starts gently and lands softly.
const easeInOut = (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);

const steps = new Set(); // { trigger, kind: 'block' | 'box' }
let target = null; // stop we are moving to
let gesture = { acc: 0, used: false, timer: 0 };
const listeners = new Set();

/** beats: how many stops this step holds (a step whose graphic plays several states, e.g. 3 thirds). */
export function registerStep(trigger, kind, beats = 1, section = null) {
	const s = { trigger, kind, beats, section };
	steps.add(s);
	return () => steps.delete(s);
}

// The scroll positions of one registered step's stops.
function stopsOf({ trigger, kind, beats, section }, vh) {
	const { start, end } = trigger;
	if (!Number.isFinite(start) || !Number.isFinite(end)) return [];
	// never stop while the chapter above still shows: a stop is at or past its own chapter's top (desktop)
	const floor = section && kind === 'block' ? section.getBoundingClientRect().top + window.scrollY : 0;
	if (beats > 1) {
		// one stop in the middle of each beat's share of the step
		return Array.from({ length: beats }, (_, k) => Math.round(Math.max(floor, start + ((end - start) * (k + 0.55)) / beats)));
	}
	// block (desktop): the step block's middle crosses 60% at start+50%; +10vh puts it at mid-screen.
	// box (phone): the box centre runs 88% -> 50%; 60% of the way puts it at about two thirds down.
	const y = kind === 'box' ? start + (end - start) * 0.6 : start + (end - start) * 0.5 + 0.1 * vh;
	return [Math.round(Math.max(floor, Math.min(Math.max(y, start + 2), end - 2)))];
}

/** Sorted scroll positions of every stop. */
export function stops() {
	const vh = window.innerHeight;
	const list = [0];
	for (const s of steps) list.push(...stopsOf(s, vh));
	list.sort((a, b) => a - b);
	return list.filter((y, i) => i === 0 || y - list[i - 1] > 8);
}

/** The (first) stop of the step whose trigger element holds el, or null. */
export function stopFor(el) {
	for (const s of steps) {
		const t = s.trigger.trigger;
		if (t && (t === el || t.contains(el) || el.contains(t))) return stopsOf(s, window.innerHeight)[0] ?? null;
	}
	return null;
}

/** Page to the stop of the step holding el (falls back to null when el is not a registered step). */
export function goTo(el) {
	const y = stopFor(el);
	if (y == null) return false;
	go(y);
	return true;
}

const current = () => (target ?? window.scrollY);

/** A quick eased run back to the page's top (instant under reduced motion); then() runs once it is there. */
export function goTop(then, duration = 1.3) {
	go(0, duration, then);
}
// a quick eased scroll to a page y (instant under reduced motion), then `then`
export function goY(y, then, duration = 1.1) {
	go(Math.max(0, y), duration, then);
}

function go(y, duration = DURATION, then = null) {
	const lenis = getLenis();
	target = y;
	const done = () => {
		if (target === y) target = null;
		listeners.forEach((f) => f());
		then?.();
	};
	if (lenis && !reducedMotion()) {
		lenis.scrollTo(y, { duration, easing: easeInOut, force: true, lock: true, onComplete: done });
	} else {
		window.scrollTo({ top: y, behavior: 'instant' });
		done();
	}
	listeners.forEach((f) => f());
}

// A section can hold Next back (the flowchart's unanswered question): the gate returns true to block.
let gate = null;
export function setNextGate(f) {
	gate = f;
	return () => {
		if (gate === f) gate = null;
	};
}
export function next() {
	if (gate?.()) return;
	const y = current();
	const s = stops().find((v) => v > y + 4);
	if (s != null) go(s);
	else go(document.documentElement.scrollHeight); // past the last stop: the page's end
}
export function prev() {
	const y = current();
	const s = stops()
		.filter((v) => v < y - 4)
		.pop();
	go(s ?? 0);
}
export const moving = () => target != null;
export function onPagerChange(f) {
	listeners.add(f);
	return () => listeners.delete(f);
}

// ---- input ----
function scrollsItself(el, dy) {
	for (let n = el; n && n !== document.body; n = n.parentElement) {
		if (n.closest?.('[data-native-scroll]')) return true;
		const cs = getComputedStyle(n);
		if (/(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 1) {
			if (dy > 0 ? n.scrollTop + n.clientHeight < n.scrollHeight - 1 : n.scrollTop > 0) return true;
		}
	}
	return false;
}

/** Lenis asks this for each wheel/touch event: true = the pager takes it, Lenis leaves it alone. */
export function pagerTakes(e) {
	if (!e || e.type !== 'wheel') return false;
	if (e.ctrlKey) return false;
	return !scrollsItself(e.target, e.deltaY);
}

function onWheel(e) {
	if (!pagerTakes(e) || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
	e.preventDefault();
	clearTimeout(gesture.timer);
	gesture.timer = setTimeout(() => (gesture = { acc: 0, used: false, timer: 0 }), QUIET);
	if (gesture.used) return; // the rest of a gesture that already paged
	gesture.acc += e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
	if (Math.abs(gesture.acc) < THRESHOLD) return;
	gesture.used = true;
	if (gesture.acc > 0) next();
	else prev();
}

function onKey(e) {
	if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
	const t = e.target;
	if (t.closest?.('input, textarea, select, [contenteditable], [data-native-scroll]')) return;
	const onControl = t.closest?.('button, a, [role="button"], summary');
	const k = e.key;
	if (k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey && !onControl)) next();
	else if (k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && e.shiftKey && !onControl)) prev();
	else if (k === 'Home' && !onControl) go(0);
	else if (k === 'End' && !onControl) go(document.documentElement.scrollHeight);
	else return;
	e.preventDefault();
}

export function startPager() {
	window.addEventListener('wheel', onWheel, { passive: false });
	window.addEventListener('keydown', onKey);
	return () => {
		window.removeEventListener('wheel', onWheel);
		window.removeEventListener('keydown', onKey);
	};
}
