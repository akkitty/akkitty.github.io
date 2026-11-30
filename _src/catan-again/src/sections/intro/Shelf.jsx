// The user's shelf: all 39 games of their collection face out (see collection.js for the pictures).
// mode 'all' (step 1): every box lit. mode 'played' (step 2): only the played ones stay lit and get the
// sketch's yellow under them; the rest step back.
import { memo, useMemo } from 'react';
import { shelfLayout } from './shelfLayout.js';

const BASE = import.meta.env.BASE_URL;

function Shelf({ boxes, W, H, mode }) {
	const L = useMemo(() => (boxes && W > 40 && H > 40 ? shelfLayout(boxes, W, H) : null), [boxes, W, H]);
	if (!L) return null;
	const ox = Math.max(0, (W - L.width) / 2);
	const oy = Math.max(0, (H - L.height) / 2);
	return (
		<div className={`is-shelf is-mode-${mode}`} style={{ width: W, height: H }}>
			{L.planks.map((p, i) => (
				<span key={i} className="is-plank" style={{ transform: `translate(${ox + p.x}px, ${oy + p.y}px)`, width: p.w, '--rise': `${i * 50}ms` }} />
			))}
			{L.items.map((b) => {
				// the entrance runs along each shelf, shelves a beat apart; the gaps shrink as it goes
				const along = (b.x + b.w / 2) / Math.max(1, L.width);
				const cls = ['is-box', `is-k-${b.kind}`];
				if (b.played) cls.push('is-played');
				if (b.name === 'Catan') cls.push('is-catan');
				return (
					<span
						key={b.id}
						className={cls.join(' ')}
						style={{
							width: b.w,
							height: b.h,
							transform: `translate(${(ox + b.x).toFixed(1)}px, ${(oy + b.y).toFixed(1)}px)`,
							'--rise': `${Math.round(b.row * 70 + 260 * along ** 0.8)}ms`,
							'--lit': `${Math.round(240 * along ** 0.8 + b.row * 40)}ms`
						}}
					>
						{b.kind === 'drawn' ? (
							<span className="is-drawn" style={{ fontSize: Math.max(7, Math.min(13, b.h * 0.12, b.w * 0.15)) }}>
								{b.name}
							</span>
						) : (
							<img src={BASE + b.src} alt="" width={Math.round(b.w)} height={Math.round(b.h)} loading="lazy" decoding="async" draggable="false" />
						)}
					</span>
				);
			})}
		</div>
	);
}

export default memo(Shelf);
