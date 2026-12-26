/**
 * Datumstexte einer Aktion, alle aus `beginn`, `ende` und `anmeldeschluss`.
 * Gespeichert wird nur das Datum, nie der fertige Text.
 */
export type Zeitspanne = { beginn: string; ende: string };

// Mittag, damit keine Zeitzone den Tag kippt.
const alsDatum = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00`);
const format = (wahl: Intl.DateTimeFormatOptions) => {
	const f = new Intl.DateTimeFormat('de-AT', wahl);
	return (iso: string) => f.format(alsDatum(iso));
};
const wochentagLang = format({ weekday: 'long' });
const monatLang = format({ month: 'long' });
const tagMonat = format({ day: 'numeric', month: 'long' });
const tagMonatJahr = format({ day: 'numeric', month: 'long', year: 'numeric' });

const tagVon = (iso: string) => `${Number(iso.slice(8, 10))}.`;
const jahrVon = (iso: string) => iso.slice(0, 4);
const wochentagKurz = (iso: string) => wochentagLang(iso).slice(0, 2);
const monatKurz = (iso: string) => monatLang(iso).slice(0, 3).toUpperCase();
/** „8:30“ */
const uhrzeit = (iso: string) => iso.slice(11, 16).replace(/^0/, '');

const einTag = (z: Zeitspanne) => z.beginn.slice(0, 10) === z.ende.slice(0, 10);
const einMonat = (z: Zeitspanne) => z.beginn.slice(0, 7) === z.ende.slice(0, 7);
const einJahr = (z: Zeitspanne) => jahrVon(z.beginn) === jahrVon(z.ende);

/** „Sa, 7. November 2026“, „2.–5. Jänner 2027“ oder „30. Dezember 2026 – 2. Jänner 2027“. */
export function zeitraumText(z: Zeitspanne): string {
	if (einTag(z)) return `${wochentagKurz(z.beginn)}, ${tagMonatJahr(z.beginn)}`;
	if (einMonat(z)) return `${tagVon(z.beginn)}–${tagMonatJahr(z.ende)}`;
	return `${(einJahr(z) ? tagMonat : tagMonatJahr)(z.beginn)} – ${tagMonatJahr(z.ende)}`;
}

/** „8:30 bis 17:00 Uhr“ oder „12. Juli, 9:00 Uhr bis 18. Juli, 16:00 Uhr“. */
export function uhrzeitText(z: Zeitspanne): string {
	if (einTag(z)) return `${uhrzeit(z.beginn)} bis ${uhrzeit(z.ende)} Uhr`;
	const punkt = (iso: string) => `${tagMonat(iso)}, ${uhrzeit(iso)} Uhr`;
	return `${punkt(z.beginn)} bis ${punkt(z.ende)}`;
}

/** „30. Oktober“ */
export const schlussText = (a: { anmeldeschluss: string }): string => tagMonat(a.anmeldeschluss);

/** Tage groß, Monate und Jahr klein: über einen Monatswechsel „DEZ – JÄN“, „30.–2.“, „2026/27“. */
function teile(z: Zeitspanne): { monat: string; tage: string; jahr: string } {
	const tage = einTag(z) ? tagVon(z.beginn) : `${tagVon(z.beginn)}–${tagVon(z.ende)}`;
	return {
		monat: einMonat(z)
			? monatLang(z.beginn).toUpperCase()
			: `${monatKurz(z.beginn)} – ${monatKurz(z.ende)}`,
		tage,
		jahr: einJahr(z) ? jahrVon(z.ende) : `${jahrVon(z.beginn)}/${z.ende.slice(2, 4)}`
	};
}

/**
 * Abriss der Eintrittskarte: oben eine kleine Zeile, groß die Tage, unten
 * wieder klein, z. B. SAMSTAG · 7. · NOV 2026 oder JÄNNER · 2.–5. · 2027.
 */
export type DatumsAbriss = { oben: string; gross: string; unten: string };

export function datumsAbriss(z: Zeitspanne): DatumsAbriss {
	const { monat, tage, jahr } = teile(z);
	return einTag(z)
		? {
				oben: wochentagLang(z.beginn).toUpperCase(),
				gross: tage,
				unten: `${monatKurz(z.beginn)} ${jahr}`
			}
		: { oben: monat, gross: tage, unten: jahr };
}

/** Kalenderblatt der Karte „Bühne“: NOVEMBER · Sa 7. · 2026. */
export type Kalenderblatt = { monat: string; tag: string; jahr: string };

export function kalenderblatt(z: Zeitspanne): Kalenderblatt {
	const { monat, tage, jahr } = teile(z);
	return { monat, tag: einTag(z) ? `${wochentagKurz(z.beginn)} ${tage}` : tage, jahr };
}
