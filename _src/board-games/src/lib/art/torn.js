// Ripped-paper edges, two ways:
//
// 1. SVG art: wrap the drawing in <g filter={TORN_FILTER}> and mount <ScrapDefs /> once on the page.
//    The filter grows the shape, roughens the outline and puts a white paper border and a soft shadow
//    behind it, so the piece looks cut out and pasted.
// 2. HTML (speech bubbles, notes): style="clip-path: {tornClip(seed)}" gives a jagged paper outline.

export const TORN_FILTER = 'url(#scrap-torn)';
export const TORN_FILTER_THIN = 'url(#scrap-torn-thin)';

/** Small deterministic random generator, so the same seed always tears the same way. */
function rng(seed) {
	let s = (seed * 9301 + 49297) % 233280 || 1;
	return () => {
		s = (s * 9301 + 49297) % 233280;
		return s / 233280;
	};
}

/**
 * A CSS polygon() with jagged edges, in percentages.
 * @param {number} seed   any number; different seeds give different tears
 * @param {number} jag    how deep the tears go, in % of the box (default 1.6)
 * @param {number} steps  points per side (default 18)
 */
export function tornClip(seed = 1, jag = 1.6, steps = 18) {
	const r = rng(seed);
	const pts = [];
	const j = () => (r() * jag).toFixed(2);
	for (let i = 0; i <= steps; i++) pts.push(`${((i / steps) * 100).toFixed(2)}% ${j()}%`);
	for (let i = 1; i <= steps; i++) pts.push(`${100 - +j()}% ${((i / steps) * 100).toFixed(2)}%`);
	for (let i = steps - 1; i >= 0; i--) pts.push(`${((i / steps) * 100).toFixed(2)}% ${100 - +j()}%`);
	for (let i = steps - 1; i > 0; i--) pts.push(`${j()}% ${((i / steps) * 100).toFixed(2)}%`);
	return `polygon(${pts.join(',')})`;
}
