import { useEffect } from 'react';
import { startSmoothScroll, ScrollTrigger, gsap } from './lib/smooth.js';
import { StoryProvider } from './lib/story.jsx';
import { startPager } from './lib/pager.js';
import Pager from './components/Pager.jsx';
import Intro from './sections/Intro.jsx';
import Reddit from './sections/Reddit.jsx';
import Gateway from './sections/Gateway.jsx';
import Chosen from './sections/Chosen.jsx';
import Flowchart from './sections/Flowchart.jsx';

export default function App() {
	useEffect(() => startSmoothScroll(), []);
	useEffect(() => startPager(), []);
	// Chapters change height as their data and images load: re-measure every ScrollTrigger when the page's
	// height settles (debounced), so step and arrival triggers fire at the right place.
	useEffect(() => {
		let t;
		const ro = new ResizeObserver(() => {
			clearTimeout(t);
			t = setTimeout(() => ScrollTrigger.refresh(), 150);
		});
		ro.observe(document.body);
		return () => {
			clearTimeout(t);
			ro.disconnect();
		};
	}, []);
	// The label plates (chapter headings on their flat colour, Chapter.css .plate) are laid down as they arrive:
	// the plate wipes on from the left, like a label being stuck down. Once per plate. Reduced motion: no wipe,
	// the plates are simply there. Without the script they are there too (the clip is only ever set here).
	useEffect(() => {
		const mm = gsap.matchMedia();
		mm.add('(prefers-reduced-motion: no-preference)', () => {
			const plates = gsap.utils.toArray('.plate');
			gsap.set(plates, { clipPath: 'inset(0% 100% 0% 0%)' });
			ScrollTrigger.batch(plates, {
				start: 'top 88%',
				once: true,
				onEnter: (els) =>
					gsap.to(els, {
						clipPath: 'inset(0% 0% 0% 0%)',
						duration: 0.75,
						ease: 'expo.out',
						stagger: 0.12,
						clearProps: 'clipPath'
					})
			});
		});
		return () => mm.revert();
	}, []);
	return (
		<StoryProvider>
			<a className="skip-link" href="#reddit">Skip to the findings</a>
			<main>
				<Intro />
				<Reddit />
				<Gateway />
				<Chosen />
				<Flowchart />
			</main>
			<Pager />
		</StoryProvider>
	);
}
