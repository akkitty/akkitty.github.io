// Colours for the placeholder art. Text colours are dark enough for 4.5:1 contrast on PAPER.

export const PAPER = '#f3ecdf';
export const INK = '#2a241d';

/** Meeple fills (art) and their text colours (speech). */
export const MEEPLE = {
	blue: { fill: '#3f7fd9', text: '#1c4f9c' },
	green: { fill: '#3e9a55', text: '#1f6a34' },
	red: { fill: '#d4473b', text: '#a8231a' }
};

export const SKIN = '#f0c9a0';

/** Lighten (amt > 0) or darken (amt < 0) a #rrggbb colour. amt from -1 to 1. */
export function shade(hex, amt) {
	const n = parseInt(hex.slice(1), 16);
	const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) =>
		Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)
	);
	return '#' + ch.map((c) => c.toString(16).padStart(2, '0')).join('');
}
