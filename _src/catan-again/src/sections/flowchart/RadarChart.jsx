// Radar (triangle) of complexity, playtime and player count for one game, with the gateway game drawn behind
// it as a dashed outline. React port of reuse/flowchart/RadarChart.svelte; geometry and scales from
// reuse/flowchart/radar.js (Claude's scales and wording: axis names, tooltips, legend).
//
// <RadarChart game={row} reference={gatewayRow} />   the game, compared with the gateway
// <RadarChart game={gatewayRow} />                    the gateway on its own
import { radarGrid, radarShape, radarSummary } from '../../reuse/flowchart/radar.js';

export default function RadarChart({ game, reference = null, size = 280, legend = true }) {
	const opts = { size, pad: Math.round(Math.max(20, size * 0.13)) };
	// Crop the square to the triangle: the top label to the base labels, so no empty band under the base.
	const r = size / 2 - opts.pad;
	const top = Math.max(0, size / 2 - r - 26);
	const h = Math.min(size, size / 2 + r / 2 + 22) - top;
	const grid = radarGrid(opts);
	const shape = radarShape(game, opts);
	const ref = reference && reference.bgg_id !== game.bgg_id ? radarShape(reference, opts) : null;
	const summary = radarSummary(game, ref ? reference : null);
	return (
		<figure className="fc-radar">
			<svg viewBox={`0 ${top} ${size} ${h}`} width={size} height={h} role="img" aria-label={summary}>
				{grid.rings.map((pts, i) => (
					<polygon key={i} className="fc-ring" points={pts} />
				))}
				{grid.spokes.map((s) => (
					<line key={s.key} className="fc-spoke" x1={s.from.x} y1={s.from.y} x2={s.to.x} y2={s.to.y} />
				))}
				{grid.labels.map((l) => (
					<text key={l.key} className="fc-axis" x={l.x} y={l.y} textAnchor={l.anchor} dominantBaseline="middle">
						{l.label}
					</text>
				))}
				{ref && <polygon className="fc-ref" points={ref.points} />}
				<polygon className="fc-shape" points={shape.points} />
				{shape.vertices.map((v) => (
					<circle key={v.key} className="fc-hit" cx={v.x} cy={v.y} r="12">
						<title>{v.text}</title>
					</circle>
				))}
			</svg>
			{ref && legend && (
				<figcaption className="fc-legend">
					<span>
						<i className="fc-key" aria-hidden="true" />
						{game.name}
					</span>
					<span>
						<i className="fc-key is-ref" aria-hidden="true" />
						{reference.name}
					</span>
				</figcaption>
			)}
		</figure>
	);
}
