// The floating, rotating Catan box (section 5). Loaded with a dynamic import by CatanBox.svelte, so
// Three.js stays out of the opening's bundle. Textures are the user's photos (scripts/process_catan_box.py).
//
// createBox(canvas, options) -> Promise<{ setActive(bool), setReduced(bool), destroy() }>
// Throws if WebGL is unavailable or a texture fails to load; the caller then shows the flat front image.

import {
	BoxGeometry,
	DirectionalLight,
	HemisphereLight,
	Mesh,
	MeshLambertMaterial,
	PerspectiveCamera,
	Scene,
	SRGBColorSpace,
	TextureLoader,
	WebGLRenderer
} from 'three';

const FACES = ['right', 'left', 'top', 'bottom', 'front', 'back']; // BoxGeometry's material order: +x -x +y -y +z -z
const SPIN = 0.32; // auto-rotation, radians per second
const REST = { y: -0.62, x: 0.16 }; // the still 3/4 view (front and right side) for reduced motion
// It spins only while on screen, and after SPIN_FOR seconds there it eases into the 3/4 view and rests
// (WCAG 2.2.2: no endless motion next to reading). Coming back on screen starts it again.
const SPIN_FOR = 14;
const FOV = 30;

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ url: (face: string) => string, size: { width: number, height: number, depth: number }, reduced: boolean }} options
 */
export async function createBox(canvas, { url, size, reduced }) {
	const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
	renderer.outputColorSpace = SRGBColorSpace;
	renderer.setClearColor(0x000000, 0);

	const loader = new TextureLoader();
	let textures;
	try {
		textures = await Promise.all(FACES.map((f) => loader.loadAsync(url(f))));
	} catch (e) {
		renderer.dispose();
		throw e;
	}
	const aniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
	for (const t of textures) {
		t.colorSpace = SRGBColorSpace;
		t.anisotropy = aniso;
	}

	const scene = new Scene();
	scene.add(new HemisphereLight(0xfff8ee, 0x6a4a3a, 1.25));
	const sun = new DirectionalLight(0xffffff, 1.1);
	sun.position.set(-1.5, 2, 3);
	scene.add(sun);

	const geometry = new BoxGeometry(size.width, size.height, size.depth);
	const materials = textures.map((map) => new MeshLambertMaterial({ map }));
	const box = new Mesh(geometry, materials);
	scene.add(box);

	const camera = new PerspectiveCamera(FOV, 1, 0.1, 20);

	// ---- size: fit the spinning box (its widest turn is the width/depth diagonal) in the canvas
	const tan = Math.tan(((FOV / 2) * Math.PI) / 180);
	// Height gets room for the tilt (rotation.x up to ~0.19) and the bob. The camera distance is measured from
	// the nearest a corner can swing (half the width/depth diagonal), because perspective enlarges that near
	// edge when the box turns edge-on; measuring from depth/2 cut the box's bottom off.
	const needH = size.height * 1.3;
	const needW = Math.hypot(size.width, size.depth) * 1.12;
	const nearest = Math.hypot(size.width, size.depth) / 2;
	function resize() {
		const w = canvas.clientWidth;
		const h = canvas.clientHeight;
		if (!w || !h) return;
		renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
		renderer.setSize(w, h, false);
		camera.aspect = w / h;
		camera.position.z = Math.max(needH / (2 * tan), needW / (2 * tan * camera.aspect)) + nearest;
		camera.updateProjectionMatrix();
		draw();
	}
	const ro = new ResizeObserver(resize);
	ro.observe(canvas);

	// ---- state
	let active = false;
	let still = reduced;
	let raf = 0;
	let last = 0;
	let t = 0;
	let angle = still ? REST.y : 0.35;
	let velocity = 0; // extra spin from a drag, decays back to the auto speed
	let spinT = 0; // seconds spun during this visit
	let settle = null; // { from, to, t0, d } while easing into the rest view
	let settled = false;
	let wob = 1; // bob and wobble amount, 0 once settled

	function pose() {
		box.rotation.y = angle;
		if (still) {
			box.rotation.x = REST.x;
			box.position.y = 0;
		} else {
			box.rotation.x = REST.x + (0.14 + Math.sin(t * 0.6) * 0.05 - REST.x) * wob;
			box.rotation.z = Math.sin(t * 0.45) * 0.025 * wob;
			box.position.y = Math.sin(t * 1.1) * 0.035 * wob;
		}
	}
	function draw() {
		pose();
		renderer.render(scene, camera);
	}

	function frame(now) {
		raf = 0;
		const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
		last = now;
		t += dt;
		if (!dragging) {
			spinT += dt;
			if (!settle && spinT > SPIN_FOR && Math.abs(velocity) < 0.05) {
				// start easing once the rest view is less than a second of spin ahead, so the speed matches
				const rem = (((REST.y - angle) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
				if (rem <= SPIN) settle = { from: angle, to: angle + rem, t0: t, d: Math.max(0.4, (3 * rem) / SPIN) };
			}
			if (settle) {
				const u = Math.min(1, (t - settle.t0) / settle.d);
				const e = 1 - (1 - u) ** 3; // ease out (cubic): starts at the spin speed
				angle = settle.from + (settle.to - settle.from) * e;
				wob = 1 - e;
				if (u >= 1) {
					settle = null;
					settled = true;
				}
			} else {
				wob = Math.min(1, wob + dt); // after a rest, the bob comes back over a second
				angle += (SPIN + velocity) * dt;
				velocity *= Math.pow(0.04, dt); // drag spin fades within a second or two
			}
		}
		draw();
		loop();
	}
	function loop() {
		if (raf || still || settled || !active || document.hidden) return;
		raf = requestAnimationFrame(frame);
	}
	function stop() {
		if (raf) cancelAnimationFrame(raf);
		raf = 0;
		last = 0;
	}
	const onVisibility = () => (document.hidden ? stop() : loop());
	document.addEventListener('visibilitychange', onVisibility);

	// ---- drag to spin (horizontal only; `touch-action: pan-y` on the canvas keeps vertical scrolling)
	let dragging = false;
	let lastX = 0;
	let lastT = 0;
	function down(e) {
		if (e.button !== undefined && e.button !== 0) return;
		dragging = true;
		lastX = e.clientX;
		lastT = performance.now();
		velocity = 0;
		canvas.setPointerCapture?.(e.pointerId);
	}
	function move(e) {
		if (!dragging) return;
		const dx = e.clientX - lastX;
		const now = performance.now();
		const step = (dx / Math.max(canvas.clientWidth, 1)) * Math.PI * 1.5;
		angle += step;
		if (!still) velocity = Math.max(-6, Math.min(6, step / Math.max((now - lastT) / 1000, 0.008)));
		lastX = e.clientX;
		lastT = now;
		if (still || !raf) draw();
	}
	function up() {
		dragging = false;
	}
	canvas.addEventListener('pointerdown', down);
	canvas.addEventListener('pointermove', move);
	canvas.addEventListener('pointerup', up);
	canvas.addEventListener('pointercancel', up);

	resize();

	return {
		/** Run the animation only while the box is on screen. */
		setActive(on) {
			if (on && !active) {
				// a new visit: spin again, then settle
				spinT = 0;
				settled = false;
				settle = null;
			}
			active = on;
			if (on) loop();
			else stop();
		},
		/** Reduced motion: stop at a still 3/4 view. */
		setReduced(on) {
			if (on === still) return;
			still = on;
			velocity = 0;
			if (still) {
				stop();
				angle = REST.y;
				box.rotation.z = 0;
				draw();
			} else loop();
		},
		destroy() {
			stop();
			ro.disconnect();
			document.removeEventListener('visibilitychange', onVisibility);
			canvas.removeEventListener('pointerdown', down);
			canvas.removeEventListener('pointermove', move);
			canvas.removeEventListener('pointerup', up);
			canvas.removeEventListener('pointercancel', up);
			geometry.dispose();
			materials.forEach((m) => m.dispose());
			textures.forEach((x) => x.dispose());
			renderer.dispose();
		}
	};
}
