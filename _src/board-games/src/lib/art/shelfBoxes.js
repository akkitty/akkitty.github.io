// The user's box photos (static/images/shelf/, described in static/data/shelf-boxes.json) and
// their real sizes, for the opening's shelf.
// Look-ups take the shelf name (script.js GAMES spelling). src values are relative to the site
// root; wrap them in asset() from $app/paths. Front (lid) photos are shown as they are: No Thanks!
// and Race for the Galaxy have vertical titles, but the rest of their art (card numbers, logos)
// is upright and the photo shapes match the listed w x h, so they are not turned.

import data from '../../../static/data/shelf-boxes.json';

// The shelf list uses the user's spellings; the photo data uses the box names.
const ALIAS = { Carcassone: 'Carcassonne', 'Camel Up 2nd Edition': 'Camel Up' };

// Giza: no published size found. Estimate (Claude's), halved on the user's word ("giza is half the
// size it is right now"): was 30 x 24.4 x 5.9 cm (a 30 cm wide lid, its height from the lid photo's
// aspect 1.23, its depth from the side photo's aspect 5.07); now w and h x 0.5 and the depth x 0.56.
const ESTIMATES = { Giza: { w: 15, h: 12.2, d: 3.3 } };

const byName = new Map(data.map((d) => [d.name, d]));

export function boxEntry(name) {
	return byName.get(ALIAS[name] ?? name) ?? null;
}

/** The real box in cm ({ w, h, d }), and whether it is Claude's estimate. */
export function boxCm(name) {
	const e = boxEntry(name);
	if (!e) return null;
	if (e.box_cm) return { ...e.box_cm, estimate: false };
	const est = ESTIMATES[e.name];
	return est ? { ...est, estimate: true } : null;
}

/** The side photo's face in cm: { len, d } (its long edge and the box depth). */
export function sideCm(name) {
	const e = boxEntry(name);
	const cm = boxCm(name);
	if (!e || !cm) return null;
	const face = e.side.face;
	const len = /h x d/.test(face) ? cm.h : /w x d/.test(face) ? cm.w : Math.max(cm.w, cm.h);
	return { len, d: cm.d };
}

/**
 * How far to turn the side photo (deg, clockwise) so the spine reads naturally.
 * Portrait photos already read top to bottom (or, Terraforming Mars, have their title across the
 * foot), so they stand as they are. Landscape photos marked "upside down" turn -90 to stand
 * (title top to bottom) or 180 to lie flat; the others (Parks, Sky Team) lie flat as they are.
 */
export function sideRotation(name, upright) {
	const e = boxEntry(name);
	if (!e) return 0;
	const portrait = e.side.h > e.side.w;
	const upsideDown = /upside down/.test(e.side.text);
	if (upright) return portrait ? 0 : upsideDown ? -90 : 90;
	return portrait ? -90 : upsideDown ? 180 : 0;
}

export function frontSrc(name) {
	return boxEntry(name)?.front.src ?? null;
}
export function sideSrc(name) {
	return boxEntry(name)?.side.src ?? null;
}
