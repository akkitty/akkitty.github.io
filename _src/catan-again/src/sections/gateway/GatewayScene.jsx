// Chapter 3's 3D picture: the stone arch in its meadow (src/reuse/gateway/scene.js) with the nine gateway
// games floating round it as bubbles. A React port of the board-games site's Archway.svelte:
// - three.js and the scene are fetched with a dynamic import once the chapter is within ~1.5 screens;
// - renders only while the chapter is on screen and the tab is visible; quality 'low' on phones (pickQuality);
// - reduced motion: one still frame per change (end composition, no fall, no swirl);
// - no WebGL (or ?nowebgl): a flat drawn picture instead (arch, hills, the chosen game in the opening).
// The bubbles fall in from above when the chapter's top passes the middle of the screen (and fly back up
// if the reader scrolls back above it). The canvas is decorative; the picker buttons are the real control,
// and clicking a bubble in the scene does the same thing.
//
// <GatewayScene progress={0..1} chosen={id|null} hover={id|null} games={[...]} onPick={(id) => ...} />
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ScrollTrigger, reducedMotion } from '../../lib/smooth.js';

export default function GatewayScene({ progress, chosen, hover, games, onPick }) {
	const el = useRef(null);
	const canvas = useRef(null);
	const scene = useRef(null);
	const live = useRef({ progress, chosen, hover, arrived: false });
	const pick = useRef(onPick);
	useLayoutEffect(() => {
		Object.assign(live.current, { progress, chosen, hover });
		pick.current = onPick;
	});
	const [ready, setReady] = useState(false);
	const [failed, setFailed] = useState(false);
	const [pointer, setPointer] = useState(false);

	useEffect(() => {
		if (!games.length) return undefined;
		const root = el.current;
		const section = root.closest('section') ?? root;
		let destroyed = false;
		let onScreen = false;
		const setActive = () => scene.current?.setActive(onScreen && !document.hidden);

		const fail = (e) => {
			console.warn('Gateway: showing the flat picture instead.', e);
			scene.current?.destroy?.();
			scene.current = null;
			setFailed(true);
			setReady(false);
		};

		async function start() {
			try {
				if (new URLSearchParams(location.search).has('nowebgl')) throw new Error('WebGL disabled by ?nowebgl');
				const { createGatewayScene } = await import('../../reuse/gateway/scene.js');
				if (destroyed) return;
				const s = await createGatewayScene(canvas.current, {
					reduced: reducedMotion(),
					games,
					layout: 'column'
				});
				if (destroyed) return s.destroy();
				scene.current = s;
				const v = live.current;
				s.setProgress(v.progress);
				s.setArrive(v.arrived);
				s.setChosen(v.chosen); // also switches the gems from scroll-driven to pick-driven
				setActive();
				await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
				if (!destroyed) setReady(true);
			} catch (e) {
				if (!destroyed) fail(e);
			}
		}

		const near = new IntersectionObserver(
			(entries) => {
				if (!entries.some((e) => e.isIntersecting)) return;
				near.disconnect();
				start();
			},
			{ rootMargin: '150% 0px' }
		);
		const visible = new IntersectionObserver((entries) => {
			onScreen = entries[entries.length - 1].isIntersecting;
			setActive();
		});
		const arrival = ScrollTrigger.create({
			trigger: section,
			start: 'top 50%',
			onToggle: (self) => {
				live.current.arrived = self.isActive || self.progress > 0;
				scene.current?.setArrive(live.current.arrived);
			},
			onLeaveBack: () => {
				live.current.arrived = false;
				scene.current?.setArrive(false);
			}
		});
		live.current.arrived = arrival.progress > 0 || arrival.isActive;
		const ro = new ResizeObserver(() => {
			try {
				scene.current?.resize();
			} catch (e) {
				fail(e);
			}
		});
		const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
		const onMotion = () => scene.current?.setReduced(motion.matches);
		near.observe(section);
		visible.observe(section);
		ro.observe(root);
		motion.addEventListener('change', onMotion);
		document.addEventListener('visibilitychange', setActive);

		return () => {
			destroyed = true;
			near.disconnect();
			visible.disconnect();
			arrival.kill();
			ro.disconnect();
			motion.removeEventListener('change', onMotion);
			document.removeEventListener('visibilitychange', setActive);
			scene.current?.destroy();
			scene.current = null;
		};
	}, [games]);

	useEffect(() => scene.current?.setProgress(progress), [progress]);
	useEffect(() => scene.current?.setChosen(chosen), [chosen]);
	useEffect(() => scene.current?.setHover(hover), [hover]);

	// Bubbles in the scene are clickable too (pointer only; the buttons are the accessible path).
	const at = (e) => {
		const r = canvas.current.getBoundingClientRect();
		return scene.current?.pickAt(e.clientX - r.left, e.clientY - r.top) ?? null;
	};
	const onMove = (e) => {
		if (e.pointerType === 'touch' || !scene.current) return;
		const id = at(e);
		setPointer(id != null);
		scene.current.setHover(id ?? live.current.hover);
	};
	const onLeave = () => {
		setPointer(false);
		scene.current?.setHover(live.current.hover);
	};
	const onClick = (e) => {
		const id = at(e);
		if (id != null) pick.current(id);
	};

	const chosenGame = games.find((g) => g.id === chosen);

	return (
		<div className="gw-scene" ref={el}>
			{failed ? (
				<div className="gw-fallback" aria-hidden="true">
					<div className="gw-fb-hill gw-fb-far" />
					<div className="gw-fb-hill gw-fb-near" />
					<div className="gw-fb-arch">
						<span className="gw-fb-opening">
							{chosenGame && (
								<img src={chosenGame.src} alt="" width={chosenGame.w} height={chosenGame.h} style={{ background: chosenGame.fill }} />
							)}
						</span>
					</div>
				</div>
			) : (
				<div className="gw-loading" aria-hidden="true" />
			)}
			{!failed && (
				<canvas
					ref={canvas}
					className={`gw-canvas${ready ? ' is-ready' : ''}${pointer ? ' is-pointing' : ''}`}
					aria-hidden="true"
					onPointerMove={onMove}
					onPointerLeave={onLeave}
					onClick={onClick}
				/>
			)}
		</div>
	);
}
