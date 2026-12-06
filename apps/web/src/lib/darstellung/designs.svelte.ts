/**
 * Wählbare Designs (User 6.12., „Designs selbst gestalten“): Für manche
 * Seiten gibt es neben dem Standard die Entwürfe, die nicht gewählt wurden.
 * Die Wahl gilt für dieses Gerät (`localStorage`); ohne Speicher nur für die
 * Sitzung. Weitere Seiten kommen als neuer Eintrag in `DESIGNS` dazu.
 */
export const DESIGNS = {
	neuigkeiten: {
		titel: 'Neuigkeiten',
		standard: 'zeitleiste',
		varianten: [
			{ id: 'zeitleiste', name: 'Zeitleiste', text: 'Alles nach Datum, Neues als Brief obenauf.' },
			{
				id: 'neu-zuerst',
				name: 'Erst das Neue',
				text: 'Ungelesenes groß oben, darunter nach Wochen.'
			},
			{ id: 'brett', name: 'Anschlagbrett', text: 'Wie die Pinnwand: Zettel, Karten und Fotos.' }
		]
	},
	minisplan: {
		titel: 'Minis-Plan',
		standard: 'zeitleiste',
		varianten: [
			{
				id: 'zeitleiste',
				name: 'Zeitleiste mit Plätzen',
				text: 'Jede Woche ein Punkt, darunter jeder Gottesdienst mit seinen Plätzen.'
			},
			{
				id: 'wochenband',
				name: 'Wochenband',
				text: 'Jede Woche eine Zeile, links das Band in der Farbe des Kirchenjahrs.'
			},
			{
				id: 'messbuch',
				name: 'Messbuch',
				text: 'Wie ein aufgeschlagenes Heft, die Gottesdienste als Zeilen.'
			}
		]
	},
	aktionen: {
		titel: 'Aktionen',
		standard: 'ticket',
		varianten: [
			{ id: 'ticket', name: 'Eintrittskarte', text: 'Bild, Inhalt und ein Abriss mit Datum.' },
			{ id: 'buehne', name: 'Bühne', text: 'Großes Bild mit Kalenderblatt, Titel groß.' },
			{ id: 'heft', name: 'Programmheft', text: 'Bild im Rundbogen, mittig wie eine Einladung.' }
		]
	}
} as const;

export type DesignSeite = keyof typeof DESIGNS;
export type DesignVon<S extends DesignSeite> = (typeof DESIGNS)[S]['varianten'][number]['id'];

const schluessel = (seite: DesignSeite) => `jh.design.${seite}`;

// Gesetzte Werte (reaktiv); bis dahin gilt der gespeicherte, einmal gelesen.
const gesetzt = $state<Partial<Record<DesignSeite, string>>>({});
const gespeichert: Partial<Record<DesignSeite, string>> = {};

function erlaubt<S extends DesignSeite>(
	seite: S,
	id: string | null | undefined
): id is DesignVon<S> {
	return DESIGNS[seite].varianten.some((v) => v.id === id);
}

function laden<S extends DesignSeite>(seite: S): DesignVon<S> {
	if (!(seite in gespeichert)) {
		let roh: string | null = null;
		try {
			roh = localStorage.getItem(schluessel(seite));
		} catch {
			/* kein Speicher */
		}
		gespeichert[seite] = erlaubt(seite, roh) ? roh : DESIGNS[seite].standard;
	}
	return gespeichert[seite] as DesignVon<S>;
}

export function design<S extends DesignSeite>(seite: S): DesignVon<S> {
	const wert = gesetzt[seite];
	return erlaubt(seite, wert) ? wert : laden(seite);
}

export function designSetzen<S extends DesignSeite>(seite: S, neu: DesignVon<S>): void {
	gesetzt[seite] = neu;
	try {
		localStorage.setItem(schluessel(seite), neu);
	} catch {
		/* nur für diese Sitzung */
	}
}

/** Nur für Tests. */
export function designsZuruecksetzen(): void {
	for (const seite of Object.keys(DESIGNS) as DesignSeite[]) {
		delete gesetzt[seite];
		delete gespeichert[seite];
		try {
			localStorage.removeItem(schluessel(seite));
		} catch {
			/* egal */
		}
	}
}
