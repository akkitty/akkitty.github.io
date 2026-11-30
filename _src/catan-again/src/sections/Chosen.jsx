// Stub: replaced by the section's own build.
import Chapter from '../components/Chapter.jsx';
import Rich from '../components/Rich.jsx';
import { CHOSEN } from '../copy.js';

export default function Chosen() {
	return (
		<Chapter
			id="chosen"
			field="chosen"
			label="Chosen"
			heading={<h2>Chosen</h2>}
			steps={CHOSEN.map((p, i) => <p key={i}><Rich parts={p} /></p>)}
			graphic={(step) => <p style={{ padding: 24 }}>graphic, step {step}</p>}
		/>
	);
}
