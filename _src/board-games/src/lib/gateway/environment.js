// The archway's world (section 4): golden-hour sky, painterly clouds, rolling hills, a meadow of swaying
// grass with a few flowers, fog for aerial perspective, and all the lights. Procedural only (canvas and
// shader), no image assets. Contract in BRIEF.md:
//
// createEnvironment(scene, { quality, renderer }) -> { update(time, reduced), sun, dispose() }

import {
	BackSide,
	BufferAttribute,
	BufferGeometry,
	CanvasTexture,
	Color,
	DirectionalLight,
	DoubleSide,
	FogExp2,
	Group,
	HemisphereLight,
	InstancedMesh,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	MeshLambertMaterial,
	Object3D,
	PCFShadowMap,
	PlaneGeometry,
	ShaderMaterial,
	SphereGeometry,
	SRGBColorSpace,
	Vector3
} from 'three';

// ---------------------------------------------------------------------------------------------------
// Palette and light (sRGB hex). The archway agent can read these for consistent stone.
export const PALETTE = {
	zenith: '#5e93d0',
	upper: '#a3cdec',
	haze: '#fbdfb6',
	horizon: '#f7cf9f', // also the fog colour
	sunGlow: '#ffc27a',
	sunCore: '#fff3d6',
	sunLight: '#ffd7a0',
	hemiSky: '#cfe0f5',
	hemiGround: '#6f7f3c',
	fill: '#e4ecf8'
};

// Direction TOWARDS the sun: low (about 20 degrees up), behind the arch and to the left (about 42 degrees
// left of -z). Shadows fall forward-right, towards the cameras.
export const SUN_DIR = new Vector3(-0.62, 0.36, -0.7).normalize();

const SKY_RADIUS = 250; // follows the camera; camera.far must be >= ~300
const GRASS_RADIUS = 26;
const FLAT_RADIUS = 4.5; // ground is exactly flat inside this

// ---------------------------------------------------------------------------------------------------
// Small deterministic noise helpers (so the scene is the same on every load).
function mulberry32(seed) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function hash2(x, y) {
	const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
	return s - Math.floor(s);
}

function vnoise(x, y) {
	const ix = Math.floor(x);
	const iy = Math.floor(y);
	const fx = x - ix;
	const fy = y - iy;
	const ux = fx * fx * (3 - 2 * fx);
	const uy = fy * fy * (3 - 2 * fy);
	const a = hash2(ix, iy);
	const b = hash2(ix + 1, iy);
	const c = hash2(ix, iy + 1);
	const d = hash2(ix + 1, iy + 1);
	return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x, y) {
	return vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 5.2, y * 2.1 + 1.3) * 0.3 + vnoise(x * 4.3 + 9.1, y * 4.3 + 7.7) * 0.15;
}

const smoothstep = (a, b, x) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

/** Ground height: exactly 0 near the arch, gentle swells further out. */
export function groundHeight(x, z) {
	const r = Math.hypot(x, z);
	const k = smoothstep(FLAT_RADIUS, 22, r);
	if (k === 0) return 0;
	return k * ((fbm(x * 0.045 + 3.1, z * 0.045 - 1.7) - 0.45) * 2.6 + smoothstep(20, 120, r) * 1.5);
}

const lin = (hex) => new Color(hex); // Color() converts sRGB hex to the working (linear) space

// ---------------------------------------------------------------------------------------------------
// Sky dome: gradient + sun glow, tone mapped like everything else so the horizon meets the fog exactly.
function makeSky() {
	const material = new ShaderMaterial({
		uniforms: {
			uZenith: { value: lin(PALETTE.zenith) },
			uUpper: { value: lin(PALETTE.upper) },
			uHaze: { value: lin(PALETTE.haze) },
			uHorizon: { value: lin(PALETTE.horizon) },
			uGlow: { value: lin(PALETTE.sunGlow) },
			uCore: { value: lin(PALETTE.sunCore) },
			uSunDir: { value: SUN_DIR.clone() }
		},
		vertexShader: /* glsl */ `
			varying vec3 vDir;
			void main() {
				vDir = normalize(position);
				vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
				gl_Position = p.xyww; // always at the far plane
			}`,
		fragmentShader: /* glsl */ `
			uniform vec3 uZenith, uUpper, uHaze, uHorizon, uGlow, uCore, uSunDir;
			varying vec3 vDir;
			#include <common>
			void main() {
				vec3 d = normalize(vDir);
				float h = max(d.y, 0.0);
				vec3 col = mix(uHorizon, uHaze, smoothstep(0.0, 0.07, h));
				col = mix(col, uUpper, smoothstep(0.03, 0.24, h));
				col = mix(col, uZenith, smoothstep(0.3, 1.0, h));
				// warm haze band hugging the horizon, stronger on the sun side
				float s = max(dot(d, uSunDir), 0.0);
				float sideXZ = max(dot(normalize(d.xz + 1e-5), normalize(uSunDir.xz)), 0.0);
				col = mix(col, uHorizon * vec3(1.03, 0.98, 0.94), (1.0 - smoothstep(0.0, 0.16, h)) * (0.35 + 0.4 * sideXZ));
				// sun: wide warm glow, tighter halo, soft disc
				col += uGlow * (pow(s, 12.0) * 0.22 + pow(s, 64.0) * 0.6);
				col = mix(col, uCore * 1.6, smoothstep(0.9985, 0.9995, s));
				// below the horizon: the fog colour
				col = mix(col, uHorizon, smoothstep(0.0, -0.04, d.y));
				gl_FragColor = vec4(col, 1.0);
				#include <tonemapping_fragment>
				#include <colorspace_fragment>
				// dither against banding in the long gradient
				gl_FragColor.rgb += (rand(gl_FragCoord.xy) - 0.5) / 160.0;
			}`,
		side: BackSide,
		depthWrite: false,
		fog: false
	});
	const mesh = new Mesh(new SphereGeometry(SKY_RADIUS, 48, 24), material);
	mesh.renderOrder = -2;
	mesh.frustumCulled = false;
	mesh.onBeforeRender = (_r, _s, camera) => mesh.position.copy(camera.position);
	return mesh;
}

// ---------------------------------------------------------------------------------------------------
// Clouds: canvas-painted soft billboards, far away, facing the centre, slowly turning around it.
function cloudTexture(seed) {
	const W = 512;
	const H = 256;
	const rnd = mulberry32(seed);
	const mask = document.createElement('canvas');
	mask.width = W;
	mask.height = H;
	const m = mask.getContext('2d');
	// a flat-ish base and a few billowing tops
	const blobs = [];
	const n = 7 + Math.floor(rnd() * 5);
	for (let i = 0; i < n; i++) {
		const x = W * (0.16 + 0.68 * rnd());
		const center = 1 - Math.abs(x / W - 0.5) * 2;
		const r = H * (0.14 + 0.2 * rnd() * (0.5 + center));
		const y = H * 0.66 - r * (0.35 + 0.5 * rnd()) * center;
		blobs.push([x, y, r]);
	}
	for (let i = 0; i < 10; i++) blobs.push([W * (0.12 + 0.76 * rnd()), H * (0.64 + 0.06 * rnd()), H * (0.08 + 0.06 * rnd())]);
	for (const [x, y, r] of blobs) {
		const g = m.createRadialGradient(x, y, 0, x, y, r);
		g.addColorStop(0, 'rgba(255,255,255,1)');
		g.addColorStop(0.6, 'rgba(255,255,255,0.8)');
		g.addColorStop(1, 'rgba(255,255,255,0)');
		m.fillStyle = g;
		m.beginPath();
		m.arc(x, y, r, 0, Math.PI * 2);
		m.fill();
	}
	// soften the flat base
	m.globalCompositeOperation = 'destination-out';
	const base = m.createLinearGradient(0, H * 0.66, 0, H * 0.82);
	base.addColorStop(0, 'rgba(0,0,0,0)');
	base.addColorStop(1, 'rgba(0,0,0,1)');
	m.fillStyle = base;
	m.fillRect(0, H * 0.66, W, H * 0.34);

	const out = document.createElement('canvas');
	out.width = W;
	out.height = H;
	const c = out.getContext('2d');
	const shade = c.createLinearGradient(0, H * 0.2, 0, H * 0.75);
	shade.addColorStop(0, '#fffaf0');
	shade.addColorStop(0.45, '#fbe9d8');
	shade.addColorStop(1, '#dcdce6');
	c.fillStyle = shade;
	c.fillRect(0, 0, W, H);
	// painterly dabs of light and lilac shadow
	for (let i = 0; i < 70; i++) {
		const x = W * rnd();
		const y = H * (0.2 + 0.55 * rnd());
		const r = 8 + 26 * rnd();
		c.fillStyle = y < H * 0.45 ? 'rgba(255,248,232,0.25)' : 'rgba(200,198,215,0.12)';
		c.beginPath();
		c.ellipse(x, y, r * 1.6, r, 0, 0, Math.PI * 2);
		c.fill();
	}
	c.globalCompositeOperation = 'destination-in';
	c.drawImage(mask, 0, 0);
	const tex = new CanvasTexture(out);
	tex.colorSpace = SRGBColorSpace;
	return tex;
}

function makeClouds(count) {
	const group = new Group();
	const textures = [cloudTexture(11), cloudTexture(29), cloudTexture(53)];
	const materials = textures.map(
		(map) => new MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, opacity: 0.95 })
	);
	const geometry = new PlaneGeometry(1, 0.5);
	const rnd = mulberry32(7);
	// spread around the sky, biased towards the views (-z and the left)
	const angles = [-0.35, 0.35, 0.95, -0.95, 1.6, 2.4, -1.7, 3.1, -2.6];
	for (let i = 0; i < count; i++) {
		const mesh = new Mesh(geometry, materials[i % materials.length].clone());
		const a = angles[i % angles.length] + (rnd() - 0.5) * 0.3;
		const dist = 170 + rnd() * 40;
		const y = 28 + rnd() * 45 + (i % 2) * 12;
		const w = 70 + rnd() * 60;
		mesh.position.set(-Math.sin(a) * dist, y, -Math.cos(a) * dist);
		mesh.scale.set(w * (rnd() < 0.5 ? -1 : 1), w, 1);
		mesh.lookAt(0, y * 0.6, 0);
		mesh.renderOrder = -1;
		mesh.frustumCulled = false;
		group.add(mesh);
	}
	// clouds near the sun catch its light: brighter and warmer, so they never read as grey smudges
	const warm = lin('#ffe2b0');
	const white = new Color(1, 1, 1);
	const p = new Vector3();
	const tint = () => {
		for (const mesh of group.children) {
			mesh.getWorldPosition(p).normalize();
			const k = Math.pow(Math.max(0, p.dot(SUN_DIR)), 8);
			mesh.material.color.copy(white).lerp(warm, k).multiplyScalar(1 + 0.9 * k);
		}
	};
	group.updateMatrixWorld(true);
	tint();
	return { group, textures, materials, geometry, tint };
}

// ---------------------------------------------------------------------------------------------------
// Hills: concentric rings with a rounded cross-section and a rolling ridge line; colours baked into
// vertices (backlit faces cool, warm rim of sun on the crests). One merged mesh, one draw call.
const HILL_LAYERS = [
	{ R: 30, depth: 16, base: 2.2, amp: 3.2, color: '#5f8f3c', mist: 0.12, seed: 1 },
	{ R: 46, depth: 22, base: 3.4, amp: 4.6, color: '#79a456', mist: 0.28, seed: 2 },
	{ R: 70, depth: 30, base: 5.2, amp: 6.0, color: '#86ad90', mist: 0.45, seed: 3 },
	{ R: 118, depth: 50, base: 7.5, amp: 9, color: '#98b6cc', mist: 0.6, seed: 4 }
];

function makeHills(segments) {
	const rows = 14;
	const verts = [];
	const colors = [];
	const index = [];
	const sunXZ = new Vector3(SUN_DIR.x, 0, SUN_DIR.z).normalize();
	const warm = lin('#ffd08a');
	const mist = lin('#f4dcc0');
	const tmp = new Color();
	let offset = 0;
	for (const L of HILL_LAYERS) {
		const rnd = mulberry32(L.seed * 97);
		const waves = [2, 3, 5, 7, 11, 17].map((k, i) => ({
			k,
			p: rnd() * Math.PI * 2,
			a: [1, 0.8, 0.55, 0.4, 0.25, 0.12][i] * (0.6 + rnd() * 0.8)
		}));
		const base = lin(L.color);
		const shadowTint = lin('#4d6f5e');
		for (let i = 0; i <= segments; i++) {
			const th = (i / segments) * Math.PI * 2;
			let h = 0;
			let w = 0;
			for (const q of waves) {
				h += Math.sin(q.k * th + q.p) * q.a;
				w += Math.cos((q.k + 1) * th + q.p * 2.1) * q.a; // integer multiples: seamless at 2pi
			}
			const height = Math.max(0.6, L.base + L.amp * (0.5 + 0.28 * h));
			const rOff = w * L.depth * 0.12;
			const dx = Math.sin(th);
			const dz = Math.cos(th);
			const facing = -(dx * sunXZ.x + dz * sunXZ.z); // >0: this part of the ring lies towards the sun
			for (let j = 0; j <= rows; j++) {
				const v = j / rows;
				// asymmetric rounded profile: gentle front slope, crest at ~45 percent
				const t = v < 0.45 ? v / 0.45 : 1 - (v - 0.45) / 0.55;
				const prof = Math.pow(Math.sin((t * Math.PI) / 2), 1.4);
				const r = L.R - L.depth * 0.5 + v * L.depth + rOff;
				const y = -1.2 + (height + 1.2) * prof;
				verts.push(-dx * r, y, -dz * r);
				// colour: darker cool foot, light crest, warm rim on crests towards the sun
				const up = prof;
				tmp.copy(shadowTint).lerp(base, 0.55 + 0.45 * up);
				tmp.multiplyScalar(0.8 + 0.3 * up);
				const rim = Math.pow(up, 6) * (0.12 + 0.35 * Math.max(0, -facing));
				tmp.lerp(warm, rim);
				tmp.lerp(mist, L.mist * Math.pow(1 - up, 1.5)); // valley mist: aerial perspective, baked
				colors.push(tmp.r, tmp.g, tmp.b);
			}
		}
		for (let i = 0; i < segments; i++) {
			for (let j = 0; j < rows; j++) {
				const a = offset + i * (rows + 1) + j;
				const b = a + rows + 1;
				index.push(a, b, a + 1, b, b + 1, a + 1);
			}
		}
		offset += (segments + 1) * (rows + 1);
	}
	const g = new BufferGeometry();
	g.setAttribute('position', new BufferAttribute(new Float32Array(verts), 3));
	g.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
	g.setIndex(index);
	const material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, fog: false });
	return new Mesh(g, material);
}

// ---------------------------------------------------------------------------------------------------
// Meadow ground: polar grid (dense near the arch), vertex-coloured with soft patches.
const GROUND_A = lin('#679639');
const GROUND_B = lin('#86a843');
const GROUND_C = lin('#5a8834');
const GROUND_NEAR = lin('#7f8f45');

function groundColor(x, z, out) {
	const n = fbm(x * 0.12, z * 0.12);
	const n2 = vnoise(x * 0.5 + 40, z * 0.5 - 13);
	out.copy(GROUND_C).lerp(GROUND_A, smoothstep(0.25, 0.55, n)).lerp(GROUND_B, smoothstep(0.55, 0.8, n) * 0.8);
	out.multiplyScalar(0.92 + 0.16 * n2);
	const r = Math.hypot(x, z);
	out.lerp(GROUND_NEAR, (1 - smoothstep(1.2, 3.4, r)) * 0.45); // trodden, sunnier patch at the arch
	return out;
}

function makeGround(receiveShadow) {
	const rings = 60;
	const seg = 128;
	const R = 220;
	const verts = [0, 0, 0];
	const colors = [];
	const c = new Color();
	groundColor(0, 0, c);
	colors.push(c.r, c.g, c.b);
	for (let i = 1; i <= rings; i++) {
		const r = R * Math.pow(i / rings, 2.2);
		for (let j = 0; j < seg; j++) {
			const a = (j / seg) * Math.PI * 2;
			const x = Math.cos(a) * r;
			const z = Math.sin(a) * r;
			verts.push(x, groundHeight(x, z), z);
			groundColor(x, z, c);
			colors.push(c.r, c.g, c.b);
		}
	}
	const index = [];
	for (let j = 0; j < seg; j++) index.push(0, 1 + ((j + 1) % seg), 1 + j);
	for (let i = 1; i < rings; i++) {
		const a0 = 1 + (i - 1) * seg;
		const b0 = 1 + i * seg;
		for (let j = 0; j < seg; j++) {
			const j1 = (j + 1) % seg;
			index.push(a0 + j, a0 + j1, b0 + j, a0 + j1, b0 + j1, b0 + j);
		}
	}
	const g = new BufferGeometry();
	g.setAttribute('position', new BufferAttribute(new Float32Array(verts), 3));
	g.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
	g.setIndex(index);
	g.computeVertexNormals();
	const mesh = new Mesh(g, new MeshLambertMaterial({ vertexColors: true }));
	mesh.receiveShadow = receiveShadow;
	return mesh;
}

// ---------------------------------------------------------------------------------------------------
// Grass: one InstancedMesh of tufts (3 tapered, curved blades each). Normals point up so the grass
// shades like the ground; colour runs from a dark root to a sunlit tip. Sway in the vertex shader.
function makeTuftGeometry() {
	const blades = [
		{ yaw: 0, lean: 0.16, h: 1, w: 0.045 },
		{ yaw: 2.1, lean: 0.24, h: 0.82, w: 0.04 },
		{ yaw: 4.2, lean: 0.2, h: 0.68, w: 0.042 }
	];
	const SEG = 4;
	const pos = [];
	const col = [];
	const nor = [];
	const index = [];
	const root = lin('#3d6a2a');
	const mid = lin('#5f9334');
	const tip = lin('#c9d77a');
	const c = new Color();
	let base = 0;
	for (const b of blades) {
		const cy = Math.cos(b.yaw);
		const sy = Math.sin(b.yaw);
		const ox = Math.cos(b.yaw + 1.3) * 0.03;
		const oz = Math.sin(b.yaw + 1.3) * 0.03;
		for (let s = 0; s <= SEG; s++) {
			const t = s / SEG;
			const y = t * b.h;
			const bend = b.lean * t * t * b.h; // curves outward towards the tip
			const halfW = s === SEG ? 0 : b.w * 0.5 * (1 - t * 0.85);
			for (const side of s === SEG ? [0] : [-1, 1]) {
				// width runs across the blade, lean goes along its facing direction
				const lx = side * halfW;
				pos.push(ox + lx * cy + bend * -sy, y, oz + lx * -sy + bend * -cy);
				nor.push(0, 1, 0);
				if (t < 0.5) c.copy(root).lerp(mid, t / 0.5);
				else c.copy(mid).lerp(tip, (t - 0.5) / 0.5);
				col.push(c.r, c.g, c.b);
			}
		}
		for (let s = 0; s < SEG - 1; s++) {
			const a = base + s * 2;
			index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
		}
		const a = base + (SEG - 1) * 2;
		index.push(a, a + 1, a + 2);
		base += SEG * 2 + 1;
	}
	const g = new BufferGeometry();
	g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
	g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
	g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
	g.setIndex(index);
	return g;
}

// Shared sway: displaces the world-space position after the instance transform. Height factor comes
// from the local y (0 at the root). uSwayScale converts local y to "how far up the plant".
function addSway(material, uniforms, swayScale) {
	material.onBeforeCompile = (shader) => {
		shader.uniforms.uTime = uniforms.uTime;
		shader.uniforms.uSwayScale = { value: swayScale };
		shader.vertexShader = shader.vertexShader
			.replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uSwayScale;')
			.replace(
				'#include <project_vertex>',
				/* glsl */ `
				vec4 mvPosition = vec4( transformed, 1.0 );
				#ifdef USE_INSTANCING
					mvPosition = instanceMatrix * mvPosition;
				#endif
				{
					float hh = clamp(position.y * uSwayScale, 0.0, 1.0);
					hh *= hh;
					vec2 ip = mvPosition.xz;
					float gust = 0.55 + 0.45 * sin(uTime * 0.45 - ip.x * 0.11 - ip.y * 0.05);
					float w = sin(uTime * 1.55 + ip.x * 0.45 + ip.y * 0.31) * 0.6
						+ sin(uTime * 2.7 + ip.x * 1.3 - ip.y * 0.9) * 0.22;
					vec2 disp = vec2(0.94, 0.34) * (0.35 + w) * gust * 0.16 * hh;
					mvPosition.xz += disp;
					mvPosition.y -= dot(disp, disp) * 1.2;
				}
				mvPosition = modelViewMatrix * mvPosition;
				gl_Position = projectionMatrix * mvPosition;`
			);
		// double-sided, but never flip the (up-facing) normal: backs shade like fronts
		shader.fragmentShader = shader.fragmentShader.replace(
			'#include <normal_fragment_begin>',
			'#include <normal_fragment_begin>\nnormal = normalize( vNormal );'
		);
	};
	material.customProgramCacheKey = () => 'gateway-sway-' + swayScale;
}

function makeGrass(count, uniforms, receiveShadow, fat = 1) {
	const geometry = makeTuftGeometry();
	const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
	addSway(material, uniforms, 1);
	const mesh = new InstancedMesh(geometry, material, count);
	const rnd = mulberry32(1234);
	const m = new Matrix4();
	const o = new Object3D();
	const c = new Color();
	const tintA = lin('#ffffff');
	const tintB = lin('#e3e79a'); // dry, golden blades
	const tintC = lin('#9fc48a'); // cool, fresh blades
	for (let i = 0; i < count; i++) {
		// density falls with radius; skewed towards the cameras (+z, +x) where the foreground is
		let x, z, r;
		for (;;) {
			r = GRASS_RADIUS * Math.pow(rnd(), 0.78);
			const a = rnd() * Math.PI * 2;
			x = Math.cos(a) * r;
			z = Math.sin(a) * r;
			const toward = (z * 0.8 + x * 0.45) / Math.max(r, 0.001); // +1: towards the cameras
			if (rnd() < 0.55 + 0.45 * toward || r < 6) break;
		}
		const near = smoothstep(3.2, 6, r); // short grass at the arch's feet
		const edge = 1 - smoothstep(GRASS_RADIUS - 6, GRASS_RADIUS, r);
		const patch = 0.75 + 0.5 * fbm(x * 0.18 + 7, z * 0.18 - 3);
		const h = (0.11 + 0.08 * rnd() + near * (0.2 + 0.25 * rnd()) * patch) * (0.35 + 0.65 * edge);
		const wide = fat * (1 + Math.max(0, r - 7) / 8); // far tufts are fatter so the field reads full
		o.position.set(x, groundHeight(x, z), z);
		o.rotation.set(0, rnd() * Math.PI * 2, 0);
		o.scale.set(wide * (0.8 + 0.5 * rnd()), h, wide * (0.8 + 0.5 * rnd()));
		o.updateMatrix();
		m.copy(o.matrix);
		mesh.setMatrixAt(i, m);
		const k = rnd();
		c.copy(tintA).lerp(k < 0.5 ? tintB : tintC, Math.abs(k - 0.5) * 1.4 * (0.6 + 0.4 * fbm(x * 0.3, z * 0.3)));
		c.multiplyScalar(0.88 + 0.22 * rnd());
		mesh.setColorAt(i, c);
	}
	mesh.instanceMatrix.needsUpdate = true;
	if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
	mesh.receiveShadow = receiveShadow;
	mesh.frustumCulled = false; // instances spread far beyond the base geometry's bounds
	return mesh;
}

// ---------------------------------------------------------------------------------------------------
// Flowers: a small five-petal head on a thin stem, instanced, scattered in loose drifts.
function makeFlowerGeometry() {
	const pos = [];
	const col = [];
	const nor = [];
	const index = [];
	const petal = new Color(1, 1, 1);
	const eye = lin('#ffcf3a');
	const stem = lin('#5f8f3a');
	const H = 1; // head height (instance scaled)
	// stem: a thin vertical quad pair
	const sw = 0.012;
	for (const [x, z] of [
		[-sw, 0],
		[sw, 0],
		[0, -sw],
		[0, sw]
	]) {
		pos.push(x, 0, z, x, H, z);
		nor.push(0, 1, 0, 0, 1, 0);
		col.push(stem.r, stem.g, stem.b, stem.r, stem.g, stem.b);
	}
	index.push(0, 1, 2, 1, 3, 2, 4, 5, 6, 5, 7, 6);
	// head: centre + ring of 10 points (petal tips and notches), tilted slightly up-forward
	const tilt = 0.35;
	const head = pos.length / 3;
	pos.push(0, H + 0.01, 0);
	nor.push(0, 1, 0);
	col.push(eye.r, eye.g, eye.b);
	const N = 15;
	for (let i = 0; i < N; i++) {
		const a = (i / N) * Math.PI * 2;
		const lobe = 0.55 + 0.45 * Math.pow(Math.abs(Math.cos((a * 5) / 2)), 0.7);
		const r = 0.085 * lobe;
		const x = Math.cos(a) * r;
		const zf = Math.sin(a) * r;
		pos.push(x, H + zf * Math.sin(tilt), zf * Math.cos(tilt));
		nor.push(0, 1, 0);
		const k = r / 0.085;
		const cc = eye.clone().lerp(petal, Math.min(1, k * 1.4));
		col.push(cc.r, cc.g, cc.b);
	}
	for (let i = 0; i < N; i++) index.push(head, head + 1 + i, head + 1 + ((i + 1) % N));
	const g = new BufferGeometry();
	g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
	g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
	g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
	g.setIndex(index);
	return g;
}

function makeFlowers(count, uniforms, receiveShadow) {
	const geometry = makeFlowerGeometry();
	const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
	addSway(material, uniforms, 1);
	const mesh = new InstancedMesh(geometry, material, count);
	const rnd = mulberry32(99);
	const o = new Object3D();
	const c = new Color();
	const hues = ['#ffffff', '#fff1a8', '#ffb3c7', '#c9b6ff', '#ffd27a', '#ffffff'].map(lin);
	let placed = 0;
	let guard = 0;
	while (placed < count && guard++ < count * 40) {
		const r = 3.4 + (GRASS_RADIUS - 6) * Math.pow(rnd(), 0.9);
		const a = rnd() * Math.PI * 2;
		const x = Math.cos(a) * r;
		const z = Math.sin(a) * r;
		// drifts: only where a low-frequency noise is high
		if (fbm(x * 0.16 + 21, z * 0.16 - 8) < 0.54 + rnd() * 0.12) continue;
		const s = 0.2 + 0.16 * rnd();
		o.position.set(x, groundHeight(x, z), z);
		o.rotation.set(0, rnd() * Math.PI * 2, 0);
		const near = smoothstep(3.2, 6, r);
		o.scale.set(1 + r / 14, s * (0.6 + 0.4 * near) + 0.08 * near, 1 + r / 14);
		o.updateMatrix();
		mesh.setMatrixAt(placed, o.matrix);
		c.copy(hues[Math.floor(rnd() * hues.length)]);
		mesh.setColorAt(placed, c);
		placed++;
	}
	mesh.count = placed;
	mesh.instanceMatrix.needsUpdate = true;
	if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
	mesh.receiveShadow = receiveShadow;
	mesh.frustumCulled = false;
	return mesh;
}

// ---------------------------------------------------------------------------------------------------
/**
 * @param {import('three').Scene} scene
 * @param {{ quality?: 'high' | 'low', renderer?: import('three').WebGLRenderer }} options
 */
export function createEnvironment(scene, { quality = 'high', renderer } = {}) {
	const high = quality !== 'low';
	const root = new Group();
	root.name = 'environment';
	scene.add(root);

	const previousFog = scene.fog;
	const fog = new FogExp2(lin(PALETTE.horizon), 0.0048);
	scene.fog = fog;

	const uniforms = { uTime: { value: 0 } };

	// Lights: cool sky fill, warm low sun (the key, from behind-left), and a soft cool fill from the
	// camera side so the arch's front face (+z, in the sun's shade) is not lost in silhouette.
	const hemi = new HemisphereLight(lin(PALETTE.hemiSky), lin(PALETTE.hemiGround), 1.5);
	root.add(hemi);

	const sun = new DirectionalLight(lin(PALETTE.sunLight), 3.2);
	sun.name = 'sun';
	sun.position.copy(SUN_DIR).multiplyScalar(30);
	sun.target.position.set(0, 0, 0);
	root.add(sun, sun.target);

	const fill = new DirectionalLight(lin(PALETTE.fill), 1.25);
	fill.position.set(6, 5, 14);
	root.add(fill);

	if (high) {
		sun.castShadow = true;
		sun.shadow.mapSize.set(2048, 2048);
		const cam = sun.shadow.camera;
		cam.left = -8;
		cam.right = 8;
		cam.top = 8;
		cam.bottom = -8;
		cam.near = 10;
		cam.far = 52;
		cam.updateProjectionMatrix();
		sun.shadow.bias = -0.0005;
		sun.shadow.normalBias = 0.02;
		sun.shadow.radius = 4;
		if (renderer) {
			renderer.shadowMap.enabled = true;
			renderer.shadowMap.type = PCFShadowMap; // PCFSoftShadowMap is removed in r18x (warns)
		}
	}

	const sky = makeSky();
	root.add(sky);

	const clouds = makeClouds(high ? 8 : 5);
	root.add(clouds.group);

	const hills = makeHills(high ? 360 : 200);
	root.add(hills);

	const ground = makeGround(high);
	root.add(ground);

	const grass = makeGrass(high ? 40000 : 10000, uniforms, high, high ? 1 : 1.45);
	root.add(grass);

	const flowers = makeFlowers(high ? 650 : 260, uniforms, high);
	root.add(flowers);

	let t = 0;
	return {
		sun,
		update(time, reduced) {
			if (reduced) return; // hold still, wherever we are
			t = time;
			uniforms.uTime.value = t;
			clouds.group.rotation.y = t * 0.0035;
			clouds.group.updateMatrixWorld(true);
			clouds.tint();
		},
		dispose() {
			scene.remove(root);
			if (scene.fog === fog) scene.fog = previousFog ?? null;
			root.traverse((obj) => {
				if (obj.geometry) obj.geometry.dispose();
				if (obj.material) {
					for (const mat of Array.isArray(obj.material) ? obj.material : [obj.material]) mat.dispose();
				}
				if (obj.isInstancedMesh) obj.dispose();
			});
			for (const tex of clouds.textures) tex.dispose();
			for (const mat of clouds.materials) mat.dispose();
			sun.shadow.map?.dispose();
		}
	};
}
