// Reader choices shared between sections 5 (Catan), 6 (Flowchart), 7 (Recommendation) and 9 (Replay).
// What gets stored, and in which form, is still TODO; this only holds what section 5's placeholder
// buttons record.

export const story = $state({
	/** The gateway game the reader is exploring from (section 9 lets them pick another). */
	gateway: 'Catan',
	/** Section 5 picks, in the order the reader made them. */
	preferences: /** @type {string[]} */ ([])
});
