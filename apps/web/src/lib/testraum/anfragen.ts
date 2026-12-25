/** So lange wartet eine Anfrage, dann löscht sie der Server (`apps/api/src/aufraeumen.ts`). */
export const ANFRAGE_TAGE = 30;
const TAG_MS = 24 * 60 * 60_000;

/** Volle Tage, bis die Anfrage verschwindet. */
export const tageUebrig = (erstellt: number, jetzt = Date.now()) =>
	Math.max(0, Math.ceil((erstellt - jetzt) / TAG_MS) + ANFRAGE_TAGE);

/** Kurz vor dem Löschen ein Hinweis, vorher nichts. */
export function ablaufText(erstellt: number, jetzt = Date.now()): string {
	const tage = tageUebrig(erstellt, jetzt);
	if (tage > 7) return '';
	if (tage <= 1) return 'Wird bald gelöscht';
	return `Wird in ${tage} Tagen gelöscht`;
}

type Kurz = { id: string; name: string; art: string; vorname: string; nachname: string };
const schluessel = (a: Kurz) =>
	`${a.vorname} ${a.nachname}`
		.normalize('NFC')
		.replace(/\s+/g, ' ')
		.trim()
		.toLocaleLowerCase('de-AT');

/** Andere offene Anfragen zum selben Namen, auch aus anderen Gruppen. */
export function zumSelbenKind<A extends Kurz>(a: A, alle: readonly A[]): A[] {
	const name = schluessel(a);
	return name ? alle.filter((b) => b.id !== a.id && schluessel(b) === name) : [];
}
