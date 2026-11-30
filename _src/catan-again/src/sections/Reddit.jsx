// Stub: replaced by the section's own build.
import Chapter from '../components/Chapter.jsx';
import Rich from '../components/Rich.jsx';
import { REDDIT } from '../copy.js';

export default function Reddit() {
	return (
		<Chapter
			id="reddit"
			field="reddit"
			label="Reddit"
			heading={<h2>Reddit</h2>}
			steps={REDDIT.map((p, i) => <p key={i}><Rich parts={p} /></p>)}
			graphic={(step) => <p style={{ padding: 24 }}>graphic, step {step}</p>}
		/>
	);
}
