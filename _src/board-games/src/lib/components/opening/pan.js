// Sideways panning of the opening's shelf on a phone (beat 1): drag with a finger (or mouse) to
// slide the shelf, with momentum and soft bounds. The stage keeps `touch-action: pan-y`, so the
// browser still scrolls the page vertically; only horizontal drags are handled here. A drag never
// counts as a tap (the click after it is swallowed), and tabbing to a game slides it into view.
//
// Svelte action: use:shelfPan={{ enabled, max, scale, get, set, reveal }}
// - enabled   pan on/off
// - max       pan range is 0..max (world px)
// - scale     camera scale (screen px per world px)
// - get()     current pan; set(v, ms) sets it (ms > 0 animates)
// - reveal(el) the pan that shows a focused element, or null to leave it

const SLOP = 8; // px a finger moves before we decide between a sideways drag and a page scroll
const FRICTION = 0.94; // per 16 ms frame
const RUBBER = 0.35; // how much of a drag past the ends still moves the shelf

export function shelfPan(node, params) {
	let p = params;
	let start = null; // { x, y, pan, id }
	let dragging = false;
	let swallow = false;
	let raf = 0;
	let samples = [];

	const clamp = (v) => Math.max(0, Math.min(p.max, v));
	const rubber = (v) => (v < 0 ? v * RUBBER : v > p.max ? p.max + (v - p.max) * RUBBER : v);
	const stop = () => cancelAnimationFrame(raf);

	function down(e) {
		swallow = false;
		if (!p.enabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
		stop();
		start = { x: e.clientX, y: e.clientY, pan: p.get(), id: e.pointerId };
		dragging = false;
		samples = [{ t: e.timeStamp, x: e.clientX }];
	}
	function move(e) {
		if (!start || e.pointerId !== start.id) return;
		const dx = e.clientX - start.x;
		const dy = e.clientY - start.y;
		if (!dragging) {
			if (Math.abs(dy) > SLOP && Math.abs(dy) > Math.abs(dx)) return (start = null); // page scroll
			if (Math.abs(dx) < SLOP) return;
			dragging = true;
			try {
				node.setPointerCapture(e.pointerId);
			} catch {
				/* the pointer may already be gone */
			}
		}
		e.preventDefault();
		p.set(rubber(start.pan - dx / p.scale), 0);
		samples.push({ t: e.timeStamp, x: e.clientX });
		while (samples.length > 2 && e.timeStamp - samples[0].t > 100) samples.shift();
	}
	function up(e) {
		if (!start || e.pointerId !== start.id) return;
		const was = dragging;
		start = null;
		dragging = false;
		if (!was) return;
		swallow = true; // the click that follows this drag is not a tap
		const a = samples[0];
		const b = samples[samples.length - 1];
		const dt = Math.max(1, b.t - a.t);
		// world px per frame; no fling if the finger rested before lifting
		const still = e.type === 'pointercancel' || e.timeStamp - b.t > 80;
		let v = still ? 0 : (-((b.x - a.x) / dt) * 16) / p.scale;
		let pan = p.get();
		let last = performance.now();
		const step = (now) => {
			const f = Math.min(4, (now - last) / 16);
			last = now;
			pan += v * f;
			v *= Math.pow(FRICTION, f);
			if (pan < 0 || pan > p.max) {
				// past an end: brake hard, then spring back
				v *= Math.pow(0.6, f);
				if (Math.abs(v) < 0.3) return p.set(clamp(pan), 260);
			} else if (Math.abs(v) < 0.05) return;
			p.set(rubber(pan), 0);
			raf = requestAnimationFrame(step);
		};
		if (Math.abs(v) < 0.05) p.set(clamp(pan), 220);
		else raf = requestAnimationFrame(step);
	}
	function click(e) {
		if (!swallow) return;
		swallow = false;
		e.stopPropagation();
		e.preventDefault();
	}
	function focusin(e) {
		if (!p.enabled) return;
		// the stage clips (overflow: hidden) but the browser may still scroll it to the focused box
		node.scrollLeft = 0;
		node.scrollTop = 0;
		const v = p.reveal?.(e.target);
		if (v != null && Math.abs(v - p.get()) > 0.5) {
			stop();
			p.set(v, 260);
		}
	}
	function scroll() {
		if (node.scrollLeft || node.scrollTop) {
			node.scrollLeft = 0;
			node.scrollTop = 0;
		}
	}

	node.addEventListener('pointerdown', down);
	node.addEventListener('pointermove', move);
	node.addEventListener('pointerup', up);
	node.addEventListener('pointercancel', up);
	node.addEventListener('click', click, true);
	node.addEventListener('focusin', focusin);
	node.addEventListener('scroll', scroll);
	return {
		update(next) {
			p = next;
			if (!p.enabled) {
				stop();
				start = null;
				dragging = false;
			}
		},
		destroy() {
			stop();
			node.removeEventListener('pointerdown', down);
			node.removeEventListener('pointermove', move);
			node.removeEventListener('pointerup', up);
			node.removeEventListener('pointercancel', up);
			node.removeEventListener('click', click, true);
			node.removeEventListener('focusin', focusin);
			node.removeEventListener('scroll', scroll);
		}
	};
}
