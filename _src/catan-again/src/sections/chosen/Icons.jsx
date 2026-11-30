// Flat drawn icons for the game details (the user's sketch: meeples, brains, clocks, a globe with meeples
// on it, a Reddit symbol and a BGG mark). Drawn here, no copied logos: the Reddit mark is a speech bubble
// and the BGG mark a hexagon, each with plain text beside it. All decorative (aria-hidden); the numbers
// next to them carry the meaning.

// A meeple, 24 x 24 (head, arms out, legs apart).
const MEEPLE =
	'M12 2.2a3.6 3.6 0 0 1 3.6 3.6c0 1-.4 1.9-1 2.5l5.6 1.8c1 .3 1.6 1.2 1.4 2.2-.2.9-1 1.4-1.9 1.3l-3.1-.4 3.1 7.4c.3.8-.3 1.6-1.1 1.6h-3.4L12 17.7 8.8 22.2H5.4c-.8 0-1.4-.8-1.1-1.6l3.1-7.4-3.1.4c-.9.1-1.7-.4-1.9-1.3-.2-1 .4-1.9 1.4-2.2l5.6-1.8c-.6-.6-1-1.5-1-2.5A3.6 3.6 0 0 1 12 2.2Z';

export function Meeple({ tone = 'on', size = 24, ...rest }) {
	return (
		<svg viewBox="0 0 24 24" width={size} height={size} className={`ic-meeple is-${tone}`} aria-hidden="true" {...rest}>
			<path d={MEEPLE} />
		</svg>
	);
}

/** Meeples 1..max: the playable range filled, below the minimum faint, the best count in red. */
export function Meeples({ min, max, best }) {
	return (
		<span className="ic-row" aria-hidden="true">
			{Array.from({ length: max }, (_, i) => {
				const n = i + 1;
				return <Meeple key={n} tone={n === best ? 'best' : n < min ? 'off' : 'on'} />;
			})}
		</span>
	);
}

// A brain seen from the side, 24 x 24: two lobes and a stem.
const BRAIN =
	'M9 3.2c1.3 0 2.4.7 3 1.7.6-1 1.7-1.7 3-1.7 1.9 0 3.4 1.5 3.4 3.4v.2c1.6.5 2.8 2 2.8 3.8 0 1-.4 2-1 2.7.6.7 1 1.6 1 2.6 0 2.2-1.8 4-4 4h-.6c-.5 1.5-1.9 2.6-3.6 2.6-.7 0-1.4-.2-2-.6-.6.4-1.3.6-2 .6-2.1 0-3.8-1.7-3.8-3.8v-.1C2.6 17.8 1.2 16.2 1.2 14.3c0-1 .4-2 1-2.7-.6-.7-1-1.7-1-2.7 0-1.9 1.3-3.4 3-3.8.3-1.7 1.7-2.9 3.4-2.9Z';
const BRAIN_FOLDS = 'M12 4.9v15.6M7.2 8.4c1.3.2 2.2 1 2.6 2.2M16.8 8.4c-1.3.2-2.2 1-2.6 2.2M6.4 14.6c1.2-.6 2.6-.5 3.6.4M17.6 14.6c-1.2-.6-2.6-.5-3.6.4';

/** One brain, filled to `fill` (0..1) from the left. */
function Brain({ fill, id }) {
	const w = Math.round(fill * 240) / 10;
	return (
		<svg viewBox="0 0 24 24" width="26" height="26" className="ic-brain" aria-hidden="true">
			<defs>
				<clipPath id={id}>
					<rect x="0" y="0" width={w} height="24" />
				</clipPath>
			</defs>
			<path d={BRAIN} className="ic-empty" />
			<path d={BRAIN} className="ic-full" clipPath={`url(#${id})`} />
			<path d={BRAIN_FOLDS} className="ic-folds" />
		</svg>
	);
}

/** Five brains filled for the weight (1-5, like a rating). */
export function Brains({ weight, uid }) {
	return (
		<span className="ic-row" aria-hidden="true">
			{[0, 1, 2, 3, 4].map((i) => (
				<Brain key={i} fill={Math.min(1, Math.max(0, weight - i))} id={`${uid}-b${i}`} />
			))}
		</span>
	);
}

/** One clock = half an hour; the face fills like a pie for part of one. */
function Clock({ fill }) {
	const a = fill * Math.PI * 2;
	const x = 12 + 9 * Math.sin(a);
	const y = 12 - 9 * Math.cos(a);
	const pie =
		fill >= 1
			? null
			: `M12 12 L12 3 A9 9 0 ${fill > 0.5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)} Z`;
	return (
		<svg viewBox="0 0 24 24" width="26" height="26" className="ic-clock" aria-hidden="true">
			<circle cx="12" cy="12" r="10.5" className="ic-empty" />
			{fill >= 1 ? <circle cx="12" cy="12" r="9" className="ic-full" /> : <path d={pie} className="ic-full" />}
			<path d="M12 6.5V12l3.6 2.2" className="ic-hands" />
		</svg>
	);
}

export function Clocks({ minutes }) {
	const n = minutes / 30;
	return (
		<span className="ic-row" aria-hidden="true">
			{Array.from({ length: Math.ceil(n) }, (_, i) => (
				<Clock key={i} fill={Math.min(1, n - i)} />
			))}
		</span>
	);
}

/** "Reddit symbol": a drawn speech bubble (not the trademark). */
export function RedditMark() {
	return (
		<svg viewBox="0 0 32 32" width="34" height="34" className="ic-mark" aria-hidden="true">
			<path d="M16 4C8.8 4 3 8.9 3 15c0 3.4 1.8 6.4 4.6 8.4L6.4 28.6l6.2-3.1c1.1.3 2.2.4 3.4.4 7.2 0 13-4.9 13-11S23.2 4 16 4Z" fill="var(--meeple-red)" />
			<circle cx="11.5" cy="15" r="1.9" fill="var(--card)" />
			<circle cx="20.5" cy="15" r="1.9" fill="var(--card)" />
		</svg>
	);
}

/** "BGG": a drawn hexagon mark (not the trademark). */
export function BggMark() {
	return (
		<svg viewBox="0 0 32 32" width="34" height="34" className="ic-mark" aria-hidden="true">
			<path d="M16 2.5 27.7 9.2v13.6L16 29.5 4.3 22.8V9.2Z" fill="var(--highlight)" />
			<path d="M16 9.5 21.6 12.7v6.6L16 22.5l-5.6-3.2v-6.6Z" fill="var(--ink)" />
		</svg>
	);
}

/** A globe with `count` meeples standing round its top (owners on a 1-10 scale). */
export function OwnersGlobe({ count }) {
	const meeples = Array.from({ length: 10 }, (_, i) => {
		const t = -80 + (i * 160) / 9; // degrees from straight up, left to right
		const r = (t * Math.PI) / 180;
		return { x: 40 + 27 * Math.sin(r), y: 44 - 27 * Math.cos(r), t, on: i < count };
	});
	return (
		<svg viewBox="0 0 80 74" width="80" height="74" className="ic-globe" aria-hidden="true">
			<circle cx="40" cy="44" r="22" fill="var(--meeple-blue)" />
			<path d="M26 34c4-3 8-2 10 1s6 3 8 1 6-2 7 2-3 6-7 6-4 4-8 4-6-4-9-5-4-6-1-9ZM44 56c3-2 7-1 8 1s-2 5-5 5-5-4-3-6Z" fill="var(--meeple-green)" />
			{meeples.map((m, i) => (
				<g key={i} transform={`translate(${m.x.toFixed(1)} ${m.y.toFixed(1)}) rotate(${m.t.toFixed(1)}) translate(-5 -10)`}>
					<path d={MEEPLE} transform="scale(0.42)" className={m.on ? 'ic-globe-on' : 'ic-globe-off'} />
				</g>
			))}
		</svg>
	);
}
