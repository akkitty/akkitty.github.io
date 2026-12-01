// Section 4 (Gateway): renderer, camera, render loop and the scroll choreography around the stone arch.
// Loaded with a dynamic import by Archway.svelte, so Three.js and GSAP's timeline stay out of the first
// bundle. The arch (archway.js) and the landscape (environment.js) are separate modules (see BRIEF.md);
// until they exist, simple stand-ins below are used so this file works on its own.
//
// createGatewayScene(canvas, { reduced, quality, games }) ->
//   Promise<{ setProgress(p), setActive(bool), setReduced(bool), setGems(colors), setArrive(bool), resize(),
//             destroy() }>
// games (optional): the nine gateway games as floating bubbles (floaters.js), Catan first. setArrive(true)
// lets them fall in from above; near the end of the turn Catan settles in the archway and the other eight
// swirl into the sockets as gems (reversed on scroll back).
// Throws if WebGL is unavailable; the caller then shows the CSS fallback.
//
// catan-again additions (kept small; the original behaviour is unchanged unless these are used):
// - option layout: 'column' frames the arch for a graphic column (centred, turned towards the text on the
//   right) instead of the old full-bleed section; portrait screens keep the old top-third framing.
// - setChosen(bgg_id | null): the reader's pick. Switches the gem swirl from scroll-driven to time-driven:
//   the chosen game settles in the archway and the other eight become gems; a new pick first sends the
//   gems back out to bubbles, then settles the new one.
// - setHover(bgg_id | null) grows that bubble a little; pickAt(x, y) -> bgg_id | null (canvas CSS pixels).
// - option frameX (column layout): where across the canvas the arch sits (0.5 = centre).
// - HTML picker hand-off: setHidden(bool), bubbleScreens(), homeScreen(), gemLevel(), and
//   setChosen(id, { landed: true }) when the chosen bubble already flew into the archway.

import {
	ACESFilmicToneMapping,
	BoxGeometry,
	CanvasTexture,
	CircleGeometry,
	Color,
	DirectionalLight,
	Fog,
	Group,
	HemisphereLight,
	Mesh,
	MeshStandardMaterial,
	PCFShadowMap,
	PerspectiveCamera,
	Raycaster,
	Scene,
	SphereGeometry,
	SRGBColorSpace,
	TorusGeometry,
	Vector2,
	Vector3,
	WebGLRenderer
} from 'three';
import { gsap } from 'gsap';
import { createFloaters, screenOf } from './floaters.js';

// The real modules, if they exist yet (an empty object otherwise, so a missing file is not an error).
const modules = import.meta.glob(['./archway.js', './environment.js']);

const FOV = 38;
const ARCH = { height: 4.16, width: 3.8, depth: 0.9 }; // archway.js's real size
const TALL_END_FOV = 62; // lens at the end on tall screens (see placeCamera)
const TALL_END_Y = 0.6; // camera height at the end on tall screens (see placeCamera)
const CENTRE_Y = 2.1; // the camera aims here (archway agent's advice: about the arch's middle)

/** 'low' for phones and weak devices (see BRIEF.md). */
export function pickQuality() {
	if (typeof window === 'undefined') return 'low';
	const cores = navigator.hardwareConcurrency || 8;
	const memory = /** @type {any} */ (navigator).deviceMemory || 8;
	return window.innerWidth < 700 || cores <= 4 || memory <= 4 ? 'low' : 'high';
}

/** Wide screens put the arch on the left; tall ones put it at the top. Same rule as Gateway.svelte's CSS. */
export const isWide = (w, h) => w >= h;

/**
 * Fetch the arch and landscape modules ahead of time (Archway.svelte calls this when the browser is idle),
 * so createGatewayScene only has to build. Safe to call more than once.
 */
export function preload() {
	return Promise.all([load('./archway.js', 'createArchway'), load('./environment.js', 'createEnvironment')]);
}

async function load(path, name) {
	const loader = modules[path];
	if (!loader) return null;
	try {
		const mod = await loader();
		return typeof mod[name] === 'function' ? mod[name] : null;
	} catch (e) {
		console.warn(`Gateway: ${path} failed to load, using a stand-in.`, e);
		return null;
	}
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ reduced?: boolean, quality?: 'high' | 'low' }} options
 */
export async function createGatewayScene(
	canvas,
	{ reduced = false, quality = pickQuality(), games = [], layout = 'full', frameX = 0.5 } = {}
) {
	const [createArchway, createEnvironment] = await preload();

	// Throws without WebGL; the caller catches it.
	const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
	renderer.outputColorSpace = SRGBColorSpace;
	renderer.toneMapping = ACESFilmicToneMapping;
	renderer.toneMappingExposure = 1;
	const maxRatio = quality === 'high' ? 1.75 : 1.25;
	if (quality === 'high') {
		renderer.shadowMap.enabled = true;
		// three r187 removed PCFSoftShadowMap (it warns and falls back); PCFShadowMap is the soft one now.
		renderer.shadowMap.type = PCFShadowMap;
	}

	const scene = new Scene();
	const camera = new PerspectiveCamera(FOV, 1, 0.1, 400);

	let env;
	let arch;
	let floaters = null;
	try {
		env = createEnvironment ? safe(() => createEnvironment(scene, { quality, renderer }), 'environment') : null;
		env ??= standInEnvironment(scene, quality);
		arch = createArchway ? safe(() => createArchway({ quality }), 'archway') : null;
		arch ??= standInArchway();
		scene.add(arch.group);
		if (games.length) {
			arch.group.updateMatrixWorld(true);
			const sockets = arch.sockets.map((s) => arch.group.localToWorld(s.clone()));
			floaters = safe(
				() => createFloaters({ games, quality, sockets, onChange: () => !frame && still() }),
				'floaters'
			);
			if (floaters) scene.add(floaters.group);
		}
	} catch (e) {
		renderer.dispose();
		throw e;
	}

	// ---- choreography: GSAP eases three overlapping moves; the camera is worked out from them per frame,
	// so the framing follows the screen's shape.
	const mix = { turn: 0, pull: 0, slide: 0 };
	const timeline = gsap
		.timeline({ paused: true, defaults: { ease: 'power2.inOut' } })
		.to(mix, { turn: 1, duration: 0.85 }, 0)
		.to(mix, { pull: 1, duration: 0.9 }, 0.1)
		.to(mix, { slide: 1, duration: 0.75 }, 0.25);

	let width = 1;
	let height = 1;
	let progress = reduced ? 1 : 0;
	let active = false;
	let frame = 0;
	const start = performance.now();
	const target = new Vector3();
	const ray = new Raycaster();
	const ndc = new Vector2();

	// Camera distance that makes the arch take `frac` of the screen height (and at most `wFrac` of its width).
	function fit(frac, wFrac, archWidth, fov = FOV) {
		const tan = Math.tan(((fov / 2) * Math.PI) / 180);
		const aspect = width / height;
		const byHeight = ARCH.height / frac / (2 * tan);
		const byWidth = archWidth / wFrac / (2 * tan * aspect);
		return Math.max(byHeight, byWidth);
	}

	function placeCamera() {
		if (layout === 'column' && width / height >= 0.7) return placeColumnCamera();
		const wide = isWide(width, height);
		// Start: centred, facing, ~60% of the height (narrower on phones so the sides fit).
		// With the floating games, tall screens also fit the ring's width (about 5.8 m, floaters.js), so the
		// bubbles at the sides of the ring aren't cut off by the screen edge.
		const d0 = floaters && !wide ? fit(0.6, 0.96, 5.8) : fit(0.6, 0.78, ARCH.width);
		// End: 3/4 view, smaller. Desktop: in the left third. Phone: in the top third.
		// Desktop orbits to the left (negative angle) so the arch's front face turns towards screen-right,
		// towards the charts (user, 2026-11-29: "arch on desktop should face right not left"). From there the
		// camera is on the sun's side, so the visible side face is sunlit. Phones keep the original turn.
		const angle = ((wide ? -35 : 35) * Math.PI) / 180;
		const turned = ARCH.width * Math.cos(angle) + ARCH.depth * Math.abs(Math.sin(angle));
		// Tall screens end with a wider lens (from closer, so the arch keeps its size): the distant hills then
		// take fewer pixels, which leaves the top ~quarter of the screen as sky above the top-third arch.
		const fov1 = wide ? FOV : TALL_END_FOV;
		// Wide end: small and on the left (user, 2026-11-29: "smaller and on the left on desktop").
		// catan-again ('column' on a phone): smaller and higher, so the arch clears the picker's bubbles and the
		// question box below it (user, 2026-12-01: the arch wasn't visible on mobile).
		const col = layout === 'column';
		const d1 = wide ? Math.max(16, fit(0.28, 0.19, turned)) : fit(col ? 0.17 : 0.26, col ? 0.42 : 0.62, turned, fov1);
		const end = wide ? { x: 0.15, y: 0.5 } : { x: 0.5, y: col ? 0.15 : 0.22 };

		const a = angle * mix.turn;
		const d = d0 + (d1 - d0) * mix.pull;
		// Slight low angle at the start. Wide: up a little at the end. Tall: the lens shift lifts the arch to the
		// top third, which would push the horizon to the screen's top edge, so the camera goes down instead:
		// a low eye line puts the horizon near the arch's feet and leaves the top ~quarter as sky.
		// (column phone: the eye stays up, so the near grass doesn't hide the small arch's feet)
		const y = 1.55 + (wide ? 1.6 : (col ? 1.7 : TALL_END_Y) - 1.55) * mix.pull;
		camera.position.set(Math.sin(a) * d, y, Math.cos(a) * d);
		target.set(0, CENTRE_Y, 0);
		camera.lookAt(target);

		// Lens shift (not a turn) moves the arch across the frame, so verticals stay upright.
		const fx = 0.5 + (end.x - 0.5) * mix.slide;
		const fy = 0.5 + (end.y - 0.5) * mix.slide;
		camera.aspect = width / height;
		camera.fov = FOV + (fov1 - FOV) * mix.pull;
		camera.setViewOffset(width, height, (0.5 - fx) * width, (0.5 - fy) * height, width, height);
		camera.updateProjectionMatrix();
	}

	// Graphic column (catan-again, desktop and landscape): the ring of bubbles fits the column at both ends;
	// the camera orbits ~30 degrees so the arch's face turns towards the text on the right, and rises a little.
	function placeColumnCamera() {
		const angle = (-30 * Math.PI) / 180;
		// frameX < 0.5: the arch sits left of centre, so the ring must fit the part of the width left of the text
		const wFrac = 0.92 * Math.min(1, frameX * 2);
		const d0 = fit(0.5, wFrac, floaters ? 5.8 : ARCH.width);
		// end: smaller and higher than the start (user, 2026-12-01), clear of the text and the picker
		const d1 = fit(0.34, wFrac * 0.72, floaters ? 5.8 : ARCH.width);
		const a = angle * mix.turn;
		const d = d0 + (d1 - d0) * mix.pull;
		camera.position.set(Math.sin(a) * d, 1.55 + 0.9 * mix.pull, Math.cos(a) * d);
		target.set(0, CENTRE_Y, 0);
		camera.lookAt(target);
		const fy = 0.5 + (0.36 - 0.5) * mix.slide;
		camera.aspect = width / height;
		camera.fov = FOV;
		camera.setViewOffset(width, height, (0.5 - frameX) * width, (0.5 - fy) * height, width, height);
		camera.updateProjectionMatrix();
	}

	// ---- the floating games: arrival is time-based (they fall in once the section is on screen), the
	// gem swirl is scrubbed by the scroll near the end of the turn (so it reverses on scroll back).
	const ARRIVE_S = 2.2; // seconds for the whole staggered fall
	let arriveTarget = 0;
	let arrive = 0;
	let lastT = 0;
	let gemsOuter = Array(8).fill(null); // Archway's `gems` prop
	let gemsShown = '';

	// The reader's pick (setChosen): time-driven swirl. -1 = none yet (bubbles keep floating).
	const GEM_IN_S = 1.8;
	const GEM_OUT_S = 0.7;
	let choice = false;
	let pending = -1;
	let current = -1;
	let gem = 0;
	function stepGem(dt, instant) {
		if (pending !== current && (gem <= 0 || instant)) {
			gem = 0;
			current = pending;
			if (current >= 0) floaters.setChosen(current);
		}
		if (gem <= 0 && pending !== current) floaters.setLanded(false);
		const goal = pending === current && current >= 0 ? 1 : 0;
		if (instant) gem = goal;
		else if (gem < goal) gem = Math.min(goal, gem + dt / GEM_IN_S);
		else if (gem > goal) gem = Math.max(goal, gem - dt / GEM_OUT_S);
		return gem;
	}

	function updateFloaters(t, dt, instant = false) {
		if (!floaters) return;
		if (reduced) arrive = 1;
		else if (arrive !== arriveTarget) {
			const step = dt / ARRIVE_S;
			arrive = arriveTarget > arrive ? Math.min(arriveTarget, arrive + step) : Math.max(arriveTarget, arrive - step * 1.6);
		}
		// Catan to the archway and the others to the sockets between progress 0.7 and 0.94 (the turn ends at 0.85;
		// the charts appear after 0.95).
		const g = choice
			? stepGem(dt, instant || reduced)
			: reduced
				? 1
				: Math.min(1, Math.max(0, (progress - 0.7) / 0.24));
		camera.updateMatrixWorld();
		const fromFloaters = floaters.update(t, { arrive, gem: g, wide: isWide(width, height), camera });
		const merged = gemsOuter.map((c, i) => fromFloaters[i] ?? c ?? null);
		const key = merged.join('|');
		if (key !== gemsShown) {
			gemsShown = key;
			arch.setGems?.(merged);
		}
	}

	function draw(t = lastT, dt = 0, instant = false) {
		if (!width || !height) return;
		lastT = t;
		timeline.progress(progress);
		placeCamera();
		updateFloaters(t, dt, instant);
		renderer.render(scene, camera);
	}

	let prevNow = 0;
	function tick(now) {
		frame = 0;
		if (!active || reduced) return;
		const t = (now - start) / 1000;
		const dt = prevNow ? Math.min(0.1, (now - prevNow) / 1000) : 0;
		prevNow = now;
		env.update?.(t, false);
		arch.update?.(t);
		draw(t, dt);
		frame = requestAnimationFrame(tick);
	}

	function loop() {
		if (frame || !active || reduced) return;
		frame = requestAnimationFrame(tick);
	}

	function stop() {
		if (frame) cancelAnimationFrame(frame);
		frame = 0;
		prevNow = 0;
	}

	/** Draw one still frame (reduced motion, or a change while the loop isn't running). */
	function still() {
		env.update?.(0, true);
		draw(reduced ? 0 : lastT, 0, true);
	}

	function resize() {
		const w = canvas.clientWidth;
		const h = canvas.clientHeight;
		if (!w || !h) return;
		width = w;
		height = h;
		renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxRatio));
		renderer.setSize(w, h, false);
		if (!frame) still();
	}

	// Compile every material before the canvas is shown (three otherwise compiles each one the first time it
	// comes into view, which stalls the scroll as the camera turns). compileAsync waits for the driver's
	// parallel shader compile where available, so the first visible frame doesn't hitch.
	try {
		placeCamera();
		await renderer.compileAsync(scene, camera);
	} catch (e) {
		destroyAll();
		throw e;
	}
	function destroyAll() {
		floaters?.dispose();
		arch.dispose?.();
		env.dispose?.();
		renderer.dispose();
	}

	resize();
	if (reduced) still();

	return {
		/** landed: the chosen bubble already flew into the archway (HTML hand-off), so it starts there. */
		setChosen(id, { landed = false } = {}) {
			if (!floaters) return;
			choice = true;
			pending = id == null ? -1 : games.findIndex((g) => g.id === id);
			if (landed && pending >= 0 && pending !== current && gem <= 0) {
				current = pending;
				floaters.setChosen(current);
				floaters.setLanded(true);
			}
			if (active && !reduced) loop();
			else if (!frame) still();
		},
		setHidden(on) {
			floaters?.setHidden(on);
			if (!frame) still();
		},
		/** 0..1: how far the bubbles have turned into gems (0 = all floating). */
		gemLevel: () => (choice ? gem : 0),
		/** Each game's bubble on screen, CSS px of the canvas: [{ id, x, y, r }]. */
		bubbleScreens() {
			if (!floaters || !width) return [];
			camera.updateMatrixWorld();
			return floaters.screens(camera, width, height).map((s, i) => ({ id: games[i].id, ...s }));
		},
		/** Where the chosen bubble rests in the archway, on screen. */
		homeScreen() {
			if (!floaters || !width) return null;
			const { position, grow } = floaters.home();
			const r = (isWide(width, height) ? 0.42 : 0.36) * grow; // floaters.js's bubble radius
			return screenOf(position, r, camera, width, height);
		},
		setHover(id) {
			floaters?.setHover(id == null ? null : games.findIndex((g) => g.id === id));
			if (!frame) still();
		},
		pickAt(x, y) {
			if (!floaters || !width || !height) return null;
			ray.camera = camera;
			ray.setFromCamera(ndc.set((x / width) * 2 - 1, -(y / height) * 2 + 1), camera);
			const hits = ray.intersectObjects(
				floaters.group.children.filter((o) => o.visible && o.material.opacity > 0.5),
				false
			);
			const name = hits[0]?.object.name;
			return games.find((g) => g.name === name)?.id ?? null;
		},
		setProgress(p) {
			if (reduced) return; // reduced motion holds the end composition
			progress = Math.min(1, Math.max(0, p));
			if (!frame && active) loop();
		},
		setActive(on) {
			active = !!on;
			if (active && !reduced) loop();
			else stop();
		},
		setReduced(on) {
			reduced = !!on;
			if (reduced) {
				stop();
				progress = 1;
				still();
			} else if (active) loop();
		},
		setGems(colors) {
			gemsOuter = Array.from({ length: 8 }, (_, i) => colors?.[i] ?? null);
			gemsShown = '';
			if (floaters) {
				if (!frame) still();
				return;
			}
			arch.setGems?.(colors);
			if (!frame) still();
		},
		setArrive(on) {
			arriveTarget = on ? 1 : 0;
			if (active && !reduced) loop();
			else if (!frame) {
				arrive = arriveTarget;
				still();
			}
		},
		resize,
		destroy() {
			stop();
			timeline.kill();
			floaters?.dispose();
			arch.dispose?.();
			env.dispose?.();
			scene.remove(arch.group);
			renderer.dispose();
			renderer.forceContextLoss();
		}
	};
}

function safe(fn, name) {
	try {
		return fn();
	} catch (e) {
		console.warn(`Gateway: the ${name} module failed, using a stand-in.`, e);
		return null;
	}
}

// ---------------------------------------------------------------------------------------------------
// Stand-ins, used only while archway.js / environment.js are missing or broken.

function standInEnvironment(scene, quality) {
	const c = document.createElement('canvas');
	c.width = 2;
	c.height = 256;
	const g = c.getContext('2d');
	const grad = g.createLinearGradient(0, 0, 0, 256);
	grad.addColorStop(0, '#7fa8d6');
	grad.addColorStop(0.62, '#f4c99a');
	grad.addColorStop(1, '#f7dcae');
	g.fillStyle = grad;
	g.fillRect(0, 0, 2, 256);
	const sky = new CanvasTexture(c);
	sky.colorSpace = SRGBColorSpace;
	scene.background = sky;
	scene.fog = new Fog(0xf2d2a8, 30, 140);

	const hemi = new HemisphereLight(0xcfe0ff, 0x5c7a3a, 1.1);
	const sun = new DirectionalLight(0xffd9a0, 2.4);
	sun.position.set(-8, 7, -6);
	if (quality === 'high') {
		sun.castShadow = true;
		sun.shadow.mapSize.set(1024, 1024);
		Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
	}
	const ground = new Mesh(new CircleGeometry(200, 48), new MeshStandardMaterial({ color: 0x6f9a45, roughness: 1 }));
	ground.rotation.x = -Math.PI / 2;
	ground.receiveShadow = true;
	scene.add(hemi, sun, ground);

	return {
		sun,
		update() {},
		dispose() {
			scene.remove(hemi, sun, ground);
			ground.geometry.dispose();
			ground.material.dispose();
			sky.dispose();
		}
	};
}

function standInArchway() {
	const group = new Group();
	const stone = new MeshStandardMaterial({ color: 0x9a8f80, roughness: 0.95 });
	const pillarH = 3.0 - 1.0; // pillars up to the spring line; ring radius 1.0 (opening 2.0 wide)
	for (const x of [-1.4, 1.4]) {
		const p = new Mesh(new BoxGeometry(0.8, pillarH + 0.4, ARCH.depth), stone);
		p.position.set(x, (pillarH + 0.4) / 2, 0);
		group.add(p);
	}
	const ring = new Mesh(new TorusGeometry(1.4, 0.4, 8, 24, Math.PI), stone);
	ring.scale.z = ARCH.depth / 0.8;
	ring.position.y = pillarH + 0.4;
	group.add(ring);
	group.traverse((o) => {
		o.castShadow = true;
		o.receiveShadow = true;
	});

	const sockets = [];
	for (let i = 0; i < 4; i++) {
		const y = 0.7 + i * 0.75;
		sockets.push(new Vector3(-1.4, y, ARCH.depth / 2), new Vector3(1.4, y, ARCH.depth / 2));
	}
	const gemGeo = new SphereGeometry(0.13, 12, 8);
	const gems = sockets.map((s) => {
		const m = new Mesh(gemGeo, new MeshStandardMaterial({ color: 0x2a2420, roughness: 0.6 }));
		m.position.copy(s);
		group.add(m);
		return m;
	});

	return {
		group,
		sockets,
		setGems(colors = []) {
			gems.forEach((m, i) => m.material.color.set(colors[i] ? new Color(colors[i]) : 0x2a2420));
		},
		update() {},
		dispose() {
			group.traverse((o) => {
				o.geometry?.dispose();
				o.material?.dispose?.();
			});
		}
	};
}
