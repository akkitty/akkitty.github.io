// The two "gems" named in the last intro box, Parks and Courtisans: the user's own lid photos
// (public/images/shelf, the `front` file in shelf-boxes.json), standing on the box's top edge at their
// real sizes (box_cm) on one scale, with a glint across each now and then.
import { memo } from 'react';

const BASE = import.meta.env.BASE_URL;
const GEMS = ['parks', 'courtisans']; // in the order the copy names them

function Gems({ shelf }) {
	if (!shelf) return null;
	const bySlug = new Map(shelf.map((b) => [b.slug, b]));
	const gems = GEMS.map((s) => bySlug.get(s)).filter((b) => b?.box_cm && b.front);
	return (
		<ul className="intro-gems" aria-label="The gems named in the text">
			{gems.map((g, i) => (
				<li
					key={g.slug}
					className="ig-gem"
					style={{ width: `calc(var(--cm) * ${g.box_cm.w})`, height: `calc(var(--cm) * ${g.box_cm.h})`, '--i': i }}
				>
					<img src={BASE + g.front.src} alt={`${g.name} box`} width={g.front.w} height={g.front.h} loading="lazy" decoding="async" />
					<span className="ig-glint" aria-hidden="true" />
				</li>
			))}
		</ul>
	);
}

export default memo(Gems);
