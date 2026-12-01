// Small card for one bubble-map game (content after _src/board-games/src/lib/charts/GamePopup.svelte):
// theme, name, box art (a plain placeholder when missing), BGG rank and player count, the user's blurb.
// (RING_* come from Bubbles.jsx, which imports this file: read them at render time only.)
// Motion (GSAP): it grows out of its bubble (transform-origin = the bubble's centre, springy back.out
// with a slight overshoot, ~0.42 s); closing, Bubbles renders a copy with `closing` that pops like a
// bubble (a small swell, then bursts to nothing, ~0.22 s) and sheds a few droplets in the theme colour.
// Reduced motion: no tweens, instant show/hide.
// Positioned by Bubbles (stage coordinates); a non-modal dialog, Esc / the close button / a tap elsewhere close it.
import { forwardRef, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { RING_COLOR, RING_LEGEND } from './Bubbles.jsx';

const BASE = import.meta.env.BASE_URL;

function players(a, b) {
	if (a == null && b == null) return null;
	if (a == null || b == null || a === b) return `${a ?? b} player${(a ?? b) === 1 ? '' : 's'}`;
	return `${a}–${b} players`;
}

const DROPS = 7;
if (import.meta.env.DEV) window.__gsap = gsap; // dev only: lets checks freeze mid-animation frames

function burst(card, color) {
	const host = card.parentNode;
	if (!host) return;
	const cx = card.offsetLeft + card.offsetWidth / 2;
	const cy = card.offsetTop + card.offsetHeight / 2;
	const R = Math.max(card.offsetWidth, card.offsetHeight) * 0.42;
	for (let i = 0; i < DROPS; i++) {
		const d = document.createElement('span');
		d.className = 'gp-drop';
		d.style.background = color;
		d.style.left = `${cx}px`;
		d.style.top = `${cy}px`;
		host.appendChild(d);
		const a = (i / DROPS) * Math.PI * 2 + Math.random() * 0.5;
		const k = 0.75 + Math.random() * 0.45;
		gsap.fromTo(
			d,
			{ x: Math.cos(a) * R * 0.45, y: Math.sin(a) * R * 0.45, scale: 1, opacity: 0.9 },
			{
				x: Math.cos(a) * R * k,
				y: Math.sin(a) * R * k,
				scale: 0.2,
				opacity: 0,
				duration: 0.42,
				ease: 'power2.out',
				onComplete: () => d.remove()
			}
		);
	}
}

const GamePopup = forwardRef(function GamePopup(
	{ game, id, style, side, origin, reduced, closing = false, onDone, onClose, onPointerEnter, onPointerLeave },
	fwdRef
) {
	const own = useRef(null);
	const ref = (el) => {
		own.current = el;
		if (typeof fwdRef === 'function') fwdRef(el);
		else if (fwdRef) fwdRef.current = el;
	};
	useLayoutEffect(() => {
		const el = own.current;
		if (!el) return;
		if (reduced) {
			if (closing) onDone?.();
			return;
		}
		// plain tweens (not a gsap.context): the droplets must outlive this card and clean up themselves
		let tw;
		let raf;
		if (!closing) {
			// start on the frame after the (heavy) map re-render paints, so no part of the grow is skipped
			gsap.set(el, { scale: 0, opacity: 0 });
			raf = requestAnimationFrame(() => {
				raf = requestAnimationFrame(() => {
					tw = gsap.to(el, { scale: 1, opacity: 1, duration: 0.42, ease: 'back.out(1.6)' });
				});
			});
		} else {
			const color = getComputedStyle(el).getPropertyValue('--gp-color').trim() || '#888';
			tw = gsap
				.timeline({ onComplete: () => onDone?.() })
				.to(el, { scale: 1.08, duration: 0.07, ease: 'power1.out' })
				.add(() => {
					if (el.dataset.burst) return;
					el.dataset.burst = '1';
					burst(el, color);
				})
				.to(el, { scale: 0, opacity: 0, duration: 0.15, ease: 'power2.in' });
		}
		return () => {
			cancelAnimationFrame(raf);
			tw?.kill();
		};
	}, []); // eslint-disable-line react-hooks/exhaustive-deps
	const [failed, setFailed] = useState(null);
	const hasBox = game.box && failed !== game.bgg_id;
	const pl = players(game.min_players, game.max_players);
	return (
		<div
			ref={ref}
			id={id}
			className={`gp gp-${side}${closing ? ' is-closing' : ''}`}
			role={closing ? undefined : 'dialog'}
			aria-labelledby={closing ? undefined : `${id}-name`}
			aria-hidden={closing || undefined}
			inert={closing || undefined}
			style={{ ...style, transformOrigin: origin, '--gp-color': RING_COLOR[game.main_theme] }}
			onPointerEnter={onPointerEnter}
			onPointerLeave={onPointerLeave}
			onPointerDown={(e) => e.stopPropagation()}
		>
			<button type="button" className="gp-close" aria-label="Close" onClick={onClose}>
				×
			</button>
			<div className="gp-top">
				{hasBox ? (
					<img
						className="gp-box"
						src={BASE + game.box}
						width={game.box_w}
						height={game.box_h}
						alt=""
						onError={() => setFailed(game.bgg_id)}
					/>
				) : (
					<span className="gp-box gp-box-none" aria-hidden="true" />
				)}
				<div>
					<p className="gp-theme">
						<span className="gp-ring" style={{ borderColor: RING_COLOR[game.main_theme] }} aria-hidden="true" />
						{RING_LEGEND.find(([k]) => k === game.main_theme)?.[1]}
					</p>
					<h3 className="gp-name" id={`${id}-name`} translate="no">
						<a href={`https://boardgamegeek.com/boardgame/${game.bgg_id}`} target="_blank" rel="noopener noreferrer">
							{game.name}
							<span className="sr-only"> (BoardGameGeek, opens in a new tab)</span>
						</a>
					</h3>
					<p className="gp-facts">
						<span>
							{game.bgg_rank != null ? `BGG rank #${game.bgg_rank.toLocaleString('en-US')} (2026)` : 'Not ranked on BGG'}
						</span>
						{pl && <span>{pl}</span>}
					</p>
				</div>
			</div>
			{game.description && <p className="gp-desc">{game.description}</p>}
		</div>
	);
});

export default GamePopup;
