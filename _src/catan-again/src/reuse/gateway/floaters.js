// Section 4: the nine gateway games as bubbles floating around the stone arch.
// Each bubble looks like a bubble-map bubble (BubbleBox.svelte, look 'sticker'): a theme-coloured disc
// with the game's box on it as a slightly tilted paper sticker. Here it is a camera-facing Sprite with a
// canvas texture, so the arch hides the ones behind it and they move with the camera's framing.
//
// createFloaters({ games, quality, sockets, onChange }) -> {
//   group,                                 // add to the scene
//   update(time, { arrive, gem, wide, camera }) -> (8 × colour | null) gem colours for the arch's sockets
//   setChosen(index),                      // which game settles in the archway (default 0); call while gem = 0
//   setHover(index | null),                // that bubble grows a little (picker hover)
//   setHidden(bool),                       // hide all bubbles (an HTML picker has taken them over)
//   setLanded(bool),                       // the chosen one is already in the archway (flew there in HTML)
//   screens(camera, w, h) -> [{ x, y, r }] // each bubble's centre and radius on screen, CSS px
//   dispose()
// }
//   games:   [{ id, name, src, aspect, fill: string | string[] (gradient stops), gem: string }].
//   sockets: 8 world-space Vector3 (the arch's socket centres); the other eight games, in order, turn into
//            the gems in sockets 0..7.
//   (catan-again: setChosen/setHover added so any of the nine can be the chosen one; was Catan-first only.)
//   arrive:  0..1, the fall from above (time-based, driven by scene.js)
//   gem:     0..1, Catan grows into the archway and the other eight swirl into the sockets (scroll-based)

import { CanvasTexture, Group, SRGBColorSpace, Sprite, SpriteMaterial, Vector3 } from 'three';

const PAPER = '#fffdf8'; // --card, the sticker's paper
const RING_Y = 2.05; // ring centre height (the arch springs at 2.1)
const TILT = 0.3; // ring tilt: the front of the ring dips, the back rises (seen through the opening)
const FALL = 6.5; // metres above the ring where a bubble starts its fall
const ORBIT = 0.055; // rad/s, one turn in about two minutes
const CATAN_HOME = new Vector3(0, 1.55, 0.75); // in the archway, a little in front of it
const GEM_SIZE = 0.11; // a bubble's radius as it reaches its socket (the socket is 0.11)

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => x * x * (3 - 2 * x);
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
function easeOutBack(x) {
	const c1 = 1.35;
	const c3 = c1 + 1;
	return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

/** A fixed tilt between -6 and +6 degrees per game, the same rule as BubbleBox.svelte. */
const tiltOf = (id) => (((id * 37) % 13) - 6) * (Math.PI / 180);

/** Draw one bubble face (disc, paper rim, tilted box sticker) into a square canvas. */
function paint(canvas, game, img) {
	const S = canvas.width;
	const g = canvas.getContext('2d');
	const c = S / 2;
	const R = S * 0.445; // leaves room for the soft shadow
	g.clearRect(0, 0, S, S);

	// disc with a soft drop shadow
	let fill = game.fill;
	if (Array.isArray(fill)) {
		const grad = g.createLinearGradient(c - R, c - R, c + R, c + R);
		fill.forEach((col, i) => grad.addColorStop(i / (fill.length - 1), col));
		fill = grad;
	}
	g.save();
	g.shadowColor = 'rgba(50, 32, 12, 0.32)';
	g.shadowBlur = S * 0.035;
	g.shadowOffsetY = S * 0.014;
	g.beginPath();
	g.arc(c, c, R, 0, Math.PI * 2);
	g.fillStyle = fill;
	g.fill();
	g.restore();
	// thin paper rim (the map's bubbles have a 1 px light stroke)
	g.beginPath();
	g.arc(c, c, R - S * 0.005, 0, Math.PI * 2);
	g.lineWidth = S * 0.01;
	g.strokeStyle = 'rgba(255, 253, 248, 0.8)';
	g.stroke();

	if (!img) return;
	// sticker: the whole box inscribed in 0.86 R, with a paper border, tilted
	const a = game.aspect || 1;
	const rho = R * 0.86;
	const sw = (2 * rho * a) / Math.sqrt(1 + a * a);
	const sh = (2 * rho) / Math.sqrt(1 + a * a);
	const b = R * 0.07;
	g.save();
	g.translate(c, c);
	g.rotate(tiltOf(game.id));
	g.save();
	g.shadowColor = 'rgba(40, 25, 10, 0.3)';
	g.shadowBlur = S * 0.015;
	g.shadowOffsetY = S * 0.006;
	g.fillStyle = PAPER;
	g.beginPath();
	if (g.roundRect) g.roundRect(-sw / 2, -sh / 2, sw, sh, b * 0.6);
	else g.rect(-sw / 2, -sh / 2, sw, sh);
	g.fill();
	g.restore();
	// the box image, cover-fitted into the inner rectangle
	const iw = sw - 2 * b;
	const ih = sh - 2 * b;
	const ia = img.naturalWidth / img.naturalHeight;
	let sx = 0;
	let sy = 0;
	let sWidth = img.naturalWidth;
	let sHeight = img.naturalHeight;
	if (ia > iw / ih) {
		sWidth = img.naturalHeight * (iw / ih);
		sx = (img.naturalWidth - sWidth) / 2;
	} else {
		sHeight = img.naturalWidth / (iw / ih);
		sy = (img.naturalHeight - sHeight) / 2;
	}
	g.drawImage(img, sx, sy, sWidth, sHeight, -iw / 2, -ih / 2, iw, ih);
	g.restore();
}

const tmpV = new Vector3();
/** A world point and radius -> CSS px on a w x h canvas (view offset included in the projection). */
export function screenOf(p, radius, camera, w, h) {
	tmpV.copy(p).project(camera);
	const dist = camera.position.distanceTo(p);
	const tan = Math.tan(((camera.fov / 2) * Math.PI) / 180);
	return { x: ((tmpV.x + 1) / 2) * w, y: ((1 - tmpV.y) / 2) * h, r: (radius / (dist * tan)) * (h / 2) };
}

export function createFloaters({ games, quality = 'high', sockets = [], onChange = () => {} }) {
	const group = new Group();
	group.name = 'gateway-floaters';
	const size = quality === 'high' ? 256 : 160;
	let disposed = false;

	const items = games.map((game, i) => {
		const canvas = document.createElement('canvas');
		canvas.width = canvas.height = size;
		paint(canvas, game, null);
		const texture = new CanvasTexture(canvas);
		texture.colorSpace = SRGBColorSpace;
		texture.anisotropy = 2;
		const material = new SpriteMaterial({
			map: texture,
			transparent: true,
			depthWrite: false,
			fog: false,
			toneMapped: false
		});
		const sprite = new Sprite(material);
		sprite.name = game.name;
		sprite.visible = false;
		group.add(sprite);

		const img = new Image();
		img.decoding = 'async';
		img.onload = () => {
			if (disposed) return;
			paint(canvas, game, img);
			texture.needsUpdate = true;
			onChange();
		};
		img.src = game.src;

		// per-bubble character: ring slot, radius wobble, height offset, bob phase
		const n = games.length;
		return {
			game,
			sprite,
			texture,
			material,
			phase: (i / n) * Math.PI * 2 + 0.35,
			radial: 1 + 0.07 * Math.sin(i * 2.3),
			lift: 0.28 * Math.sin(i * 1.9 + 0.6),
			bob: i * 1.27,
			socket: null,
			k: -1
		};
	});

	let chosen = 0;
	let hover = null;
	let hidden = false;
	let landed = false;
	const hoverScale = items.map(() => 1);
	function setChosen(index) {
		chosen = index >= 0 && index < items.length ? index : 0;
		let k = 0;
		items.forEach((it, i) => {
			if (i === chosen) {
				it.socket = null;
				it.k = -1;
			} else {
				it.k = k;
				it.socket = sockets[k] ?? null;
				k++;
			}
		});
	}
	setChosen(0);

	const ring = new Vector3();
	const pos = new Vector3();
	const right = new Vector3();
	const up = new Vector3();
	const colors = new Array(8).fill(null);

	function update(time, { arrive = 1, gem = 0, wide = true, camera }) {
		const r = wide ? 0.42 : 0.36;
		const rx = wide ? 2.65 : 2.38;
		const rz = wide ? 2.0 : 1.85;
		if (camera) {
			right.setFromMatrixColumn(camera.matrixWorld, 0);
			up.setFromMatrixColumn(camera.matrixWorld, 1);
		}
		const n = items.length;
		colors.fill(null);

		items.forEach((it, i) => {
			// ---- the floating ring: a slowly orbiting, tilted ellipse around the arch, gentle bobbing
			const phi = it.phase + time * ORBIT;
			const x = Math.sin(phi) * rx * it.radial;
			const z = Math.cos(phi) * rz * it.radial;
			const bob = 0.1 * Math.sin(time * 0.75 + it.bob) + 0.04 * Math.sin(time * 1.9 + it.bob * 2);
			ring.set(x, RING_Y - z * TILT + it.lift + bob, z);

			// ---- arrival: fall from above, staggered, with a soft overshoot as it settles
			const a = clamp01((arrive * (1 + (n - 1) * 0.09) - i * 0.09) / 1);
			if (a <= 0) {
				it.sprite.visible = false;
				return;
			}
			ring.y += (1 - easeOutBack(a)) * FALL;
			let scale = r;
			let opacity = Math.min(1, a * 3);

			if (i === chosen) {
				// ---- the chosen game: grows a little and settles in the archway
				const e = landed && gem > 0 ? 1 : easeInOut(clamp01(gem));
				const home = pos.copy(CATAN_HOME);
				home.y += bob * 0.6;
				ring.lerp(home, e);
				scale = r * (1 + 0.45 * e);
			} else if (it.socket) {
				// ---- the other eight: shrink, swirl and become gems (staggered)
				const k = it.k;
				const e = clamp01((gem - k * 0.035) / (1 - 7 * 0.035));
				if (e > 0) {
					const m = easeInOut(e);
					const swirl = 0.75 * (1 - m) * Math.sin(Math.PI * m) * 1.6;
					const th = m * Math.PI * 3 + k;
					ring.lerp(pos.copy(it.socket).setZ(it.socket.z + 0.08), m);
					ring.addScaledVector(right, Math.cos(th) * swirl).addScaledVector(up, Math.sin(th) * swirl);
					scale = r + (GEM_SIZE - r) * Math.pow(m, 0.8);
					if (e > 0.82) opacity *= 1 - smooth((e - 0.82) / 0.18);
					if (e > 0.9) colors[k] = it.game.gem;
				}
			}

			// picker hover: a small, eased swell (only while it is still a bubble)
			const want = hover === i && (i === chosen || gem < 0.05) ? 1.14 : 1;
			hoverScale[i] += (want - hoverScale[i]) * 0.2;
			scale *= hoverScale[i];

			if (hidden) opacity = 0;
			it.sprite.visible = opacity > 0.01;
			it.material.opacity = opacity;
			it.sprite.position.copy(ring);
			it.sprite.scale.set(scale * 2, scale * 2, 1);
		});
		return colors;
	}

	function dispose() {
		disposed = true;
		group.removeFromParent();
		for (const it of items) {
			it.texture.dispose();
			it.material.dispose();
		}
	}

	return {
		group,
		update,
		setChosen,
		setHover(index) {
			hover = index == null || index < 0 ? null : index;
		},
		setHidden(on) {
			hidden = !!on;
		},
		setLanded(on) {
			landed = !!on;
		},
		/** Where the chosen bubble rests in the archway (world space) and its scale there. */
		home: () => ({ position: CATAN_HOME, grow: 1.45 }),
		screens(camera, w, h) {
			return items.map((it) => screenOf(it.sprite.position, it.sprite.scale.x / 2, camera, w, h));
		},
		dispose
	};
}
