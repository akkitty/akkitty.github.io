// Section 5's four categories, in the order the user's question lists them
// ("the mechanics, themes, complexity, or length?"). `id` is what goes into story.preferences;
// section 6 (Flowchart) reads story.preferences[0] as the reader's first pick.
export const CATEGORIES = [
	{ id: 'mechanics', label: 'mechanics' },
	{ id: 'themes', label: 'themes' },
	{ id: 'complexity', label: 'complexity' },
	{ id: 'length', label: 'length' }
];
