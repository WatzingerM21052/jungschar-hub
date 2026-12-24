/**
 * Benachrichtigungen je Benutzerkonto (User 24.12.): wofür, wann erinnert wird
 * und eine Ruhezeit. Reine Funktionen, `jetzt` kommt von außen. Die Glocke
 * zeigt die Erinnerungen, Nachrichten aufs Handy rechnen später genauso.
 */
import { formatTag, formatUhrzeit } from '../format';
import type { Meldung } from '../meldungen';

export type Bereich = 'termine' | 'aktionen';
export type Erinnerung = {
	an: boolean;
	/** Minuten vor dem Beginn, höchstens `HOECHSTENS_ERINNERUNGEN`. */
	vorher: number[];
};
export type Benachrichtigung = Record<Bereich, Erinnerung> & {
	/** Infos und Elternbriefe. */
	neuigkeiten: boolean;
	/** Nur Leitung: offene Aufgaben und Anfragen. */
	aufgaben: boolean;
	anfragen: boolean;
	ruhe: { an: boolean; von: string; bis: string };
};

export const HOECHSTENS_ERINNERUNGEN = 2;
export const STUNDE = 60;
export const TAG = 24 * STUNDE;
export const WOCHE = 7 * TAG;
/** Weiter voraus erinnert die App nicht. */
export const HOECHSTENS_VORHER = 4 * WOCHE;

export const STANDARD: Benachrichtigung = {
	termine: { an: true, vorher: [TAG] },
	aktionen: { an: true, vorher: [WOCHE, TAG] },
	neuigkeiten: true,
	aufgaben: true,
	anfragen: true,
	ruhe: { an: true, von: '21:00', bis: '07:00' }
};

/** Fertige Zeiten im Auswahlfeld. */
export const VORGABEN = [30, STUNDE, 2 * STUNDE, TAG, 2 * TAG, WOCHE] as const;

export const EINHEITEN = [
	{ id: 'minuten', minuten: 1, eins: 'Minute', viele: 'Minuten' },
	{ id: 'stunden', minuten: STUNDE, eins: 'Stunde', viele: 'Stunden' },
	{ id: 'tage', minuten: TAG, eins: 'Tag', viele: 'Tage' }
] as const;
export type Einheit = (typeof EINHEITEN)[number]['id'];

/** Größte Einheit, die glatt aufgeht: 120 → 2 Stunden. */
export function zerlegen(minuten: number): { zahl: number; einheit: Einheit } {
	const e = [...EINHEITEN].reverse().find((x) => minuten % x.minuten === 0) ?? EINHEITEN[0];
	return { zahl: minuten / e.minuten, einheit: e.id };
}

export function vorherText(minuten: number): string {
	if (minuten === WOCHE) return '1 Woche vorher';
	const { zahl, einheit } = zerlegen(minuten);
	const e = EINHEITEN.find((x) => x.id === einheit)!;
	return `${zahl} ${zahl === 1 ? e.eins : e.viele} vorher`;
}

/** Eigene Zeit prüfen: ganze Zahl, mindestens 1 Minute, höchstens 4 Wochen. */
export function eigeneZeit(zahl: number | null | undefined, einheit: Einheit): number | undefined {
	if (!Number.isInteger(zahl) || zahl! < 1) return undefined;
	const minuten = zahl! * EINHEITEN.find((x) => x.id === einheit)!.minuten;
	return minuten <= HOECHSTENS_VORHER ? minuten : undefined;
}

const alsMinuten = (uhr: string) =>
	/^\d\d:\d\d/.test(uhr) ? Number(uhr.slice(0, 2)) * 60 + Number(uhr.slice(3, 5)) : NaN;

/** Liegt der Zeitpunkt in der Ruhezeit, kommt die Erinnerung schon an deren Beginn. */
export function ausserRuhe(zeit: Date, ruhe: Benachrichtigung['ruhe']): Date {
	const von = alsMinuten(ruhe.von);
	const bis = alsMinuten(ruhe.bis);
	if (!ruhe.an || von === bis || Number.isNaN(von + bis)) return zeit;
	const m = zeit.getHours() * 60 + zeit.getMinutes();
	const ueberNacht = von > bis;
	if (ueberNacht ? m < von && m >= bis : m < von || m >= bis) return zeit;
	const neu = new Date(zeit);
	if (ueberNacht && m < bis) neu.setDate(neu.getDate() - 1);
	neu.setHours(Math.floor(von / 60), von % 60, 0, 0);
	return neu;
}

export type ErinnerungsTermin = {
	id: string;
	start: string;
	titel: string;
	ort: string;
	pfad: string;
	bereich: Bereich;
};

/**
 * Fällige Erinnerungen: je Termin höchstens eine, die zuletzt fällige. So löst
 * „2 Stunden vorher“ die Meldung von „1 Tag vorher“ ab und ist wieder ungelesen.
 * Nach dem Beginn verschwindet sie.
 */
export function terminErinnerungen(
	termine: readonly ErinnerungsTermin[],
	e: Benachrichtigung,
	jetzt: Date
): Meldung[] {
	const liste: Meldung[] = [];
	for (const t of termine) {
		const { an, vorher } = e[t.bereich];
		const beginn = new Date(t.start);
		if (!an || beginn <= jetzt) continue;
		const faellig = [...vorher]
			.sort((a, b) => a - b)
			.map((min) => ({ min, ab: ausserRuhe(new Date(beginn.getTime() - min * 60_000), e.ruhe) }))
			.find(({ ab }) => ab <= jetzt);
		if (faellig)
			liste.push({
				id: `erinnerung:${t.id}:${faellig.min}`,
				art: 'termin',
				text: `Erinnerung: ${t.titel}, ${formatTag(t.start)}, ${formatUhrzeit(t.start)}, ${t.ort}`,
				pfad: t.pfad,
				zeit: faellig.ab.toISOString()
			});
	}
	return liste;
}
