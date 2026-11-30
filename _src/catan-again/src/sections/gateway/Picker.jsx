// "Do you have a favorite?": the nine gateway games as real buttons (box art + name). The pressed one is
// the reader's pick; hovering or focusing one swells its bubble in the 3D scene. React Bits' Magnet gives
// the buttons a small magnetic pull towards the pointer (off for touch and reduced motion).
//
// <Picker games chosen={id|null} onPick={(id) => ...} onHover={(id|null) => ...} />
import Magnet from '../../bits/Magnet.jsx';

export default function Picker({ games, chosen, onPick, onHover }) {
	const name = games.find((g) => g.id === chosen)?.name;
	return (
		<div className="gw-picker">
			<div className="gw-picker-grid" role="group" aria-label="Gateway games">
				{games.map((g) => (
					<Magnet key={g.id} padding={24} magnetStrength={7} maxOffset={6} style={{ display: 'block' }}>
						<button
							type="button"
							className="gw-pick"
							aria-pressed={chosen === g.id}
							onClick={() => onPick(g.id)}
							onPointerEnter={(e) => e.pointerType !== 'touch' && onHover(g.id)}
							onPointerLeave={() => onHover(null)}
							onFocus={() => onHover(g.id)}
							onBlur={() => onHover(null)}
						>
							<span className="gw-pick-art" style={{ background: g.fill }}>
								<img src={g.src} alt="" width={g.w} height={g.h} loading="lazy" decoding="async" />
							</span>
							<span className="gw-pick-name" translate="no">
								{g.name}
							</span>
						</button>
					</Magnet>
				))}
			</div>
			<p className="sr-only" aria-live="polite">
				{name ? `${name} settles in the archway; the other eight become gems.` : ''}
			</p>
		</div>
	);
}
