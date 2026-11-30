// Lays the user's collection out face-out on shelves. Box sizes are only known for some games, so every
// box is drawn at the same height (width from its picture's aspect): no size is claimed. Picks the
// number of shelves that draws the boxes biggest in W x H pixels.

const GAP = 0.07; // space between neighbouring boxes, in box heights

const rowWidth = (row) => row.reduce((a, i) => a + i.aspect, 0) + GAP * (row.length - 1);

function splitRows(items, k) {
	const target = rowWidth(items) / k;
	const rows = [[]];
	let acc = 0;
	for (const it of items) {
		const row = rows[rows.length - 1];
		const next = acc + (row.length ? GAP : 0) + it.aspect;
		if (row.length && rows.length < k && next - target > it.aspect / 2) {
			rows.push([it]);
			acc = it.aspect;
		} else {
			row.push(it);
			acc = next;
		}
	}
	return rows;
}

/** items: [{ aspect, ... }] → positioned items, planks, size */
export function shelfLayout(items, W, H, { plank = 6, rowGap = 10, maxRows = 9, maxH = 150 } = {}) {
	let best = null;
	for (let k = 1; k <= Math.min(maxRows, items.length); k++) {
		const rows = splitRows(items, k);
		const maxW = Math.max(...rows.map(rowWidth));
		const h = Math.min(maxH, W / maxW, (H - rows.length * (plank + rowGap)) / rows.length);
		if (h > 0 && (!best || h > best.h + 0.5)) best = { h, rows, maxW };
	}
	if (!best) return { items: [], planks: [], width: 0, height: 0 };
	const { h, rows, maxW } = best;
	const out = [];
	const planks = [];
	let y = 0;
	rows.forEach((row, ri) => {
		// each shelf's boxes centred on it
		let x = ((maxW - rowWidth(row)) * h) / 2;
		row.forEach((it) => {
			const w = it.aspect * h;
			out.push({ ...it, x, y, w, h, row: ri });
			x += w + GAP * h;
		});
		planks.push({ x: -4, y: y + h, w: maxW * h + 8 });
		y += h + plank + rowGap;
	});
	return { items: out, planks, width: maxW * h, height: y - rowGap };
}
