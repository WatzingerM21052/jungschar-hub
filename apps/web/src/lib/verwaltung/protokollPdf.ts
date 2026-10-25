/**
 * PDF des Kind-Protokolls (Spez. §6.2): Die Zeilen baut eine reine Funktion
 * (testbar), die eigentliche Datei entsteht erst per `await import('jspdf')`,
 * damit das Hauptbündel nicht wächst.
 */
import { tagSchluessel } from '../kalender';
import { protokollSatz } from './protokoll';
import type { ProtokollEintrag } from './modell';

/** „JJJJ-MM-TT“ → „TT.MM.JJJJ“ (keine Locale-/Zeitzonen-Abhängigkeit). */
const tagFormat = (tag: string): string => {
	const [j, m, t] = tag.split('-');
	return `${t}.${m}.${j}`;
};

/** Reine Zeilen fürs PDF: Titel, Erstellt am/von, dann je Tag ein Datum und die Sätze. */
export function kindProtokollZeilen(
	kindName: string,
	eintraege: readonly ProtokollEintrag[],
	erstellt: { am: string; vonName: string },
	gruppenName: (id: string) => string
): string[] {
	const zeilen: string[] = [
		`Protokoll von ${kindName}`,
		`Erstellt am ${tagFormat(erstellt.am)} von ${erstellt.vonName}`
	];
	let letzterTag: string | undefined;
	for (const e of eintraege) {
		const tag = tagSchluessel(new Date(e.zeit));
		if (tag !== letzterTag) {
			zeilen.push(tagFormat(tag));
			letzterTag = tag;
		}
		zeilen.push(protokollSatz(e, gruppenName));
	}
	return zeilen;
}

const LINKS_RAND = 15;
const OBEN_RAND = 15;
const UNTEN_RAND = 20;
const ZEILEN_HOEHE = 7;

/** Erzeugt die PDF-Datei (A4, Helvetica, Seitenumbruch, Seitenzahl „Seite x von y“). */
export async function kindProtokollPdf(zeilen: string[]): Promise<Blob> {
	const { jsPDF } = await import('jspdf');
	const doc = new jsPDF({ unit: 'mm', format: 'a4' });
	doc.setFont('helvetica');

	const breite = doc.internal.pageSize.getWidth() - LINKS_RAND * 2;
	const hoehe = doc.internal.pageSize.getHeight();
	let y = OBEN_RAND;

	for (const zeile of zeilen) {
		const umbrochen = doc.splitTextToSize(zeile, breite) as string[];
		for (const teil of umbrochen) {
			if (y > hoehe - UNTEN_RAND) {
				doc.addPage();
				y = OBEN_RAND;
			}
			doc.text(teil, LINKS_RAND, y);
			y += ZEILEN_HOEHE;
		}
	}

	const seiten = doc.getNumberOfPages();
	for (let i = 1; i <= seiten; i++) {
		doc.setPage(i);
		doc.text(
			`Seite ${i} von ${seiten}`,
			doc.internal.pageSize.getWidth() - LINKS_RAND,
			hoehe - 10,
			{
				align: 'right'
			}
		);
	}

	return doc.output('blob');
}
