/**
 * Namen in Listen (Spez. §2): Vorname, bei Doppelten mit Nachnamen-Initial.
 * Es wird nie mehr vom Nachnamen gezeigt als der Anfangsbuchstabe. Bleiben
 * Namen gleich, wird in Listenreihenfolge durchnummeriert.
 */
export type Person = { id: string; vorname: string; nachname?: string };

const schluessel = (s: string) => s.trim().toLocaleLowerCase('de-AT');

function zaehlen(werte: string[]): Map<string, number> {
	const anzahl = new Map<string, number>();
	for (const w of werte) anzahl.set(w, (anzahl.get(w) ?? 0) + 1);
	return anzahl;
}

export function anzeigeNamen(personen: readonly Person[]): Map<string, string> {
	const vornamen = zaehlen(personen.map((p) => schluessel(p.vorname)));
	const stufe1 = personen.map((p) => {
		const vorname = p.vorname.trim();
		if (vornamen.get(schluessel(p.vorname)) === 1) return vorname;
		const initial = p.nachname?.trim().charAt(0).toLocaleUpperCase('de-AT');
		return initial ? `${vorname} ${initial}.` : vorname;
	});

	const gleich = zaehlen(stufe1.map(schluessel));
	const laufend = new Map<string, number>();
	const ergebnis = new Map<string, string>();
	personen.forEach((p, i) => {
		const name = stufe1[i];
		const k = schluessel(name);
		if (gleich.get(k) === 1) {
			ergebnis.set(p.id, name);
		} else {
			const nr = (laufend.get(k) ?? 0) + 1;
			laufend.set(k, nr);
			ergebnis.set(p.id, `${name} (${nr})`);
		}
	});
	return ergebnis;
}
