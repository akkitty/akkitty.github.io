// Reader state shared across chapters: the gateway game the reader chose in chapter 3, shown in 4.
import { createContext, useContext, useState } from 'react';

const Story = createContext(null);

export function StoryProvider({ children }) {
	const [chosen, setChosen] = useState(null); // bgg_id of the chosen gateway game, or null
	// the reader's favourite part of that game (section 4's hand-over to the flowchart):
	// 'mechanics' | 'theme' | 'complexity' | 'time' | null
	const [favouritePart, setFavouritePart] = useState(null);
	return (
		<Story.Provider value={{ chosen, setChosen, favouritePart, setFavouritePart }}>{children}</Story.Provider>
	);
}
export const useStory = () => useContext(Story);
