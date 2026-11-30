import { useEffect } from 'react';
import { startSmoothScroll, ScrollTrigger } from './lib/smooth.js';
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
