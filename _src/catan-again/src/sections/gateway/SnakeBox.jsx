// The sketch's black box with a green snake ("snake"): snakes and ladders, the game the copy says there is
// more to the hobby than. Drawn flat in SVG. It turns up with that text box and is left behind (sinks
// and shrinks away, bottom left) as the reader moves on through the gateway.
//
// <SnakeBox shown={bool} leave={0..1} />
export default function SnakeBox({ shown, leave }) {
	const l = Math.min(1, Math.max(0, leave));
	return (
		<div
			className={`gw-snake${shown ? ' is-shown' : ''}`}
			style={{ '--leave': l.toFixed(3) }}
			role="img"
			aria-label="A snakes and ladders box"
		>
			<div className="gw-snake-move">
				<svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">
					<rect x="0" y="0" width="120" height="120" rx="6" fill="var(--ink)" />
					{/* 5 x 5 board, two flat tones */}
					{Array.from({ length: 25 }, (_, i) => {
						const r = Math.floor(i / 5);
						const c = i % 5;
						return (
							<rect
								key={i}
								x={10 + c * 20}
								y={10 + r * 20}
								width="20"
								height="20"
								fill={(r + c) % 2 ? '#3a322b' : '#2a241f'}
							/>
						);
					})}
					{/* ladder */}
					<g stroke="var(--highlight)" strokeWidth="3" strokeLinecap="round">
						<line x1="76" y1="96" x2="96" y2="40" />
						<line x1="88" y1="100" x2="108" y2="44" />
						{[0.18, 0.4, 0.62, 0.84].map((t) => (
							<line key={t} x1={76 + 20 * t} y1={96 - 56 * t} x2={88 + 20 * t} y2={100 - 56 * t} />
						))}
					</g>
					{/* snake */}
					<path
						d="M30 22 C 62 22, 62 48, 40 54 S 18 82, 46 88 S 70 100, 60 108"
						fill="none"
						stroke="var(--meeple-green)"
						strokeWidth="9"
						strokeLinecap="round"
					/>
					<circle cx="28" cy="22" r="7.5" fill="var(--meeple-green)" />
					<circle cx="26" cy="20" r="1.8" fill="var(--card)" />
					<path d="M21 23 l-6 1 m6 -1 l-5 4" stroke="var(--meeple-red)" strokeWidth="1.6" strokeLinecap="round" />
				</svg>
			</div>
		</div>
	);
}
