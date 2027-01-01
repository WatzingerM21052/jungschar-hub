import { GL_RECHTE, type GlRecht } from '../verwaltung/modell';

/*
 * Entzogene Rechte im echten Konto (Entscheidung 0035). Dieselben Rechte wie in
 * der Testversion, beschrieben ist aber nur, was es am Server schon gibt.
 */
const TEXTE: Record<GlRecht, { titel?: string; text: string }> = {
	aufnehmen: { text: 'Kinder anlegen, Familien einladen, Gruppen-Code, Anfragen beantworten' },
	stammblatt: {
		titel: 'Kinder bearbeiten',
		text: 'Namen ändern, Foto-Zustimmung vom Zettel eintragen'
	},
	abzeichen: { text: 'Abzeichen vergeben und abnehmen' },
	anwesenheit: { text: 'Anwesenheit eintragen' },
	wechsel: {
		titel: 'In andere Gruppen geben',
		text: 'Kinder in eine andere Gruppe geben, die die Person auch leitet'
	},
	herausnehmen: { text: 'Aus der Gruppe nehmen, „nicht mehr dabei“ melden' },
	'gruppe-bearbeiten': { text: 'Name, Symbol und Alter der Gruppe ändern' },
	planen: { titel: 'Infos', text: 'Infos an die Gruppe schicken und zurückziehen' }
};
export const RECHTE_ECHT: typeof GL_RECHTE = GL_RECHTE.map((r) => ({ ...r, ...TEXTE[r.recht] }));

/** „Abzeichen, Infos“: was jemand gerade nicht darf. */
export const entzogenText = (entzogen: readonly GlRecht[]): string =>
	RECHTE_ECHT.filter((r) => entzogen.includes(r.recht))
		.map((r) => r.titel)
		.join(', ');
