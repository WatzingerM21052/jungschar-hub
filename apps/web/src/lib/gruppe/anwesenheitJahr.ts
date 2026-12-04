/**
 * Anwesenheit im Arbeitsjahr (Paket 7, Regel-Board „Runde 4“): Jede Zahl sagt,
 * worauf sie sich bezieht. Gezählt werden nur Gruppenstunden des laufenden
 * Arbeitsjahres (ab 1. September) bis heute, die eine eingetragene
 * Anwesenheit haben. Abgesagte Stunden zählen nicht, Stunden ohne Eintrag
 * („offen“) auch nicht, sonst drückt jede vergessene Liste die Quote.
 * Reine Regeln: Daten rein, Ergebnis raus.
 */
import type { KalenderTermin } from '../demo/termine';

type Anwesenheit = Readonly<Record<string, readonly string[]>>;

/** '2026-12-04' → '2026-09-01'; das Arbeitsjahr beginnt am 1. September. */
export function arbeitsjahrBeginn(heute: string): string {
	const jahr = Number(heute.slice(0, 4));
	return `${heute.slice(5) >= '09-01' ? jahr : jahr - 1}-09-01`;
}

/** '2026-12-04' → '2026/27' */
export function arbeitsjahrName(heute: string): string {
	const start = Number(arbeitsjahrBeginn(heute).slice(0, 4));
	return `${start}/${String(start + 1).slice(2)}`;
}

export type StundenStand = 'erfasst' | 'offen' | 'abgesagt';
export type JahresStunde = { termin: KalenderTermin; stand: StundenStand; da: number };

export type JahresVerlauf = {
	/** Alle Gruppenstunden des Arbeitsjahres bis heute, älteste zuerst. */
	stunden: JahresStunde[];
	/** Anzahl der Stunden mit Eintrag (nur sie zählen). */
	erfasst: number;
	/** Anteil in Prozent (gerundet), `null` ohne erfasste Stunde. */
	quote: number | null;
	/** Durchschnitt der Kinder, die da waren (gerundet). */
	schnitt: number | null;
};

/** Gruppenstunden der Gruppe im Arbeitsjahr bis heute (ohne Feiertage), älteste zuerst. */
function stundenImJahr(
	termine: readonly KalenderTermin[],
	gruppeId: string,
	heute: string
): KalenderTermin[] {
	const beginn = arbeitsjahrBeginn(heute);
	return termine
		.filter((t) => {
			const tag = t.start.slice(0, 10);
			return t.gruppe === gruppeId && !t.feiertag && tag >= beginn && tag <= heute;
		})
		.sort((a, b) => a.start.localeCompare(b.start));
}

export function jahresVerlauf(
	termine: readonly KalenderTermin[],
	anwesenheit: Anwesenheit,
	abgesagt: readonly string[],
	gruppeId: string,
	heute: string,
	kinderIds: readonly string[]
): JahresVerlauf {
	const ids = new Set(kinderIds);
	const stunden = stundenImJahr(termine, gruppeId, heute).map((termin): JahresStunde => {
		if (abgesagt.includes(termin.id)) return { termin, stand: 'abgesagt', da: 0 };
		if (!(termin.id in anwesenheit)) return { termin, stand: 'offen', da: 0 };
		const da = anwesenheit[termin.id].filter((id) => ids.has(id)).length;
		return { termin, stand: 'erfasst', da };
	});
	const gezaehlt = stunden.filter((s) => s.stand === 'erfasst');
	const summe = gezaehlt.reduce((n, s) => n + s.da, 0);
	const moeglich = gezaehlt.length * ids.size;
	return {
		stunden,
		erfasst: gezaehlt.length,
		quote: moeglich ? Math.round((summe / moeglich) * 100) : null,
		schnitt: gezaehlt.length ? Math.round(summe / gezaehlt.length) : null
	};
}

/**
 * Kinder, die in den letzten erfassten Gruppenstunden mindestens `ab` Mal
 * hintereinander gefehlt haben, die längste Abwesenheit zuerst. Ein
 * freundlicher Hinweis zum Nachfragen, keine Mahnung.
 */
export function laengerNichtDa(
	verlauf: JahresVerlauf,
	anwesenheit: Anwesenheit,
	kinderIds: readonly string[],
	ab = 3
): { kindId: string; mal: number }[] {
	const erfasst = verlauf.stunden.filter((s) => s.stand === 'erfasst').reverse();
	return kinderIds
		.map((kindId) => {
			let mal = 0;
			for (const s of erfasst) {
				if (anwesenheit[s.termin.id].includes(kindId)) break;
				mal++;
			}
			return { kindId, mal };
		})
		.filter((x) => x.mal >= ab)
		.sort((a, b) => b.mal - a.mal);
}
