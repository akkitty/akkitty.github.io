// The bubble cluster: the board-games site's 200-game bubble map (box art in every bubble, the theme
// colour as its ring, area = number of BGG ratings), ported from src/reuse/bubbles/BubbleLab.svelte.
// Layout maths: src/reuse/bubbles/layouts.js ("band" on a wide stage, "continent" on a narrow one),
// both with the lab's "magnetic" live physics: bubbles drift a little and part around the mouse.
// Decorative here (the stage is aria-hidden; the caption says what it shows), so no pop-ups or zoom.
import { memo, useEffect, useMemo, useRef } from 'react';
import { forceCollide } from 'd3-force';
import { band, continent } from '../../reuse/bubbles/layouts.js';

const BASE = import.meta.env.BASE_URL;
const MIN_IMG_R = 7;
const RING_COLOR = {
	party: 'var(--theme-party-solid)',
	art: 'var(--theme-art)',
	economic: 'var(--theme-economic)',
	history: 'var(--theme-history)',
	war: 'var(--theme-war)',
	scifi: 'var(--theme-scifi)',
	horror: 'var(--theme-horror)',
	fantasy: 'var(--theme-fantasy)',
	nature: 'var(--theme-nature)'
};

// Phones (the user: "the bubblemap does not fill up the whole width"): the continent is fitted to the
// stage's height, which leaves it narrower than the screen and ragged at the sides. Each bubble moves out
// from the centre line of its own horizontal slice (the bubbles within BAND px above and below) so that
// slice reaches the side margins; the stretch is capped so the narrow tips don't thin out. Sizes stay; the
// live collision force settles any bubbles from neighbouring slices that end up touching.
const SIDE = 8; // px from each edge
const BAND = 46; // px
const MAX_K = 1.9;
function spreadToWidth(nodes, W) {
	const moves = nodes.map((d) => {
		let lo = Infinity;
		let hi = -Infinity;
		for (const o of nodes)
			if (Math.abs(o.y - d.y) <= BAND) {
				lo = Math.min(lo, o.x - o.r);
				hi = Math.max(hi, o.x + o.r);
			}
		const mid = (lo + hi) / 2;
		const half = (hi - lo) / 2;
		const k = Math.min(MAX_K, Math.max(1, (W / 2 - SIDE) / Math.max(1, half)));
		// stretch about the slice's own centre, then move that centre to the screen's
		return W / 2 + (d.x - mid) * k - d.x;
	});
	nodes.forEach((d, i) => {
		d.x += moves[i];
		if (d.hx != null) d.hx += moves[i];
	});
}

function build(games, W, H) {
	const wide = W >= 560 && W / H > 1.25;
	const layout = wide ? band(games, W, H, { live: true }) : continent(games, W, H, { live: true });
	if (!wide) spreadToWidth(layout.nodes, W);
	// mirrored left to right (user, 2026-12-01: the bubbles on the right go on the left); the live "home"
	// force pulls to hx, so that is mirrored too. The box art stays upright, only positions flip.
	for (const d of layout.nodes) {
		d.x = W - d.x;
		if (d.hx != null) d.hx = W - d.hx;
	}
	// entrance order: from the middle out, a little jitter so it reads as a bloom, not rings
	const cx = W / 2;
	const cy = H / 2;
	const maxD = Math.max(...layout.nodes.map((d) => Math.hypot(d.x - cx, d.y - cy))) || 1;
	for (const d of layout.nodes) {
		const p = Math.hypot(d.x - cx, d.y - cy) / maxD;
		d.delay = Math.round(240 + 760 * p ** 0.75 + (d.phase ?? 0) * 80);
	}
	return layout;
}

function Bubbles({ games, W, H, owned, live, reduced }) {
	const stage = useRef(null);
	const layout = useMemo(() => (games && W > 40 && H > 40 ? build(games, W, H) : null), [games, W, H]);
	const pointer = useRef(null);

	// live physics (magnetic): a pointer force and a slow "breath", painted straight to transforms
	useEffect(() => {
		const sim = layout?.sim;
		if (!sim) return;
		if (!live || reduced) {
			sim.stop();
			return;
		}
		const nodes = layout.nodes;
		let t = 0;
		const pointerForce = () => {
			const p = pointer.current;
			if (!p) return;
			const R = Math.max(60, W * 0.07);
			for (const d of nodes) {
				const dx = d.x - p.x;
				const dy = d.y - p.y;
				const dist = Math.hypot(dx, dy) || 1;
				const reach = R + d.r;
				if (dist > reach) continue;
				const push = (1 - dist / reach) ** 2 * 2.6;
				d.vx += (dx / dist) * push;
				d.vy += (dy / dist) * push;
			}
		};
		const breath = () => {
			t += 1;
			for (const d of nodes) {
				d.vx += Math.cos(t * 0.011 + d.phase * 6.28) * 0.018;
				d.vy += Math.sin(t * 0.008 + d.phase * 9.4) * 0.018;
			}
		};
		const paint = () => {
			for (const d of nodes) {
				if (d.el) d.el.style.transform = `translate3d(${(d.x - d.r).toFixed(1)}px,${(d.y - d.r).toFixed(1)}px,0)`;
			}
		};
		sim.force('collide', forceCollide((d) => d.r + 1.4 * layout.scale).strength(0.9).iterations(2));
		sim.force('pointer', pointerForce).force('breath', breath).on('tick', paint);
		sim.alpha(0.08).alphaTarget(0.02).restart();

		const el = stage.current;
		const move = (e) => {
			if (e.pointerType !== 'mouse') return;
			const b = el.getBoundingClientRect();
			const k = b.width / W || 1; // the stage may be scaled down (later steps)
			pointer.current = { x: (e.clientX - b.left) / k, y: (e.clientY - b.top) / k };
			if (sim.alpha() < 0.12) sim.alpha(0.12).restart();
		};
		const leave = () => (pointer.current = null);
		el.addEventListener('pointermove', move);
		el.addEventListener('pointerleave', leave);
		return () => {
			sim.stop();
			sim.on('tick', null);
			el.removeEventListener('pointermove', move);
			el.removeEventListener('pointerleave', leave);
		};
	}, [layout, live, reduced, W]);

	if (!layout) return <div className="ib-stage" ref={stage} />;
	return (
		<div className="ib-stage" ref={stage} style={{ width: W, height: H }}>
			{layout.nodes.map((n) => {
				const d = 2 * n.r;
				const ring = Math.max(2, n.r * 0.2);
				const cls = ['ib'];
				if (owned.all.has(n.name)) cls.push('ib-owned');
				if (owned.played.has(n.name)) cls.push('ib-played');
				if (n.name === 'Catan') cls.push('ib-catan');
				return (
					<div
						key={n.bgg_id}
						ref={(el) => (n.el = el)}
						className={cls.join(' ')}
						style={{
							width: d,
							height: d,
							transform: `translate3d(${(n.x - n.r).toFixed(1)}px,${(n.y - n.r).toFixed(1)}px,0)`
						}}
					>
						<span className="ib-face" style={{ background: RING_COLOR[n.main_theme], animationDelay: `${n.delay}ms` }}>
							{n.box && n.r >= MIN_IMG_R && (
								<img
									src={BASE + n.box}
									alt=""
									width={Math.round(d - 2 * ring)}
									height={Math.round(d - 2 * ring)}
									style={{ inset: ring }}
									loading="lazy"
									decoding="async"
									draggable="false"
								/>
							)}
						</span>
					</div>
				);
			})}
		</div>
	);
}

export default memo(Bubbles);
