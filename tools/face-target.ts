// Shared by the prompt kit and fit-faces.

/** Where a portrait's face goes across the card: the trait badges hang from
 *  the top right, so a card with 3 or 4+ of them moves the face left.
 *  fit-faces uses the same rule. */
export const faceX = (c: {
	species_traits?: string[]
	regular_traits?: string[]
	other_traits?: string[]
}): number => {
	const n =
		(c.species_traits?.length ?? 0) +
		(c.regular_traits?.length ?? 0) +
		(c.other_traits?.length ?? 0)
	return n >= 4 ? 0.4 : n === 3 ? 0.47 : 0.5
}
