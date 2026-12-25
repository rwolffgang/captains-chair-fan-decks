// Trait groups the card renderer colours by (species tags, gameplay chips).
// Copied from Ready Room's src/data/ids.ts; regular traits are everything else.

export const SPECIES_TRAITS = [
	'ALIEN',
	'AENAR',
	'ANDORIAN',
	'ANDROID',
	'BAJORAN',
	'BETAZOID',
	'BORG',
	'BREEN',
	'CARDASSIAN',
	'CHANGELING',
	'FERENGI',
	'HUMAN',
	'JEM_HADAR',
	'KAZON',
	'KELPIEN',
	'KLINGON',
	'ORION',
	'PAKLED',
	'REMAN',
	'ROMULAN',
	'SYNTHETIC',
	'TELLARITE',
	'TRANSCENDENT',
	'TRILL',
	'VAU_NAKAT',
	'VORTA',
	'VULCAN',
	'XB',
	'XINDI',
] as const

export const GAMEPLAY_TRAITS = [
	'ATTACK',
	'ONGOING',
	'SURPRISE',
	'WILDCARD',
	// Second Contact: a card with a SUPPORT operation
	'LOWER_DECKER',
	// the Hive: count only for the cards that name them
	'CUBE',
	'SYNC',
	'IRRELEVANT',
] as const
