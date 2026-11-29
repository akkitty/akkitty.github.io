// Placeholder art for the story, drawn in code. Each piece will be replaced by the author's own
// photos and drawings. To swap one, either:
//   - pass `src` (an image URL, e.g. a file in static/art/) to the component: it then renders an
//     <img> at the same size and position instead of the drawing, or
//   - replace the component's markup, keeping its props, so nothing that uses it has to change.
// Images with transparent backgrounds (PNG/WebP) work best. Keep the anchor points in mind:
// Meeple feet at the bottom centre (ARM_POINT for the hands), Hand fingertips at TIP.
//
// The ripped-paper look: mount <ScrapDefs /> once, then SVG art uses filter="url(#scrap-torn)" and
// HTML uses clip-path: tornClip(seed). Both live in torn.js.

export { default as Meeple } from './Meeple.svelte';
export { default as Hand } from './Hand.svelte';
export { default as Shelf } from './Shelf.svelte';
export { default as GameBox } from './GameBox.svelte';
export { default as Table } from './Table.svelte';
export { default as SpeechBubble } from './SpeechBubble.svelte';
export { default as ThoughtBubble } from './ThoughtBubble.svelte';
export { default as ScrapDefs } from './ScrapDefs.svelte';
export { TORN_FILTER, TORN_FILTER_THIN, tornClip } from './torn.js';
export * from './color.js';
