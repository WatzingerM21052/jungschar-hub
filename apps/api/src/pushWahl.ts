/*
 * Worüber ein Konto Nachrichten aufs Handy will (Entscheidung 0055). Ohne Eintrag
 * gilt der Standard: Wichtiges kommt, alles Weitere schaltet man selbst dazu.
 */
export const THEMEN = {
	absagen: true,
	aenderungen: true,
	dienste: true,
	termine: false,
	neuigkeiten: false,
	anfragen: false
} as const;
export type Thema = keyof typeof THEMEN;
export const istThema = (x: unknown): x is Thema =>
	typeof x === 'string' && Object.hasOwn(THEMEN, x);

/** SQL: Will dieses Konto Nachrichten zu diesem Thema? */
export const will = (zugang: string, thema: Thema) =>
	`coalesce((SELECT w.an FROM push_wahl w WHERE w.zugang = ${zugang} AND w.thema = '${thema}'), ${THEMEN[thema] ? 1 : 0}) = 1`;
