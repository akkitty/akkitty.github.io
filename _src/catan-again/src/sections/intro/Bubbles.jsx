// The bubble cluster: the board-games site's popular-games bubble map (222 games) (box art in every bubble, the theme
// colour as its ring, area = number of BGG ratings), ported from src/reuse/bubbles/BubbleLab.svelte.
// Layout maths: src/reuse/bubbles/layouts.js ("band" on a wide stage, "continent" on a narrow one),
// both with the lab's "magnetic" live physics: bubbles drift a little and part around the mouse.
// Each bubble opens a small card (GamePopup): on hover with a mouse (the bubble holds still), on tap, or
// with Enter/Space when focused; Esc, the close button or a tap elsewhere closes it. One at a time.
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { forceCollide } from 'd3-force';
import { band, continent } from '../../reuse/bubbles/layouts.js';
import GamePopup from './GamePopup.jsx';

const BASE = import.meta.env.BASE_URL;
const MIN_IMG_R = 7;
// Size scale: radius ∝ ratings^0.65 (steeper than area ∝ ratings, user 2026-12-01: "make the popular
// games even bigger"), so the hits stand out; order by number of ratings is unchanged.
const SIZE_POW = 0.65;
const HOVER_OPEN = 180; // ms the pointer rests on a bubble before its card opens
const HOVER_CLOSE = 220; // ms grace to move from the bubble onto the card
const POP_W = 260; // px, the card's width (stage px)
export const RING_COLOR = {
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

function build(games, W, H, filtered) {
	const wide = W >= 560 && W / H > 1.25;
	// a filtered subset on a narrow stage: the band (themes as rows, packed into the stage's shape) fills
	// it far better than the continent, whose island grid keeps room for the themes left out
	const useBand = true; // phones too now (no legend there; the band fills the narrow stage edge to edge)
	const layout = useBand ? band(games, W, H, { live: true, pow: SIZE_POW }) : continent(games, W, H, { live: true, pow: SIZE_POW });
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

function Bubbles({ games, W, H, owned, live, reduced, filtered = false }) {
	const stage = useRef(null);
	const layout = useMemo(() => (games && W > 40 && H > 40 ? build(games, W, H, filtered) : null), [games, W, H, filtered]);
	const pointer = useRef(null);
	// the open card: { id, pinned } (pinned = opened by click/tap/key, stays until closed)
	const [open, setOpen] = useState(null);
	const popRef = useRef(null);
	const timers = useRef({});
	const [popH, setPopH] = useState(0);
	const byId = useMemo(() => new Map((layout?.nodes ?? []).map((n) => [n.bgg_id, n])), [layout]);
	const openNode = open ? byId.get(open.id) : null;
	const clearT = () => {
		clearTimeout(timers.current.o);
		clearTimeout(timers.current.c);
	};
	const close = (refocus) => {
		clearT();
		setOpen((o) => {
			if (o && refocus) byId.get(o.id)?.el?.focus();
			return null;
		});
	};
	// the hovered/open bubble holds still (fixed in the simulation) while its card is open
	useEffect(() => {
		if (!openNode) return;
		openNode.fx = openNode.x;
		openNode.fy = openNode.y;
		return () => {
			openNode.fx = null;
			openNode.fy = null;
		};
	}, [openNode]);
	// close on a new layout (filter), when the map scene goes away, on Esc and on a tap elsewhere
	useEffect(() => close(false), [layout, live]); // eslint-disable-line react-hooks/exhaustive-deps
	useEffect(() => {
		if (!open) return;
		const key = (e) => e.key === 'Escape' && close(true);
		const down = (e) => {
			if (!e.target.closest?.('.ib')) close(false);
		};
		document.addEventListener('keydown', key);
		document.addEventListener('pointerdown', down);
		return () => {
			document.removeEventListener('keydown', key);
			document.removeEventListener('pointerdown', down);
		};
	}, [open]); // eslint-disable-line react-hooks/exhaustive-deps
	useLayoutEffect(() => {
		if (popRef.current) setPopH(popRef.current.offsetHeight);
	}, [open]);
	const hoverIn = (n, e) => {
		if (e.pointerType !== 'mouse') return;
		clearT();
		if (open?.pinned && open.id !== n.bgg_id) return;
		// hold the bubble still at once (so it can be rested on), open after a short rest
		n.fx = n.x;
		n.fy = n.y;
		timers.current.o = setTimeout(() => setOpen((o) => (o?.pinned ? o : { id: n.bgg_id, pinned: false })), HOVER_OPEN);
	};
	const hoverOut = (n, e) => {
		if (e && e.pointerType !== 'mouse') return;
		clearTimeout(timers.current.o);
		if (n && open?.id !== n.bgg_id) {
			n.fx = n.fy = null;
			return;
		}
		timers.current.c = setTimeout(() => setOpen((o) => (o?.pinned ? o : null)), HOVER_CLOSE);
	};
	// Card props for one bubble: placed on the roomier side, clamped inside the stage (so it never covers
	// the legend above the map), grown from / popped back into the bubble (origin = bubble centre).
	const cardProps = (n) => {
		const side = n.x > W / 2 ? 'left' : 'right';
		const w = Math.min(POP_W, W - 16);
		let left = side === 'left' ? n.x - n.r - 10 - w : n.x + n.r + 10;
		left = Math.max(8, Math.min(W - w - 8, left));
		const top = Math.max(4, Math.min(H - popH - 4, n.y - popH / 2));
		return {
			id: `gp-${n.bgg_id}`,
			game: n,
			side,
			reduced,
			origin: `${(n.x - left).toFixed(1)}px ${(n.y - top).toFixed(1)}px`,
			style: { left, top, width: w, maxHeight: H - 8 },
			onClose: () => close(true),
			onPointerEnter: (e) => e.pointerType === 'mouse' && clearT(),
			onPointerLeave: (e) => hoverOut(null, e)
		};
	};
	// The closing card stays (as a copy) until its pop finishes; a new card can grow meanwhile, and
	// reopening the same game cancels the pop (the copy unmounts, its tweens are killed).
	const [leaving, setLeaving] = useState(null);
	const lastCard = useRef(null);
	useLayoutEffect(() => {
		const prev = lastCard.current;
		lastCard.current = openNode ? { id: openNode.bgg_id, props: cardProps(openNode) } : null;
		if (openNode && leaving?.id === openNode.bgg_id) setLeaving(null);
		if (prev && prev.id !== openNode?.bgg_id && !reduced) {
			const { onPointerEnter, onPointerLeave, onClose, ...props } = prev.props; // eslint-disable-line no-unused-vars
			setLeaving({ id: prev.id, key: `${prev.id}-out-${Date.now()}`, props: { ...props, id: `${props.id}-out` } });
		}
	}, [openNode, popH]); // eslint-disable-line react-hooks/exhaustive-deps
	const activate = (n) => {
		clearT();
		setOpen((o) => (o?.id === n.bgg_id && o.pinned ? null : { id: n.bgg_id, pinned: true }));
	};

	// Theme filter (legend toggles): IntroGraphic passes only the chosen themes' games, so the layout is
	// rebuilt for them (radii relative to the largest shown game, fitted to the same stage, so a smaller set
	// grows to fill it). Bubbles that stay keep their element and glide to their new spot and size via a
	// short CSS transition on transform/width/height ("is-morph"); new ones bloom in as on first load.
	const first = useRef(true);
	const [morph, setMorph] = useState(false);
	useLayoutEffect(() => {
		if (!layout) return;
		if (first.current) {
			first.current = false;
			return;
		}
		if (reduced) return;
		setMorph(true);
		const t = setTimeout(() => setMorph(false), 760);
		return () => clearTimeout(t);
	}, [layout, reduced]);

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
			const R = Math.max(32, W * 0.03); // gentle (user 2026-12-01): small reach, soft push
			for (const d of nodes) {
				const dx = d.x - p.x;
				const dy = d.y - p.y;
				const dist = Math.hypot(dx, dy) || 1;
				const reach = R + d.r;
				if (dist > reach) continue;
				if (d.fx != null) continue; // the hovered bubble holds still
				const push = (1 - dist / reach) ** 2 * 0.45;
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
		<div className={`ib-stage${morph ? ' is-morph' : ''}`} ref={stage} style={{ width: W, height: H }}>
			{openNode && <GamePopup ref={popRef} key={openNode.bgg_id} {...cardProps(openNode)} />}
			{leaving && (
				<GamePopup
					key={leaving.key}
					{...leaving.props}
					closing
					onDone={() => setLeaving((l) => (l?.key === leaving.key ? null : l))}
				/>
			)}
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
						role="button"
						tabIndex={0}
						aria-label={n.name}
						aria-expanded={open?.id === n.bgg_id}
						aria-controls={open?.id === n.bgg_id ? `gp-${n.bgg_id}` : undefined}
						onPointerEnter={(e) => hoverIn(n, e)}
						onPointerLeave={(e) => hoverOut(n, e)}
						onClick={() => activate(n)}
						onKeyDown={(e) => {
							if (e.key === 'Enter' || e.key === ' ') {
								e.preventDefault();
								activate(n);
							}
						}}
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
									style={{ inset: ring, width: `calc(100% - ${2 * ring}px)`, height: `calc(100% - ${2 * ring}px)` }}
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

// The ring colours' key (shown at the top of the map by IntroGraphic): labels as in
// src/reuse/landscape-layout.js THEMES, left to right as the wide (mirrored "band") map places the themes.
export const RING_LEGEND = [
	['art', 'Art'],
	['economic', 'Economic'],
	['history', 'History'],
	['war', 'War'],
	['party', 'Party'],
	['scifi', 'Sci-fi'],
	['horror', 'Horror'],
	['fantasy', 'Fantasy'],
	['nature', 'Nature']
];

export default memo(Bubbles);
