import { useEffect } from 'react';
import { startSmoothScroll } from './lib/smooth.js';
import { StoryProvider } from './lib/story.jsx';
import Intro from './sections/Intro.jsx';
import Reddit from './sections/Reddit.jsx';
import Gateway from './sections/Gateway.jsx';
import Chosen from './sections/Chosen.jsx';

export default function App() {
	useEffect(() => startSmoothScroll(), []);
	return (
		<StoryProvider>
			<a className="skip-link" href="#reddit">Skip to the findings</a>
			<main>
				<Intro />
				<Reddit />
				<Gateway />
				<Chosen />
			</main>
		</StoryProvider>
	);
}
