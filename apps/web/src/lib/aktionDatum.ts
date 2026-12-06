/**
 * Datum einer Aktion für den Abriss der Eintrittskarte (Aktionen-Karten B,
 * User 5.12.): oben eine kleine Zeile, groß die Tage, unten wieder klein.
 *
 *   „2.–5. Jänner 2027“      → JÄNNER · 2.–5. · 2027
 *   „Sa, 7. November 2026“   → SAMSTAG · 7. · NOV 2026
 *
 * Passt der Text in kein Muster, steht er unverändert groß da.
 */
export type DatumsAbriss = { oben: string; gross: string; unten: string };

const WOCHENTAGE: Record<string, string> = {
	Mo: 'Montag',
	Di: 'Dienstag',
	Mi: 'Mittwoch',
	Do: 'Donnerstag',
	Fr: 'Freitag',
	Sa: 'Samstag',
	So: 'Sonntag'
};

export function datumsAbriss(zeitraum: string): DatumsAbriss {
	const m =
		/^(?:(Mo|Di|Mi|Do|Fr|Sa|So),\s*)?(\d{1,2}\.(?:\s*[–-]\s*\d{1,2}\.)?)\s+(\p{L}+)\s+(\d{4})$/u.exec(
			zeitraum.trim()
		);
	if (!m) return { oben: '', gross: zeitraum, unten: '' };
	const [, wt, tage, monat, jahr] = m;
	const gross = tage.replace(/\s*[–-]\s*/, '–');
	if (wt) {
		return {
			oben: WOCHENTAGE[wt].toUpperCase(),
			gross,
			unten: `${monat.slice(0, 3).toUpperCase()} ${jahr}`
		};
	}
	return { oben: monat.toUpperCase(), gross, unten: jahr };
}

/**
 * Kalenderblatt der Aktionen-Karte A „Bühne“ (User 5.12.): Monat oben,
 * Tage groß, Jahr unten.
 *
 *   „2.–5. Jänner 2027“      → JÄNNER · 2.–5. · 2027
 *   „Sa, 7. November 2026“   → NOVEMBER · Sa 7. · 2026
 *
 * Passt der Text in kein Muster, steht er unverändert groß da.
 */
export type Kalenderblatt = { monat: string; tag: string; jahr: string };

export function kalenderblatt(zeitraum: string): Kalenderblatt {
	const m =
		/^(?:(Mo|Di|Mi|Do|Fr|Sa|So),\s*)?(\d{1,2}\.(?:\s*[–-]\s*\d{1,2}\.)?)\s+(\p{L}+)\s+(\d{4})$/u.exec(
			zeitraum.trim()
		);
	if (!m) return { monat: '', tag: zeitraum, jahr: '' };
	const [, wt, tage, monat, jahr] = m;
	const tag = tage.replace(/\s*[–-]\s*/, '–');
	return { monat: monat.toUpperCase(), tag: wt ? `${wt} ${tag}` : tag, jahr };
}
