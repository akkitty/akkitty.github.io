// Reader choices shared between sections 5 (Catan), 6 (Flowchart), 7 (Recommendation) and 9 (Replay).
// What sections 6-9 store is still TODO.

export const story = $state({
	/** The gateway game the reader is exploring from (section 9 lets them pick another). */
	gateway: 'Catan',
	/**
	 * Categories in the order the reader picks them. Section 5 sets `[first]` (one of the ids in
	 * #lib/catan/categories.js: mechanics, themes, complexity, length), or `[]` when the pick is undone.
	 * Section 6 (Flowchart) starts from preferences[0] and can append the next categories.
	 */
	preferences: /** @type {string[]} */ ([])
});
