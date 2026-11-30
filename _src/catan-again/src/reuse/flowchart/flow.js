// Entry point for the recommendation flowchart (sections 6, 7 and 9). Pure JS, no Svelte.
//
//   import { start } from '#lib/flowchart/flow.js';
//   const flow = start('catan', story.preferences[0]);   // section 5's pick: 'themes' | 'mechanics' | 'complexity' | 'length'
//   flow.order     -> e.g. ['complexity', 'time', 'theme', 'mechanic', 'players']
//   flow.steps     -> the options for each step (options.js)
//   flow.gateway   -> the gateway's config (gateways.js)
//   flow.preset    -> choices made without asking, e.g. { theme: ['Economic'] } (single-theme gateways have
//                     no theme step); merge into the answers: { ...flow.preset, ...answers }
//   finalOptions() in score.js -> the FINAL_OPTIONS games shown at the end, best first
//   radar.js -> radar chart geometry (complexity, playtime, players) for any game row, to compare a
//               recommendation with the gateway's own row at a glance
//
// With no (or an unknown) first category, `first` is null and `order` is empty: the flowchart then asks the
// reader which category to start from (the dev page does this). FlowchartDraft.svelte takes the same two
// values as props: <FlowchartDraft gatewayKey="catan" first="length" games={rows} />.

import { getGateway } from './gateways.js';
import { buildSteps, stepOrder, normaliseCategory, presetChoices } from './options.js';

export { CATEGORIES, stepOrder, singleTheme } from './options.js';
export { FINAL_OPTIONS } from './score.js';

/**
 * @param {string} [gameKey]  a key in gateways.js (catan, carcassonne, ticket-to-ride, pandemic, splendor,
 *   azul, codenames, sushi-go, love-letter); unknown -> Catan
 * @param {string | null} [firstCategory]  theme | mechanic | complexity | time, or section 5's ids
 *   themes | mechanics | complexity | length
 */
export function start(gameKey, firstCategory = null) {
	const gateway = getGateway(gameKey);
	const first = normaliseCategory(firstCategory);
	// preset: choices made without asking (a single-theme gateway's theme). Merge them into the reader's
	// choices before scoring: { ...flow.preset, ...answers }.
	return { gateway, steps: buildSteps(gateway), first, order: stepOrder(first, gateway), preset: presetChoices(gateway) };
}
