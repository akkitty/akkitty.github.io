// The user's collection (public/data/collection.json) as shelf boxes: the user's own box photo where
// there is one (public/data/shelf-boxes.json), else the BGG box art in public/images/boxes, else a
// flat drawn box with the game's name.

// Pixel sizes of public/images/boxes/<bgg_id>.webp for the collection's games (measured 2026-11-30).
const ART = {
	13: [130, 160], 811: [158, 160], 822: [114, 160], 9220: [125, 160], 12942: [120, 160],
	14996: [160, 159], 30549: [117, 160], 54043: [115, 160], 98778: [160, 128], 132531: [160, 160],
	155362: [160, 160], 160477: [56, 160], 167791: [160, 159], 178900: [112, 160], 192291: [122, 160],
	199792: [160, 160], 230802: [160, 160], 232832: [111, 160], 266192: [160, 160], 266524: [160, 160],
	274960: [119, 160]
};

const norm = (s) => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]/g, '');

export function collectionBoxes(collection, shelf) {
	const photos = new Map(shelf.map((b) => [norm(b.name), b]));
	return collection.map((g) => {
		const photo = photos.get(norm(g.name));
		const base = { id: g.bgg_id, name: g.name, played: !!g.played };
		if (photo) return { ...base, kind: 'photo', src: photo.front.src, aspect: photo.front.aspect, slug: photo.slug };
		const art = ART[g.bgg_id];
		if (art) return { ...base, kind: 'art', src: `images/boxes/${g.bgg_id}.webp`, aspect: art[0] / art[1] };
		return { ...base, kind: 'drawn', aspect: 0.74 };
	});
}
