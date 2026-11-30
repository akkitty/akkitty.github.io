# Section 4 archway: shared brief (three agents build this in parallel)

## The picture (the user's request, elaborated by Claude)
A beautiful 3D stone archway on a grassy field, with a beautiful sky and rolling hills. The arch has
**8 inset gem slots**. It begins centred on screen, then (on scroll) shifts and turns to a 3/4 angle while
the camera zooms away from it, making space for the section's two charts.

Look: storybook / stylised, not photoreal; it must sit next to the site's scrapbook paper style.
- Light: late-afternoon golden hour. Sun low behind-left, warm key light, cool sky fill, soft shadows.
- Sky: clear gradient from soft blue overhead to a warm peach-gold horizon, a soft sun glow, a few large
  soft painterly clouds drifting very slowly.
- Hills: 3-4 layers of rolling green hills, each layer paler and bluer with distance (aerial perspective).
- Field: lush meadow grass, gently swaying, a few small flowers; grass short near the arch's feet.
- Arch: a medieval gateway of weathered warm-grey sandstone blocks with mortar gaps: two pillars of
  stacked blocks with a plinth and a capital, a semicircular ring of wedge-shaped voussoirs, a larger
  keystone. Per-block colour and size variation, slight bevels, some moss/darkening at the base.
- 8 gem sockets set into the arch's front face (symmetric, 4 per side): recessed, with a thin metal
  bezel; empty sockets read as dark recesses. Gems are added later (games turn into gems), so sockets
  must accept gems via `setGems`.

## Units and layout (shared world)
- 1 unit = 1 metre. Ground plane at y = 0. The arch stands at the origin, centred on x = 0, its front face
  facing +z (towards the starting camera). Overall about 4.4 high, 3.6 wide, 0.9 deep; the opening about
  2.0 wide, 3.0 high.
- Keep the ground within radius 4 of the origin flat and grass there short (<= 0.25), so the arch's feet
  read clearly. Hills start beyond z = -12 and around the sides; scenery must still look good when the
  camera ends rotated 3/4 (camera around 35 degrees off-axis to the right) and pulled back to ~16 units.

## Quality levels
`quality: 'high' | 'low'`. low = phones / weak GPUs: no shadows, ~1/4 the grass, fewer clouds, simpler
materials. Both must look good. Keep draw calls low (instancing, merged geometry).

## Contracts (Three.js 0.187.0, ES modules, `import { ... } from 'three'`; addons from 'three/addons/...')
### src/lib/gateway/archway.js (agent: archway)
export function createArchway({ quality }) -> {
  group,            // THREE.Group; base at y=0, centred, facing +z; meshes castShadow/receiveShadow = true
  sockets,          // array of 8 THREE.Vector3 in group-local space (socket centres on the front face)
  setGems(colors),  // array of 8 (CSS colour string | null); null = empty socket. Gems: faceted, glinting
  update(time),     // seconds; subtle gem sparkle only (no motion of stone)
  dispose()
}
### src/lib/gateway/environment.js (agent: environment)
export function createEnvironment(scene, { quality, renderer }) -> {
  update(time, reduced),  // seconds; grass sway and cloud drift; when reduced is true, hold still
  sun,                     // the THREE.DirectionalLight (environment adds all lights, sky, fog, ground)
  dispose()
}
The environment owns: sky, sun disc/glow, clouds, fog, hills, ground, grass, flowers, all lights.
It configures sun shadows (camera bounds covering radius ~6 around the origin) when quality is 'high'.
### src/lib/gateway/scene.js + Archway.svelte + Gateway.svelte (agent: scene)
Renderer, camera, render loop, GSAP ScrollTrigger choreography, lazy loading, the Svelte wiring.

## Rules for all three
- Work only in your own files (listed per agent). Never edit another agent's files. If you need a change in
  another part, put it in your report.
- No new npm packages except what is already installed (three 0.187.0, gsap 3.15.1).
- Procedural textures (canvas or shader) only: no downloaded image assets.
- `prefers-reduced-motion`: no sway, drift or sparkle motion; the scene renders still.
- Do NOT commit. Do NOT run `npm run build` (the scene agent does it once at the end). One dev server is
  already running at http://localhost:5199 (do not start another; memory is tight).
- Browser checks: chrome-devtools MCP tools (load with ToolSearch). Use `new_page` with your own
  `isolatedContext` name (other agents share the browser). After every navigation call `select_page` with
  `bringToFront: true` (background tabs pause requestAnimationFrame). Screenshots at deviceScaleFactor 1.
  Check 360x740 (mobile, touch) and 1280x800.
- Known gotcha: src/app.css sets `svg, img { max-width: 100% }` and `canvas` too; give canvases explicit
  `max-width: none` or full-size containers.
- Public repo: no personal details or local paths in files.
