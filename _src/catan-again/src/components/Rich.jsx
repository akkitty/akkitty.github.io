// Renders a run of the user's copy from copy.js: { t } plain, { u } underlined, { br } a line break, { todo } a gap to fill.
export default function Rich({ parts }) {
	return parts.map((p, i) =>
		p.br ? (
			<br key={i} />
		) : p.todo ? (
			<span key={i} className="todo" title="To fill in">
				{p.todo}
			</span>
		) : p.u ? (
			<u key={i}>{p.u}</u>
		) : (
			<span key={i}>{p.t}</span>
		)
	);
}
