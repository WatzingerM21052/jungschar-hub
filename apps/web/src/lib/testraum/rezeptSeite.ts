import { rezepteAusHtml, type Erkannt } from '#lib/rezepte/erkennen.ts';
import { fehlerText, ruf } from './konto';

/* Rezept per Link (Entscheidung 0043): Der Server holt nur die Rezeptdaten der Seite. */

/** Auch ohne `https://` eingetippt oder mit Text davor aus „Teilen“ eingefügt. */
export function linkAus(eingabe: string): string | null {
	const t = eingabe.trim();
	const roh = /https?:\/\/\S+/i.exec(t)?.[0] ?? (/^[^\s/]+\.[a-z]{2,}(\/\S*)?$/i.test(t) ? t : '');
	const u = URL.parse(roh.replace(/^(?:https?:\/\/)?/i, 'https://'));
	return roh && u?.hostname.includes('.') ? u.href : null;
}

export async function rezepteVonSeite(
	link: string
): Promise<{ rezepte: Erkannt[] } | { fehler: string }> {
	const r = await ruf<{ bloecke: string[] | null }>('', { adresse: link }, 'rezept-seite');
	// „falsch“ heißt hier: Der Server holt von dieser Adresse nichts.
	if (!('daten' in r) && r.art !== 'falsch') return { fehler: fehlerText(r) };
	const bloecke = 'daten' in r && r.daten.bloecke;
	if (!bloecke)
		return {
			fehler: 'Diese Seite lässt sich nicht öffnen. Kopier den Text und nimm „Text einfügen“.'
		};
	const html = bloecke.map((b) => `<script type="application/ld+json">${b}</script>`).join('');
	// Die Quelle ist immer der Link, den jemand eingefügt hat, nie etwas aus der Seite.
	const rezepte = rezepteAusHtml(html).map((e) => ({ ...e, quelle: link }));
	return rezepte.length
		? { rezepte }
		: {
				fehler:
					'Auf dieser Seite steht kein lesbares Rezept. Kopier den Text und nimm „Text einfügen“.'
			};
}
