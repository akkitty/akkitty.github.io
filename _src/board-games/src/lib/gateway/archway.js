// Section 4: the stone archway with 8 gem sockets. See BRIEF.md for the shared contract.
//
// createArchway({ quality }) -> { group, sockets, setGems(colors), update(time), dispose() }
// Units are metres. The base sits at y = 0, centred on x = 0, front face towards +z.
// Overall ~3.76 wide (plinths), 4.35 high (keystone top), 1.06 deep (plinths); the opening is 2.0 x 3.1.
// Draw calls: stone, mortar core, socket cavities, bezels (one each) + one per gem + one glint layer.

import {
	AdditiveBlending,
	BufferAttribute,
	CanvasTexture,
	Color,
	CircleGeometry,
	CubeTexture,
	CylinderGeometry,
	DoubleSide,
	ExtrudeGeometry,
	Float32BufferAttribute,
	BufferGeometry,
	Group,
	LatheGeometry,
	Mesh,
	MeshPhysicalMaterial,
	MeshStandardMaterial,
	Path,
	Points,
	PointsMaterial,
	RepeatWrapping,
	Shape,
	SRGBColorSpace,
	TorusGeometry,
	Vector2,
	Vector3
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---- dimensions
const D = 0.85; // depth of shaft blocks and voussoirs
const FRONT = D / 2; // z of the front face
const PIER_IN = 1.0; // inner face of each pillar (opening is 2.0 wide)
const PIER_OUT = 1.8; // outer face (pillar 0.8 wide)
const SPRING = 2.1; // where the arch springs; also the arch centre's height
const R_IN = 1.0; // intrados radius -> opening height 3.1
const R_OUT = 1.8; // extrados radius
const KEY_HALF = (8.5 * Math.PI) / 180; // keystone half-angle
const KEY_R_IN = 0.94;
const KEY_R_OUT = 2.06; // keystone top at y = 4.16
const N_SIDE = 5; // voussoirs per side
const GAP = 0.016; // mortar joint width
const HOLE_R = 0.11; // socket radius
const CAVITY = 0.07; // socket depth
const CORE_Z = FRONT - 0.03; // mortar core half-depth: joints read as mortar ~3 cm back

// Pillar courses [y0, y1, socket?]. Socket courses are one full-width block; others split in two, joints staggered.
const COURSES = [
	[0.32, 0.56, false],
	[0.56, 0.8, false],
	[0.8, 1.04, false],
	[1.04, 1.4, true],
	[1.4, 1.6, false],
	[1.6, 1.95, true]
];
// Ring voussoirs holding sockets (index from the springing, 0..N_SIDE-1) -> centre angles 24.75 deg and 57.75 deg.
const RING_SOCKETS = [1, 3];
const RING_MID = (R_IN + R_OUT) / 2;

// deterministic random, so the arch looks the same every load
function rng(seed) {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = s;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

// ---- procedural textures
function periodicNoise(size, rand) {
	// fBm of tileable value noise, values ~0..1
	const out = new Float32Array(size * size);
	let amp = 0.5;
	let total = 0;
	for (const period of [4, 8, 16, 32, 64, 128]) {
		const lat = new Float32Array(period * period).map(() => rand());
		const cell = size / period;
		for (let y = 0; y < size; y++) {
			const gy = y / cell;
			const y0 = Math.floor(gy) % period;
			const y1 = (y0 + 1) % period;
			let fy = gy - Math.floor(gy);
			fy = fy * fy * (3 - 2 * fy);
			for (let x = 0; x < size; x++) {
				const gx = x / cell;
				const x0 = Math.floor(gx) % period;
				const x1 = (x0 + 1) % period;
				let fx = gx - Math.floor(gx);
				fx = fx * fx * (3 - 2 * fx);
				const a = lat[y0 * period + x0] + (lat[y0 * period + x1] - lat[y0 * period + x0]) * fx;
				const b = lat[y1 * period + x0] + (lat[y1 * period + x1] - lat[y1 * period + x0]) * fx;
				out[y * size + x] += (a + (b - a) * fy) * amp;
			}
		}
		total += amp;
		amp *= 0.55;
	}
	for (let i = 0; i < out.length; i++) out[i] /= total;
	return out;
}

function stoneTextures(size) {
	const rand = rng(7);
	const n = periodicNoise(size, rand);
	const n2 = periodicNoise(size, rand);
	const make = () => {
		const c = document.createElement('canvas');
		c.width = c.height = size;
		return c;
	};
	const colCanvas = make();
	const roughCanvas = make();
	const cctx = colCanvas.getContext('2d');
	const rctx = roughCanvas.getContext('2d');
	const col = cctx.createImageData(size, size);
	const rough = rctx.createImageData(size, size);
	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			const i = y * size + x;
			const v = n[i];
			// faint sandstone bedding (horizontal, wobbled by the second noise; period divides the tile)
			const bed = Math.sin(((y + n2[i] * 40) / size) * Math.PI * 2 * 6) * 0.5 + 0.5;
			let l = 0.88 + (v - 0.5) * 0.34 + bed * 0.04;
			// rare darker pores / lichen spots
			if (n2[i] > 0.7) l -= (n2[i] - 0.7) * 0.35;
			const j = i * 4;
			col.data[j] = Math.min(255, 255 * l * 1.0);
			col.data[j + 1] = Math.min(255, 255 * l * 0.97);
			col.data[j + 2] = Math.min(255, 255 * l * 0.92);
			col.data[j + 3] = 255;
			const r = 0.78 + (1 - v) * 0.22;
			rough.data[j] = rough.data[j + 1] = rough.data[j + 2] = 255 * Math.min(1, r);
			rough.data[j + 3] = 255;
		}
	}
	cctx.putImageData(col, 0, 0);
	rctx.putImageData(rough, 0, 0);
	// speckle: grains of quartz and dark mineral
	for (let k = 0; k < size * size * 0.02; k++) {
		const x = rand() * size;
		const y = rand() * size;
		const light = rand() < 0.5;
		cctx.fillStyle = light ? 'rgba(255,250,235,0.35)' : 'rgba(70,55,42,0.16)';
		const s = rand() < 0.9 ? 1 : 2;
		cctx.fillRect(x, y, s, s);
	}
	const map = new CanvasTexture(colCanvas);
	map.colorSpace = SRGBColorSpace;
	const roughMap = new CanvasTexture(roughCanvas);
	for (const t of [map, roughMap]) {
		t.wrapS = t.wrapT = RepeatWrapping;
		t.repeat.set(0.9, 0.9);
		t.anisotropy = 4;
	}
	return { map, roughMap };
}

// small sky-ish cube map so metal and gems have something to reflect
function envCube() {
	const faces = [];
	const S = 64;
	const r = rng(11);
	for (let f = 0; f < 6; f++) {
		const c = document.createElement('canvas');
		c.width = c.height = S;
		const ctx = c.getContext('2d');
		if (f === 2) {
			ctx.fillStyle = '#f4f1ea';
			ctx.fillRect(0, 0, S, S);
		} else if (f === 3) {
			ctx.fillStyle = '#3d4a26';
			ctx.fillRect(0, 0, S, S);
		} else {
			const g = ctx.createLinearGradient(0, 0, 0, S);
			g.addColorStop(0, '#c9dcf0');
			g.addColorStop(0.45, '#ffe2b8');
			g.addColorStop(0.52, '#ffd9a0');
			g.addColorStop(0.56, '#6f7f45');
			g.addColorStop(1, '#2f3a1e');
			ctx.fillStyle = g;
			ctx.fillRect(0, 0, S, S);
			for (let k = 0; k < 3; k++) {
				ctx.fillStyle = 'rgba(255,255,255,0.9)';
				ctx.beginPath();
				ctx.arc(r() * S, r() * S * 0.45, 2 + r() * 3, 0, Math.PI * 2);
				ctx.fill();
			}
		}
		faces.push(c);
	}
	const cube = new CubeTexture(faces);
	cube.colorSpace = SRGBColorSpace;
	cube.needsUpdate = true;
	return cube;
}

function glintTexture() {
	const S = 64;
	const c = document.createElement('canvas');
	c.width = c.height = S;
	const ctx = c.getContext('2d');
	const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
	g.addColorStop(0, 'rgba(255,255,255,1)');
	g.addColorStop(0.12, 'rgba(255,250,230,0.8)');
	g.addColorStop(0.35, 'rgba(255,240,210,0.12)');
	g.addColorStop(1, 'rgba(255,240,210,0)');
	ctx.fillStyle = g;
	ctx.fillRect(0, 0, S, S);
	// four-point star
	ctx.globalCompositeOperation = 'lighter';
	for (const [w, h] of [
		[S, 2],
		[2, S]
	]) {
		const lg =
			w > h
				? ctx.createLinearGradient(0, 0, S, 0)
				: ctx.createLinearGradient(0, 0, 0, S);
		lg.addColorStop(0, 'rgba(255,255,255,0)');
		lg.addColorStop(0.5, 'rgba(255,255,255,0.9)');
		lg.addColorStop(1, 'rgba(255,255,255,0)');
		ctx.fillStyle = lg;
		ctx.fillRect((S - w) / 2, (S - h) / 2, w, h);
	}
	return new CanvasTexture(c);
}

// ---- geometry helpers
function roundedRect(shape, x0, y0, x1, y1, r) {
	shape.moveTo(x0 + r, y0);
	shape.lineTo(x1 - r, y0);
	shape.quadraticCurveTo(x1, y0, x1, y0 + r);
	shape.lineTo(x1, y1 - r);
	shape.quadraticCurveTo(x1, y1, x1 - r, y1);
	shape.lineTo(x0 + r, y1);
	shape.quadraticCurveTo(x0, y1, x0, y1 - r);
	shape.lineTo(x0, y0 + r);
	shape.quadraticCurveTo(x0, y0, x0 + r, y0);
	return shape;
}

export function createArchway({ quality = 'high' } = {}) {
	const high = quality !== 'low';
	const BT = 0.02; // bevel thickness (along z)
	const BS = 0.018; // bevel size (in the face plane)
	const extrudeOpts = (depth) => ({
		depth,
		bevelEnabled: true,
		bevelThickness: BT,
		bevelSize: BS,
		bevelSegments: high ? 3 : 1,
		curveSegments: high ? 10 : 5
	});
	const rand = rng(1234);
	const jitter = (a) => (rand() * 2 - 1) * a;

	const group = new Group();
	group.name = 'archway';
	const disposables = [];
	const track = (x) => (disposables.push(x), x);

	const stoneParts = [];
	const coreParts = [];
	const cavityParts = [];
	const bezelParts = [];
	/** @type {Vector3[]} */
	const sockets = [];

	const moss = new Color('#4f5e2c');
	const soot = new Color('#8a7660');
	const tmp = new Color();

	// Give one block's geometry vertex colours (its tint, plus moss/darkening low down) and a random UV offset.
	function finishBlock(geo, tint) {
		geo = geo.index ? geo.toNonIndexed() : geo;
		const pos = geo.attributes.position;
		const colors = new Float32Array(pos.count * 3);
		for (let i = 0; i < pos.count; i++) {
			const x = pos.getX(i);
			const y = pos.getY(i);
			const z = pos.getZ(i);
			tmp.copy(tint);
			// weathering: darker and greener towards the ground, patchy
			const patch = 0.5 + 0.5 * Math.sin(x * 7.3 + z * 5.1) * Math.sin(y * 3.7 + x * 2.3);
			const low = Math.max(0, 1 - y / 0.8);
			tmp.lerp(moss, Math.min(0.75, low * low * (0.45 + 0.6 * patch)));
			const grime = Math.max(0, 1 - y / 1.4) * 0.3;
			tmp.lerp(soot, grime);
			colors[i * 3] = tmp.r;
			colors[i * 3 + 1] = tmp.g;
			colors[i * 3 + 2] = tmp.b;
		}
		geo.setAttribute('color', new BufferAttribute(colors, 3));
		const uv = geo.attributes.uv;
		const ou = rand() * 4;
		const ov = rand() * 4;
		for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + ou, uv.getY(i) + ov);
		return geo;
	}

	const SAND = ['#e8c79c', '#dcb98f', '#ecd3ad', '#d6b089', '#e4c196', '#d2b493', '#eacaa0', '#e0bc8b'];
	function randomTint(lighten = 0) {
		const c = new Color(SAND[Math.floor(rand() * SAND.length)]);
		c.offsetHSL(jitter(0.015), jitter(0.05), jitter(0.06) + lighten);
		return c;
	}

	// Add a socket in the block whose front face is at z = FRONT: cavity liner + floor, back plug, bezel.
	function addSocket(cx, cy) {
		sockets.push(new Vector3(cx, cy, FRONT));
		const seg = high ? 32 : 16;
		const liner = new CylinderGeometry(HOLE_R - 0.002, HOLE_R - 0.002, CAVITY + 0.02, seg, 1, true);
		liner.rotateX(Math.PI / 2);
		liner.translate(cx, cy, FRONT - CAVITY / 2 - 0.01);
		const floor = new CircleGeometry(HOLE_R, seg);
		floor.translate(cx, cy, FRONT - CAVITY);
		cavityParts.push(liner.toNonIndexed(), floor.toNonIndexed());
		liner.dispose();
		floor.dispose();
		// stone plug fills the through-hole behind the floor
		const plugLen = D - CAVITY - 0.012;
		const plug = new CylinderGeometry(HOLE_R + 0.004, HOLE_R + 0.004, plugLen, seg, 1, false);
		plug.rotateX(Math.PI / 2);
		plug.translate(cx, cy, -FRONT + 0.012 + plugLen / 2 - 0.001);
		stoneParts.push(finishBlock(plug, new Color('#c2ad8c')));
		plug.dispose();
		const ring = new TorusGeometry(HOLE_R + 0.012, 0.013, high ? 8 : 5, seg);
		ring.translate(cx, cy, FRONT + 0.004);
		bezelParts.push(ring.toNonIndexed());
		ring.dispose();
	}

	// A rectangular block in the face plane, extruded through z0..z1, optional socket hole.
	function rectBlock(x0, y0, x1, y1, z0, z1, { hole = null, tint = randomTint() } = {}) {
		const shape = roundedRect(new Shape(), x0 + BS, y0 + BS, x1 - BS, y1 - BS, 0.015);
		if (hole) {
			const p = new Path();
			p.absarc(hole[0], hole[1], HOLE_R + BS, 0, Math.PI * 2, true);
			shape.holes.push(p);
		}
		const geo = new ExtrudeGeometry(shape, extrudeOpts(z1 - z0 - 2 * BT));
		geo.translate(0, 0, z0 + BT);
		stoneParts.push(finishBlock(geo, tint));
		geo.dispose();
	}

	// An annular-sector block of the ring (angles in radians, 0 = right springing, PI/2 = crown).
	function sectorBlock(r0, r1, a0, a1, z0, z1, { hole = null, tint = randomTint() } = {}) {
		const shape = new Shape();
		const ri = r0 + BS;
		const ro = r1 - BS;
		const off = (r) => (GAP / 2 + BS) / r;
		const steps = high ? 10 : 5;
		for (let k = 0; k <= steps; k++) {
			const a = a0 + off(ri) + ((a1 - off(ri) - (a0 + off(ri))) * k) / steps;
			const p = [Math.cos(a) * ri, SPRING + Math.sin(a) * ri];
			k === 0 ? shape.moveTo(p[0], p[1]) : shape.lineTo(p[0], p[1]);
		}
		for (let k = steps; k >= 0; k--) {
			const a = a0 + off(ro) + ((a1 - off(ro) - (a0 + off(ro))) * k) / steps;
			shape.lineTo(Math.cos(a) * ro, SPRING + Math.sin(a) * ro);
		}
		if (hole) {
			const p = new Path();
			p.absarc(hole[0], hole[1], HOLE_R + BS, 0, Math.PI * 2, true);
			shape.holes.push(p);
		}
		const geo = new ExtrudeGeometry(shape, extrudeOpts(z1 - z0 - 2 * BT));
		geo.translate(0, 0, z0 + BT);
		stoneParts.push(finishBlock(geo, tint));
		geo.dispose();
	}

	// the mortar core gets holes where the socket cavities pass through it
	function holesFor(shape, keep) {
		for (const q of sockets.filter(keep)) {
			const p = new Path();
			p.absarc(q.x, q.y, HOLE_R + 0.01, 0, Math.PI * 2, true);
			shape.holes.push(p);
		}
	}

	// ---- pillars (mirror for left/right)
	for (const side of [1, -1]) {
		const X = (a, b) => (side > 0 ? [a, b] : [-b, -a]);
		const cx = (side * (PIER_IN + PIER_OUT)) / 2;
		// two-tier plinth
		{
			const [a, b] = X(PIER_IN - 0.1, PIER_OUT + 0.1);
			rectBlock(a, 0, b, 0.15, -0.53, 0.53, { tint: randomTint(-0.04) });
			const [c, d] = X(PIER_IN - 0.05, PIER_OUT + 0.05);
			rectBlock(c, 0.15 + GAP / 2, d, 0.32, -0.49, 0.49, { tint: randomTint(-0.02) });
		}
		// shaft courses
		let flip = side > 0;
		for (const [y0, y1, sock] of COURSES) {
			const ya = y0 + GAP / 2;
			const yb = y1 - GAP / 2;
			const zj = () => (sock ? 0 : jitter(0.012));
			if (sock) {
				const cy = (y0 + y1) / 2;
				const [a, b] = X(PIER_IN, PIER_OUT);
				rectBlock(a, ya, b, yb, -FRONT, FRONT, { hole: [cx, cy] });
				addSocket(cx, cy);
			} else {
				// two blocks with a staggered vertical joint
				const split = PIER_IN + 0.8 * (flip ? 0.42 : 0.58) + jitter(0.03);
				flip = !flip;
				const z = zj();
				const [a, b] = X(PIER_IN, split - GAP / 2);
				rectBlock(a, ya, b, yb, -FRONT, FRONT + z);
				const z2 = zj();
				const [c, d] = X(split + GAP / 2, PIER_OUT);
				rectBlock(c, ya, d, yb, -FRONT, FRONT + z2);
			}
		}
		// capital: a thin chamfer course and a projecting impost slab
		{
			const [a, b] = X(PIER_IN - 0.03, PIER_OUT + 0.03);
			rectBlock(a, 1.95 + GAP / 2, b, 2.02, -0.46, 0.46, { tint: randomTint(0.02) });
			const [c, d] = X(PIER_IN - 0.08, PIER_OUT + 0.08);
			rectBlock(c, 2.02 + 0.006, d, SPRING - 0.004, -0.5, 0.5, { tint: randomTint(0.03) });
		}
		// mortar core behind the joints
		const [a, b] = X(PIER_IN + 0.006, PIER_OUT - 0.006);
		const coreShape = roundedRect(new Shape(), a, 0.1, b, SPRING + 0.05, 0.01);
		holesFor(coreShape, (s) => s.y < SPRING && Math.sign(s.x) === side);
		const core = new ExtrudeGeometry(coreShape, {
			depth: 2 * CORE_Z,
			bevelEnabled: false
		});
		core.translate(0, 0, -CORE_Z);
		coreParts.push(core);
	}

	// ---- arch ring
	const sideSpan = (Math.PI / 2 - KEY_HALF) / N_SIDE;
	for (const side of [1, -1]) {
		for (let k = 0; k < N_SIDE; k++) {
			// right side: angles from 0 upwards; left side mirrored from PI downwards
			const a0r = k * sideSpan;
			const a1r = (k + 1) * sideSpan;
			const [a0, a1] = side > 0 ? [a0r, a1r] : [Math.PI - a1r, Math.PI - a0r];
			const sock = RING_SOCKETS.includes(k);
			const rOut = R_OUT + 0.012;
			let hole = null;
			if (sock) {
				const am = (a0 + a1) / 2;
				hole = [Math.cos(am) * RING_MID, SPRING + Math.sin(am) * RING_MID];
			}
			const z = sock ? 0 : jitter(0.012);
			sectorBlock(R_IN, rOut, a0, a1, -FRONT, FRONT + z, { hole });
			if (hole) addSocket(hole[0], hole[1]);
		}
	}
	// keystone: larger, a touch proud and paler
	sectorBlock(KEY_R_IN, KEY_R_OUT, Math.PI / 2 - KEY_HALF, Math.PI / 2 + KEY_HALF, -FRONT - 0.04, FRONT + 0.04, {
		tint: randomTint(0.04)
	});
	{
		const s = new Shape();
		const steps = 24;
		for (let k = 0; k <= steps; k++) {
			const a = (Math.PI * k) / steps;
			const p = [Math.cos(a) * (R_IN + 0.006), SPRING + Math.sin(a) * (R_IN + 0.006)];
			k === 0 ? s.moveTo(p[0], p[1]) : s.lineTo(p[0], p[1]);
		}
		for (let k = steps; k >= 0; k--) {
			const a = (Math.PI * k) / steps;
			s.lineTo(Math.cos(a) * (R_OUT + 0.009), SPRING + Math.sin(a) * (R_OUT + 0.009));
		}
		holesFor(s, (q) => q.y > SPRING);
		const ringCore = new ExtrudeGeometry(s, { depth: 2 * CORE_Z, bevelEnabled: false, curveSegments: 12 });
		ringCore.translate(0, 0, -CORE_Z);
		coreParts.push(ringCore);
	}

	// ---- materials and merged meshes
	const textures = high ? stoneTextures(256) : stoneTextures(128);
	track(textures.map);
	track(textures.roughMap);
	const env = track(envCube());

	const stoneMat = track(
		new MeshStandardMaterial({
			color: 0xffffff,
			vertexColors: true,
			map: textures.map,
			roughness: 0.95,
			metalness: 0,
			...(high ? { roughnessMap: textures.roughMap, bumpMap: textures.roughMap, bumpScale: 1.2 } : {})
		})
	);
	const coreMat = track(new MeshStandardMaterial({ color: '#8b7d69', roughness: 1 }));
	const cavityMat = track(new MeshStandardMaterial({ color: '#17120e', roughness: 1, side: DoubleSide }));
	const bezelMat = track(
		new MeshStandardMaterial({ color: '#c79a4a', metalness: 1, roughness: 0.32, envMap: env, envMapIntensity: 1.1 })
	);

	function addMerged(parts, mat, name) {
		const norm = parts.map((g) => {
			const n = g.index ? g.toNonIndexed() : g;
			// mergeGeometries needs matching attributes
			for (const key of Object.keys(n.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(key)) n.deleteAttribute(key);
			return n;
		});
		const merged = track(mergeGeometries(norm, false));
		for (const g of parts) g.dispose();
		for (const g of norm) g.dispose();
		const mesh = new Mesh(merged, mat);
		mesh.name = name;
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		group.add(mesh);
		return mesh;
	}
	// cores have no colour attribute; the stone parts all do
	addMerged(stoneParts, stoneMat, 'stone');
	addMerged(
		coreParts.map((g) => {
			g.deleteAttribute('uv');
			return g;
		}),
		coreMat,
		'mortar'
	);
	addMerged(
		cavityParts.map((g) => {
			g.deleteAttribute('uv');
			return g;
		}),
		cavityMat,
		'sockets'
	);
	addMerged(
		bezelParts.map((g) => {
			g.deleteAttribute('uv');
			return g;
		}),
		bezelMat,
		'bezels'
	);

	// ---- gems
	const GEM_R = 0.094;
	const gemGeo = track(
		(() => {
			// brilliant-ish cut: pavilion to a culet, thin girdle, crown to a table
			const prof = [
				new Vector2(0, -0.062),
				new Vector2(GEM_R * 0.55, -0.035),
				new Vector2(GEM_R, -0.004),
				new Vector2(GEM_R, 0.004),
				new Vector2(GEM_R * 0.8, 0.018),
				new Vector2(GEM_R * 0.56, 0.03),
				new Vector2(0, 0.03)
			];
			const g = new LatheGeometry(prof, high ? 10 : 8);
			g.rotateX(Math.PI / 2); // lathe axis (y) -> +z, table facing out
			const n = g.toNonIndexed();
			g.dispose();
			n.computeVertexNormals();
			return n;
		})()
	);
	const GEM_Z = FRONT + 0.004; // girdle just behind the bezel, table ~3 cm proud
	const gemMeshes = [];
	const gemMats = [];
	const phases = sockets.map((_, i) => i * 1.37 + 0.4);
	for (let i = 0; i < sockets.length; i++) {
		const mat = high
			? new MeshPhysicalMaterial({
					color: 0xffffff,
					roughness: 0.06,
					metalness: 0.0,
					clearcoat: 1,
					clearcoatRoughness: 0.04,
					specularIntensity: 1,
					ior: 2.0,
					envMap: env,
					envMapIntensity: 1.4,
					emissive: 0x000000,
					emissiveIntensity: 0.3,
					flatShading: true
				})
			: new MeshStandardMaterial({
					color: 0xffffff,
					roughness: 0.15,
					metalness: 0.1,
					envMap: env,
					envMapIntensity: 1.2,
					emissive: 0x000000,
					emissiveIntensity: 0.3,
					flatShading: true
				});
		track(mat);
		gemMats.push(mat);
		const m = new Mesh(gemGeo, mat);
		m.position.set(sockets[i].x, sockets[i].y, GEM_Z);
		m.rotation.z = (i * Math.PI) / 7;
		m.castShadow = true;
		m.receiveShadow = false;
		m.visible = false;
		m.name = `gem-${i}`;
		group.add(m);
		gemMeshes.push(m);
	}

	// glints: one Points layer, one sprite per gem, brightness driven through vertex colours
	let glints = null;
	let glintColors = null;
	if (high) {
		const gpos = new Float32Array(sockets.length * 3);
		sockets.forEach((s, i) => {
			gpos[i * 3] = s.x - 0.028;
			gpos[i * 3 + 1] = s.y + 0.03;
			gpos[i * 3 + 2] = GEM_Z + 0.04;
		});
		const gg = track(new BufferGeometry());
		gg.setAttribute('position', new Float32BufferAttribute(gpos, 3));
		glintColors = new Float32Array(sockets.length * 3);
		gg.setAttribute('color', new BufferAttribute(glintColors, 3));
		const gm = track(
			new PointsMaterial({
				size: 0.3,
				map: track(glintTexture()),
				vertexColors: true,
				transparent: true,
				depthWrite: false,
				blending: AdditiveBlending,
				sizeAttenuation: true
			})
		);
		glints = new Points(gg, gm);
		glints.name = 'glints';
		glints.renderOrder = 2;
		group.add(glints);
	}

	const gemColors = new Array(sockets.length).fill(null);
	const base = new Color();

	function setGems(colors = []) {
		for (let i = 0; i < sockets.length; i++) {
			const c = colors[i] ?? null;
			gemColors[i] = c;
			const m = gemMeshes[i];
			if (c == null) {
				m.visible = false;
				continue;
			}
			base.set(c);
			gemMats[i].color.copy(base);
			gemMats[i].emissive.copy(base);
			m.visible = true;
		}
		update(lastTime);
	}

	let lastTime = 0;
	function update(time = 0) {
		lastTime = time;
		for (let i = 0; i < sockets.length; i++) {
			const ph = phases[i];
			// slow, small emissive breathing
			gemMats[i].emissiveIntensity = 0.28 + 0.1 * Math.sin(time * 0.9 + ph);
			if (glintColors) {
				const s = Math.max(0, Math.sin(time * 0.55 + ph * 2.1));
				const b = gemColors[i] == null ? 0 : Math.pow(s, 14) * 0.9;
				glintColors[i * 3] = glintColors[i * 3 + 1] = glintColors[i * 3 + 2] = b;
			}
		}
		if (glints) glints.geometry.attributes.color.needsUpdate = true;
	}
	update(0);

	function dispose() {
		group.removeFromParent();
		for (const d of disposables) d.dispose?.();
		disposables.length = 0;
	}

	return { group, sockets, setGems, update, dispose };
}
