/**
 * Test oder echt (Entscheidung 0014). Ein echtes Konto sieht nie erfundene
 * Personen und spricht nie mit dem Testraum.
 *
 * Die Art steht beim Laden der App fest, noch bevor der Zustand entsteht, und
 * wechselt nie mittendrin: Ein geleerter Zustand sähe für den Abgleich aus, als
 * hätte jemand alle Testdaten gelöscht. Bei einem anderen Konto lädt die App neu.
 */
export const MARKE = 'jungschar-hub:konto';
/** Alle Konten außer dem Testkonto (Entscheidung 0010). */
/** Offline mitgenommene Aktionen (Entscheidung 0051), gehen mit dem Konto. */
export const MITGENOMMEN = 'jh.mitgenommen';
export const OHNE_TESTRAUM = 'jungschar-hub:ohne-testraum';

export const lesen = (k: string): string | null => {
	try {
		return localStorage.getItem(k);
	} catch {
		return null;
	}
};
/** E-Mail des Kontos, mit dem dieses Gerät eingeloggt ist. */
export const kontoMarke = (): string | null => lesen(MARKE);
export const ohneTestraum = (): boolean => lesen(OHNE_TESTRAUM) !== null;

const echtGemerkt = (): boolean => kontoMarke() !== null && ohneTestraum();
/** Nur Tests ändern das nach dem Laden. */
export const geraet = { echt: echtGemerkt() };
/** Inzwischen ist ein Konto der anderen Art eingeloggt oder ausgeloggt: Die App muss neu laden. */
export const artVeraltet = (): boolean => geraet.echt !== echtGemerkt();
