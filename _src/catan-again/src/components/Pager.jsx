// The click-through: Back / Next buttons fixed at the bottom right (pager.js). Next dims while a move
// runs; Back hides at the top of the page. Flat, square, one fill (taste); 44px targets (Vercel).
import { useEffect, useState } from 'react';
import { next, prev, moving, onPagerChange } from '../lib/pager.js';
import './Pager.css';

export default function Pager() {
	const [atTop, setAtTop] = useState(true);
	const [busy, setBusy] = useState(false);
	useEffect(() => {
		const onScroll = () => setAtTop(window.scrollY < 8);
		onScroll();
		window.addEventListener('scroll', onScroll, { passive: true });
		const off = onPagerChange(() => setBusy(moving()));
		return () => {
			window.removeEventListener('scroll', onScroll);
			off();
		};
	}, []);
	return (
		<nav className="pager" aria-label="Story steps">
			<button type="button" className="pager-btn" onClick={prev} disabled={atTop} aria-label="Previous step">
				<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
					<path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
				</svg>
			</button>
			<button type="button" className={`pager-btn is-next${busy ? ' is-busy' : ''}`} onClick={next} aria-label="Next step">
				<span>Continue</span>
				<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
					<path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
				</svg>
			</button>
		</nav>
	);
}
