// Stub: replaced by the section's own build.
import Chapter from '../components/Chapter.jsx';
import Rich from '../components/Rich.jsx';
import { GATEWAY } from '../copy.js';

export default function Gateway() {
	return (
		<Chapter
			id="gateway"
			field="gateway"
			label="Gateway"
			heading={<h2>Gateway</h2>}
			steps={GATEWAY.map((p, i) => <p key={i}><Rich parts={p} /></p>)}
			graphic={(step) => <p style={{ padding: 24 }}>graphic, step {step}</p>}
		/>
	);
}
