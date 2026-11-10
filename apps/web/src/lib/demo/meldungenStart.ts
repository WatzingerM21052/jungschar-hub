/**
 * Vorbereitete Meldungen der Glocke (Rework P5, Spez. §1 Nr. 4), damit die
 * Liste nicht leer startet. Immer relativ zum Stichtag `heute` (R6), nie mit
 * festem Datum. Nur Meldungen, die zum Startzustand passen: keine
 * abgesagten Termine, Tauschanfragen oder Auflösungen, die es im Demo-Zustand
 * gar nicht gibt. Aufgaben und Infos kommen nicht von hier, sie werden aus
 * dem Zustand abgeleitet (`meldungenAktionen.svelte.ts`).
 */
import type { GespeicherteMeldung } from '../meldungen';

/** Zeitpunkt `tage` vor `heute` (JJJJ-MM-TT) um `stunde`:`minute` Ortszeit, als ISO. */
function vorTagen(heute: string, tage: number, stunde: number, minute = 0): string {
	const [j, m, t] = heute.split('-').map(Number);
	return new Date(j, m - 1, t - tage, stunde, minute).toISOString();
}

export function meldungenStart(heute: string): GespeicherteMeldung[] {
	return [
		{
			// Das Lager 2027 nimmt bis 31. März 2027 Anmeldungen an (`demo/aktionen.ts`).
			id: 'start:lager-2027',
			art: 'termin',
			text: 'Anmeldung zum Jungscharlager 2027 ist offen',
			pfad: '/aktivitaeten',
			zeit: vorTagen(heute, 6, 18),
			an: ['k-familie-berger']
		},
		{
			// Jonas (Familie Berger), Sophie und Elias sind Minis.
			id: 'start:dienstplan',
			art: 'minis',
			text: 'Der Dienstplan der Minis ist online',
			pfad: '/minis',
			zeit: vorTagen(heute, 12, 19, 30),
			an: ['k-familie-berger', 'k-sophie', 'k-elias']
		}
	];
}
