// The page's h1: "I don’t want to play Catan again." (TITLE in copy.js), on its sign plate, "Catan" in red.
// Entrance: each line rises out of its own mask (900 ms, strong ease-out), lines a little apart. The split
// waits for the serif to load (capped), so the lines rise in the real face instead of swapping mid-flight.
// "Catan" then shakes now and then, a short nervous burst every few seconds while the title is on
// screen. Reduced motion: the title fades in once and never shakes.
import { useLayoutEffect, useRef } from 'react';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';
import { CustomWiggle } from 'gsap/CustomWiggle';
import { gsap, reducedMotion, fontsReady } from '../../lib/smooth.js';
import { TITLE } from '../../copy.js';

gsap.registerPlugin(SplitText, CustomEase, CustomWiggle);
const EASE_OUT = CustomEase.create('introOut', '0.23,1,0.32,1'); // = --ease-out
CustomWiggle.create('introShake', { wiggles: 6, type: 'random' });

// line delays shrink as the title goes on (a wave, not a metronome)
const LINE_DELAY = [0, 0.1, 0.18, 0.24, 0.28, 0.31];

export default function Title({ onEntered }) {
	const ref = useRef(null);

	useLayoutEffect(() => {
		const h = ref.current;
		if (reducedMotion()) {
			const t = gsap.fromTo(h, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'none', onComplete: onEntered });
			return () => t.kill();
		}
		let entered = false;
		let split = null;
		let dead = false;
		gsap.set(h, { autoAlpha: 0 }); // hidden only while the font loads (at most 1.5 s)
		fontsReady().then(() => {
			if (dead) return;
			gsap.set(h, { autoAlpha: 1 });
			split = SplitText.create(h, {
				type: 'lines',
				mask: 'lines',
				linesClass: 'it-line',
				autoSplit: true,
				onSplit(self) {
					// on a resize re-split, the lines are simply there
					if (entered) return;
					return gsap.from(self.lines, {
						yPercent: 112,
						duration: 0.9,
						ease: EASE_OUT,
						delay: 0.1,
						stagger: (i) => LINE_DELAY[i] ?? 0.31 + i * 0.02,
						onComplete: () => {
							entered = true;
							onEntered?.();
						}
					});
				}
			});
		});

		// the shake: short random bursts, only while the title is on screen and the tab is visible
		let timer;
		let onScreen = true;
		const burst = () => {
			const word = h.querySelector('.it-catan');
			if (word && onScreen && !document.hidden && entered) {
				gsap.fromTo(
					word,
					{ x: 0, y: 0, rotation: 0 },
					{
						x: 2.5,
						y: -1.2,
						rotation: -1.6,
						duration: 0.42,
						ease: 'introShake',
						overwrite: true
					}
				);
			}
			timer = setTimeout(burst, 3800 + Math.random() * 4200);
		};
		timer = setTimeout(burst, 2300);
		const io = new IntersectionObserver(([e]) => (onScreen = e.isIntersecting));
		io.observe(h);

		return () => {
			clearTimeout(timer);
			io.disconnect();
			dead = true;
			gsap.killTweensOf(h.querySelectorAll('*'));
			split?.revert();
			gsap.set(h, { clearProps: 'opacity,visibility' });
		};
		// onEntered is a stable setter from the parent
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	return (
		<h1 ref={ref} className="it-title">
			{TITLE.before}
			<span className="it-catan" translate="no">
				{TITLE.catan}
			</span>
			{TITLE.after}
		</h1>
	);
}
