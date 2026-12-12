/*
 * Lebendiger Abenteuer-Pass (User 12.12.): fallende Jahreszeit und
 * Umblättern mit Eselsohr. Standard aus, weil es auf Dauer nerven kann; in der
 * Design-Werkstatt bei der Variante „Pass-Heft“ einschaltbar. Aus heißt: nichts
 * fällt und nichts liegt herum. Gilt für dieses Gerät. Bei
 * „Bewegung reduzieren“ im System bleibt es trotzdem still.
 */
export const BEWEGUNG_SCHLUESSEL = 'jh.pass.bewegung';

function laden(): boolean {
	try {
		return localStorage.getItem(BEWEGUNG_SCHLUESSEL) === 'an';
	} catch {
		return false;
	}
}

let an = $state(laden());

export function passBewegung(): boolean {
	return an;
}

export function passBewegungSetzen(neu: boolean): void {
	an = neu;
	try {
		if (neu) localStorage.setItem(BEWEGUNG_SCHLUESSEL, 'an');
		else localStorage.removeItem(BEWEGUNG_SCHLUESSEL);
	} catch {
		/* nur für die Sitzung */
	}
}
