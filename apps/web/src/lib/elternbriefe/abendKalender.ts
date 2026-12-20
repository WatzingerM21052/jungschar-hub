/**
 * Elternabende im Kalender (Block F2): ein Termin je Elternabend, sobald die
 * Einladung verschickt ist. Abgeleitet aus Elternabend und Briefen, damit es
 * nur eine Quelle gibt; `demo/abendKalender.svelte.ts` gleicht den Zustand ab.
 *
 * Gruppe ist die Sondergruppe `eltern`: So zählt der Abend nie als
 * Gruppenstunde (Anwesenheit, Zeitstreifen und Wochenplan filtern nach der
 * Gruppen-ID). Sichtbar ist er für die Familien über `fuer` (die Kinder der
 * eingeladenen Gruppen) und für die Leitung wie jeder Termin.
 */
import type { KalenderTermin } from '../demo/termine';
import type { Elternabend } from './elternabend';
import type { Elternbrief } from './modell';

export const abendTerminId = (abendId: string) => `ea-termin-${abendId}`;

/** Die verschickte Einladung zu einem Elternabend, falls es eine gibt. */
export const verschickteEinladung = (briefe: readonly Elternbrief[], abendId: string) =>
	briefe.find(
		(b) =>
			b.verschickt &&
			b.vorlage === 'elternabend' &&
			b.bezug.art === 'elternabend' &&
			b.bezug.id === abendId
	);

export function elternabendTermine(
	abende: readonly Elternabend[],
	briefe: readonly Elternbrief[],
	kinder: readonly { id: string; gruppen: readonly string[] }[]
): KalenderTermin[] {
	return abende
		.filter((a) => verschickteEinladung(briefe, a.id))
		.map((a) => {
			const termin: KalenderTermin = {
				id: abendTerminId(a.id),
				start: `${a.datum}T${a.beginn}:00`,
				titel: a.titel,
				ort: a.ort,
				gruppe: 'eltern',
				fuer: kinder
					.filter((k) => a.gruppen === 'alle' || k.gruppen.some((g) => a.gruppen.includes(g)))
					.map((k) => k.id),
				elternabendId: a.id
			};
			if (a.ende) termin.ende = `${a.datum}T${a.ende}:00`;
			return termin;
		});
}
