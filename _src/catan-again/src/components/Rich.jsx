// Renders a run of the user's copy from copy.js: { t } plain, { u } underlined, { n } a key figure (set in the
// display serif, in the field's figure colour: the references' red numbers), { br } a line break, { todo } a gap.
import Fig from './Fig.jsx';

export default function Rich({ parts }) {
	return parts.map((p, i) =>
		p.br ? (
			<br key={i} />
		) : p.todo ? (
			<span key={i} className="todo" title="To fill in">
				{p.todo}
			</span>
		) : p.n ? (
			<Fig key={i} text={p.n} />
		) : p.u ? (
			<u key={i}>{p.u}</u>
		) : (
			<span key={i}>{p.t}</span>
		)
	);
}
