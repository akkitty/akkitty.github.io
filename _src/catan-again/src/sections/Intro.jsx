// Stub: replaced by the section's own build.
import Chapter from '../components/Chapter.jsx';
import Rich from '../components/Rich.jsx';
import { INTRO } from '../copy.js';

export default function Intro() {
	return (
		<Chapter
			id="intro"
			field="intro"
			label="Intro"
			heading={<h2>Intro</h2>}
			steps={INTRO.map((p, i) => <p key={i}><Rich parts={p} /></p>)}
			graphic={(step) => <p style={{ padding: 24 }}>graphic, step {step}</p>}
		/>
	);
}
