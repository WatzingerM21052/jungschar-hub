import { schlussText, uhrzeitText, zeitraumText, type Zeitspanne } from './aktionDatum';
import type { KalenderTermin } from './demo/termine';
import { formatUhrzeit } from './format';

/*
 * Aktion oder Termin als Text zum Weiterschicken. Der Text muss ohne den Link
 * verständlich sein, denn den kann nur öffnen, wer ein Konto hat. Namen von
 * Kindern und der freie Hinweis eines Termins kommen nie hinein.
 */
type Aktion = Zeitspanne & {
	titel: string;
	ort: string;
	fuer?: string;
	kosten?: string;
	anmeldeschluss: string;
};
const zeilen = (...z: (string | false | undefined)[]) => z.filter(Boolean).join('\n');

export function aktionText(a: Aktion, link: string, anmeldungOffen: boolean): string {
	const eintaegig = a.beginn.slice(0, 10) === a.ende.slice(0, 10);
	return zeilen(
		a.titel,
		eintaegig ? `${zeitraumText(a)}, ${uhrzeitText(a)}` : `${zeitraumText(a)} (${uhrzeitText(a)})`,
		a.ort && `Wo: ${a.ort}`,
		a.fuer && `Für: ${a.fuer}`,
		a.kosten && `Kosten: ${a.kosten}`,
		anmeldungOffen ? `Anmeldung bis ${schlussText(a)}: ${link}` : `Mehr dazu: ${link}`
	);
}

const tagLang = new Intl.DateTimeFormat('de-AT', {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
	year: 'numeric'
});

/** Im Titel eines Extra-Dienstes (Hochzeit, Begräbnis) kann ein Name stehen: nicht teilbar. */
export const terminTeilbar = (t: KalenderTermin): boolean => !t.extra;

export function terminText(t: KalenderTermin, abgesagt: boolean, link?: string): string {
	const zeit = formatUhrzeit(t.start) + (t.ende ? ` bis ${formatUhrzeit(t.ende)}` : '');
	return zeilen(
		abgesagt ? `Abgesagt: ${t.titel}` : t.titel,
		`${tagLang.format(new Date(t.start))}, ${zeit} Uhr`,
		t.ort && `Wo: ${t.ort}`,
		link && `Mehr dazu: ${link}`
	);
}

/** Am Handy öffnet sich das Teilen-Menü, am PC hilft Kopieren mehr. */
export const teilenMenue = (): boolean =>
	typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches;

/** `false`: Das Menü ging nicht auf. Abbrechen zählt als erledigt. */
export async function teilen(text: string): Promise<boolean> {
	try {
		await navigator.share({ text });
		return true;
	} catch (e) {
		return e instanceof DOMException && e.name === 'AbortError';
	}
}
