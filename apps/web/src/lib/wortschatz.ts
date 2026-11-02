/**
 * Wortschatz (Design-Runde B2, Spez. §1): jedes Ding hat genau einen Namen,
 * und jeder Name meint genau ein Ding. Hier stehen alle festen Bezeichnungen,
 * die an mehr als einer Stelle vorkommen oder ein ⓘ haben. Einmalige Texte
 * bleiben in ihrer Seite.
 *
 * Gelesen von der Navigation, den Seitentiteln, den Knöpfen aus der Wortliste
 * und allen ⓘ-Dialogen (`Erklaerung.svelte`).
 */

export type Begriff = {
	/** Die eine Bezeichnung, die überall gilt. */
	name: string;
	/** 1–3 Sätze Alltagssprache für das ⓘ. */
	erklaerung?: string;
	/** Entwurf, von der Jungschar fachlich zu prüfen. */
	pruefen?: boolean;
};

export const wortschatz = {
	einloggen: { name: 'Einloggen' },
	ausloggen: { name: 'Ausloggen' },
	kindHinzufuegen: {
		name: 'Kind hinzufügen',
		erklaerung:
			'Den Code bekommst du von der Gruppenleitung, als Einladungs-Link oder als Gruppen-Code. Damit erscheint dein Kind hier in deinem Konto.'
	},
	start: { name: 'Start' },
	aktionen: { name: 'Aktionen' },
	hilfe: { name: 'Hilfe & Schutz' },
	zusagen: { name: 'Zusagen' },
	minisDienstplan: { name: 'Minis-Dienstplan' },
	erlaubnisse: {
		name: 'Erlaubnisse',
		erklaerung:
			'Hier steht, was ein Kind bei der Jungschar darf, z. B. allein heimgehen oder im Privatauto mitfahren. Das entscheiden die Eltern, ab 18 man selbst. Die Leitung hält sich daran.',
		pruefen: true
	},
	einwilligungen: {
		name: 'Einwilligungen',
		erklaerung:
			'Zustimmungen zum Datenschutz: ob Fotos gemacht und gezeigt werden dürfen und ob Gesundheitsdaten für die Notfallkarte gespeichert werden. Du kannst sie jederzeit ändern oder widerrufen.'
	},
	notfallkarte: { name: 'Notfallkarte' },
	hinweisLeitung: {
		name: 'Hinweis für die Leitung',
		erklaerung:
			'Eine kurze Notiz, die die Leitung für sich über ein Kind schreibt, damit alle in der Gruppe Bescheid wissen. Sehen können sie nur die Leitung und die Familie. Stimmt etwas nicht, kannst du widersprechen: Sag es der Leitung, dann wird die Notiz geändert oder gelöscht.',
		pruefen: true
	},
	abenteuerPass: { name: 'Abenteuer-Pass' }
} satisfies Record<string, Begriff>;

export type BegriffSchluessel = keyof typeof wortschatz;

/** Alle Einträge mit `pruefen: true`, als Prüfliste für die Jungschar (nur im Test). */
export function zuPruefen(): { schluessel: BegriffSchluessel; begriff: Begriff }[] {
	return (Object.entries(wortschatz) as [BegriffSchluessel, Begriff][])
		.filter(([, begriff]) => begriff.pruefen === true)
		.map(([schluessel, begriff]) => ({ schluessel, begriff }));
}
