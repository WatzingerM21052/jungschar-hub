/**
 * Aktionen, bei denen die Kinder in kleinen Gruppen unterwegs sind, etwa
 * Sternsingen und Ratschen (Entscheidung 0045). Die Gruppen stehen an der
 * Aktion. Welches Kind in welcher ist, steht nur bei seiner Anmeldung.
 */
import { leereAktion, type AktionEingabe } from './aktionEingabe';
import { ostersonntag } from './minis/kirchenjahr';
import { tagPlus } from './leitung';

export type AktionTeam = {
	id: string;
	name: string;
	/** Ortsteil oder Route, nie einzelne Adressen. */
	gebiet?: string;
	wann?: string;
	begleitung?: string;
};
export type TeamEingabe = Required<Omit<AktionTeam, 'id'>>;

export const TEAM_GRENZEN = { name: 40, gebiet: 80, wann: 40, begleitung: 60, teams: 40 } as const;

export const teamText = (t: AktionTeam): string =>
	[t.gebiet, t.wann, t.begleitung && `mit ${t.begleitung}`].filter(Boolean).join(' · ');

export function teamAusEingabe(id: string, e: TeamEingabe): AktionTeam {
	const t: AktionTeam = { id, name: e.name.trim().slice(0, TEAM_GRENZEN.name) };
	for (const feld of ['gebiet', 'wann', 'begleitung'] as const) {
		const text = e[feld].trim().slice(0, TEAM_GRENZEN[feld]);
		if (text) t[feld] = text;
	}
	return t;
}

/** Verteilt alle ohne Gruppe so, dass die Gruppen möglichst gleich groß werden. */
export function aufteilen(
	kinder: readonly { id: string; team: string }[],
	teams: readonly Pick<AktionTeam, 'id'>[]
): Map<string, string[]> {
	const zahl = new Map(teams.map((t) => [t.id, kinder.filter((k) => k.team === t.id).length]));
	const neu = new Map<string, string[]>();
	if (!teams.length) return neu;
	for (const k of kinder) {
		if (zahl.has(k.team)) continue;
		const [ziel] = [...zahl].reduce((a, b) => (b[1] < a[1] ? b : a));
		zahl.set(ziel, zahl.get(ziel)! + 1);
		neu.set(ziel, [...(neu.get(ziel) ?? []), k.id]);
	}
	return neu;
}

export type SaisonVorlage = { id: 'sternsingen' | 'ratschen'; titel: string; werte: AktionEingabe };

/** Fertige Vorlagen, nur in den Wochen davor: Sternsingen ab Oktober, Ratschen ab Jänner. */
export function saisonVorlagen(heute: string): SaisonVorlage[] {
	const jahr = Number(heute.slice(0, 4));
	const schluss = (tag: string, tage: number) => {
		const t = tagPlus(tag, -tage);
		return t < heute ? heute : t;
	};
	const vorlagen: SaisonVorlage[] = [];
	if (heute >= `${jahr}-10-01` || heute <= `${jahr}-01-02`) {
		const j = heute >= `${jahr}-10-01` ? jahr + 1 : jahr;
		const titel = `Sternsingen ${j}`;
		vorlagen.push({
			id: 'sternsingen',
			titel,
			werte: {
				...leereAktion(),
				titel,
				kurz: 'Als Königinnen und Könige Segen bringen und Spenden sammeln',
				beschreibung:
					'In kleinen Gruppen ziehen wir mit einer Begleitperson von Haus zu Haus. Die Spenden gehen an die Projekte der Dreikönigsaktion.',
				art: 'gruppen',
				vonTag: `${j}-01-02`,
				vonZeit: '09:00',
				bisTag: `${j}-01-05`,
				bisZeit: '17:00',
				anmeldeschluss: schluss(`${j}-01-02`, 21),
				ort: 'Pfarrsaal',
				fuer: 'Kinder ab 8 Jahren',
				motiv: 'sternsingen',
				mitbringen: 'Warme Kleidung unter dem Gewand\nFeste Schuhe\nTrinkflasche'
			}
		});
	}
	const karfreitag = tagPlus(ostersonntag(jahr), -2);
	if (heute >= `${jahr}-01-07` && heute <= karfreitag) {
		const titel = `Ratschen ${jahr}`;
		vorlagen.push({
			id: 'ratschen',
			titel,
			werte: {
				...leereAktion(),
				titel,
				kurz: 'Die Glocken schweigen, wir ziehen mit den Ratschen durch den Ort',
				beschreibung:
					'Am Karfreitag und Karsamstag ersetzen die Ratschen das Läuten. In kleinen Gruppen ziehen wir mit einer Begleitperson durch die Ortsteile.',
				art: 'gruppen',
				vonTag: karfreitag,
				vonZeit: '06:00',
				bisTag: tagPlus(karfreitag, 1),
				bisZeit: '12:00',
				anmeldeschluss: schluss(karfreitag, 14),
				ort: 'Kirchenplatz',
				fuer: 'Minis und Jungschar ab 8 Jahren',
				motiv: 'wandern',
				mitbringen: 'Ratsche, falls du eine hast\nWarme Kleidung\nFeste Schuhe'
			}
		});
	}
	return vorlagen;
}
