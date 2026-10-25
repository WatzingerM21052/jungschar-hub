/**
 * Reine Regeln für das Protokoll (Spez. §6): Satz je Eintrag, Filter,
 * Bündelung von Routine, Fristen (live/Archiv/löschbar). Bekommen Einträge
 * und `stichtag` als Parameter, kein Zugriff auf `demo`.
 */
import { tagSchluessel } from '../kalender';
import { tagPlus } from '../leitung';
import { HEIKLE_AKTIONEN, type ProtokollAktion, type ProtokollEintrag } from './modell';

/** Routine, die gebündelt werden darf (Spez. §6.1). Alles andere, was nicht heikel ist, ebenfalls. */
export const istHeikel = (aktion: ProtokollAktion): boolean => HEIKLE_AKTIONEN.includes(aktion);

/** Tag des Eintrags als „JJJJ-MM-TT“ (die Zeit kommt als `Date.UTC(...)`-Mittagszeit, daher zeitzonensicher). */
const tagVon = (e: ProtokollEintrag): string => tagSchluessel(new Date(e.zeit));

/**
 * Kind samt Gruppen aus dem Schnappschuss, z. B. „Anna Kartoffel (Füchse)“.
 * Fehlt der Schnappschuss (z. B. Kind schon gelöscht, oder kein Kind
 * betroffen), steht „ein Kind“ (Akkusativ, Standard) bzw. „einem Kind“
 * (Dativ, z. B. nach „von“/„zu“/„mit“), je nach grammatischem Fall an der
 * jeweiligen Stelle im Satz — ein echter Name wird davon nie berührt.
 */
function kindTeil(e: ProtokollEintrag, fall: 'akkusativ' | 'dativ' = 'akkusativ'): string {
	if (!e.kindName) return fall === 'dativ' ? 'einem Kind' : 'ein Kind';
	const gruppen = e.gruppenNamen?.length ? ` (${e.gruppenNamen.join(', ')})` : '';
	return `${e.kindName}${gruppen}`;
}

/** Zielperson aus dem Schnappschuss, z. B. bei „GL ernannt“ (Fall wie bei `kindTeil`). */
function zielPersonTeil(e: ProtokollEintrag, fall: 'akkusativ' | 'dativ' = 'akkusativ'): string {
	if (e.zielPersonName) return e.zielPersonName;
	return fall === 'dativ' ? 'einer Person' : 'eine Person';
}

/**
 * Ein ganzer deutscher Satz je Eintrag (Spez. §6, nie der Inhalt: nur Person,
 * Aktion, Kind und Gruppe). Kind mit Gruppen in Klammern aus dem Schnappschuss
 * (`kindName`, `gruppenNamen`), Zielperson aus `zielPersonName`, eine Gruppe
 * ohne Kind über den Parameter `gruppenName` (live, da es dafür keinen
 * Schnappschuss gibt).
 */
export function protokollSatz(e: ProtokollEintrag, gruppenName: (id: string) => string): string {
	const saetze: Record<ProtokollAktion, (e: ProtokollEintrag) => string> = {
		'notfallkarte-geoeffnet': (e) => `hat die Notfallkarte von ${kindTeil(e, 'dativ')} geöffnet.`,
		'abzeichen-vergeben': (e) => `hat ${kindTeil(e, 'dativ')} ein Abzeichen vergeben.`,
		'abzeichen-entfernt': (e) => `hat ${kindTeil(e, 'dativ')} ein Abzeichen abgenommen.`,
		'kueche-namen-angesehen': () =>
			'hat die Namen zu den Allergien in der Küchenübersicht angesehen.',
		'abholung-angesehen': (e) => `hat die Abholung von ${kindTeil(e, 'dativ')} angesehen.`,
		'hinweis-geaendert': (e) =>
			`hat den Hinweis für die Leitung von ${kindTeil(e, 'dativ')} geändert.`,
		'vorschlag-gemacht': (e) => `hat einen Vorschlag für ${kindTeil(e)} gemacht.`,
		'kind-angelegt': (e) => `hat ${kindTeil(e)} angelegt.`,
		'einladung-erstellt': (e) => `hat eine Einladung für ${kindTeil(e)} erstellt.`,
		'gruppencode-erstellt': (e) =>
			`hat einen Gruppen-Code für die Gruppe ${gruppenName(e.gruppeId!)} erstellt.`,
		'anmeldung-bestaetigt': (e) => `hat die Anmeldung von ${kindTeil(e, 'dativ')} bestätigt.`,
		'anmeldung-abgelehnt': (e) =>
			`hat eine Anmeldung für die Gruppe ${gruppenName(e.gruppeId!)} abgelehnt.`,
		'wechsel-vorgeschlagen': (e) => `hat einen Gruppenwechsel für ${kindTeil(e)} vorgeschlagen.`,
		'wechsel-angenommen': (e) => `hat den Gruppenwechsel von ${kindTeil(e, 'dativ')} angenommen.`,
		'wechsel-abgelehnt': (e) => `hat den Gruppenwechsel von ${kindTeil(e, 'dativ')} abgelehnt.`,
		'wechsel-zurueckgezogen': (e) =>
			`hat den vorgeschlagenen Gruppenwechsel von ${kindTeil(e, 'dativ')} zurückgezogen.`,
		'aus-gruppe-genommen': (e) => `hat ${kindTeil(e)} aus der Gruppe genommen.`,
		'nicht-mehr-dabei': (e) => `hat ${kindTeil(e)} als nicht mehr dabei gemeldet.`,
		'gruppe-bearbeitet': (e) => `hat die Gruppe ${gruppenName(e.gruppeId!)} bearbeitet.`,
		'kind-zugeordnet': (e) => `hat ${kindTeil(e)} einer Gruppe zugeordnet.`,
		'kind-bearbeitet': (e) => `hat die Daten von ${kindTeil(e, 'dativ')} bearbeitet.`,
		'einwilligung-erteilt': (e) => `hat eine Einwilligung für ${kindTeil(e)} erteilt.`,
		'einwilligung-widerrufen': (e) => `hat eine Einwilligung für ${kindTeil(e)} widerrufen.`,
		'vorschlag-bestaetigt': (e) => `hat einen Vorschlag für ${kindTeil(e)} bestätigt.`,
		'vorschlag-abgelehnt': (e) => `hat einen Vorschlag für ${kindTeil(e)} abgelehnt.`,
		'kind-angemeldet': (e) => `hat ein Kind für die Gruppe ${gruppenName(e.gruppeId!)} angemeldet.`,
		'einladung-eingeloest': (e) => `hat die Einladung von ${kindTeil(e, 'dativ')} eingelöst.`,
		'elternteil-eingeladen': (e) => `hat ein Elternteil zu ${kindTeil(e, 'dativ')} eingeladen.`,
		'loeschung-beantragt': (e) => `hat die Löschung von ${kindTeil(e, 'dativ')} beantragt.`,
		'daten-bestaetigt': (e) => `hat die Daten von ${kindTeil(e, 'dativ')} bestätigt.`,
		'sichtbarkeit-geaendert': (e) => `hat die Sichtbarkeit für ${kindTeil(e)} geändert.`,
		'gruppe-angelegt': (e) => `hat die Gruppe ${gruppenName(e.gruppeId!)} angelegt.`,
		'gruppe-geloescht': (e) => `hat die Gruppe ${gruppenName(e.gruppeId!)} gelöscht.`,
		'gl-ernannt': (e) =>
			`hat ${zielPersonTeil(e)} zur GL der Gruppe ${gruppenName(e.gruppeId!)} ernannt.`,
		'gl-entfernt': (e) =>
			`hat ${zielPersonTeil(e)} als GL der Gruppe ${gruppenName(e.gruppeId!)} entfernt.`,
		'person-angelegt': (e) => `hat ${zielPersonTeil(e)} als Person angelegt.`,
		'rolle-genommen': (e) => `hat ${zielPersonTeil(e, 'dativ')} die Leitungsrolle genommen.`,
		'stufe-geaendert': (e) => `hat die Stufe von ${zielPersonTeil(e, 'dativ')} geändert.`,
		'loeschung-bestaetigt': (e) => `hat die Löschung von ${kindTeil(e, 'dativ')} bestätigt.`,
		'loeschung-abgelehnt': (e) => `hat die Löschung von ${kindTeil(e, 'dativ')} abgelehnt.`,
		'kind-geloescht': (e) => `hat ${kindTeil(e)} gelöscht.`,
		wiederhergestellt: (e) =>
			e.kindId
				? `hat ${kindTeil(e)} wiederhergestellt.`
				: e.gruppeId
					? `hat die Gruppe ${gruppenName(e.gruppeId)} wiederhergestellt.`
					: 'hat eine Löschung wiederhergestellt.',
		'aufloesung-beantragt': (e) =>
			`hat die Auflösung der Gruppe ${gruppenName(e.gruppeId!)} beantragt.`,
		'aufloesung-bestaetigt': (e) =>
			`hat die Auflösung der Gruppe ${gruppenName(e.gruppeId!)} bestätigt.`,
		'aufloesung-zurueckgezogen': (e) =>
			`hat die Auflösung der Gruppe ${gruppenName(e.gruppeId!)} zurückgezogen.`,
		'massen-loeschung': (e) => `hat die Gruppe ${gruppenName(e.gruppeId!)} samt Kindern gelöscht.`,
		'ohne-elternkonto-gesetzt': (e) =>
			`hat „Ohne Konto der Erziehungsberechtigten“ für ${kindTeil(e)} eingeschaltet.`,
		'ohne-elternkonto-entfernt': (e) =>
			`hat „Ohne Konto der Erziehungsberechtigten“ für ${kindTeil(e)} ausgeschaltet.`,
		'papier-hochgeladen': (e) => `hat eine Papier-Erklärung für ${kindTeil(e)} hochgeladen.`,
		'papier-ersetzt': (e) => `hat eine Papier-Erklärung für ${kindTeil(e)} ersetzt.`,
		'papier-geloescht': (e) => `hat eine Papier-Erklärung für ${kindTeil(e)} gelöscht.`,
		'papier-widerrufen': (e) => `hat eine Papier-Erklärung für ${kindTeil(e)} widerrufen.`,
		'rechte-geaendert': (e) => `hat die Rechte von ${zielPersonTeil(e, 'dativ')} geändert.`,
		'einteilung-angelegt': (e) => `hat eine Einteilung für ${zielPersonTeil(e)} angelegt.`,
		'einteilung-entfernt': (e) => `hat eine Einteilung für ${zielPersonTeil(e)} entfernt.`,
		'trennen-eingeladen': (e) => `hat einen Trennen-Link für ${kindTeil(e)} erstellt.`,
		'konto-getrennt': (e) => `hat ein Konto von ${kindTeil(e, 'dativ')} getrennt.`,
		'info-eingeladen': (e) => `hat Eltern zu ${kindTeil(e, 'dativ')} eingeladen.`,
		'info-gekoppelt': (e) => `hat ein Eltern-Konto mit ${kindTeil(e, 'dativ')} gekoppelt.`,
		'info-geaendert': (e) => `hat die Sicht für ${kindTeil(e)} geändert.`,
		'info-geloest': (e) => `hat die Kopplung zu ${kindTeil(e, 'dativ')} gelöst.`,
		'info-anmerkung': (e) => `hat eine Anmerkung zu ${kindTeil(e, 'dativ')} gesetzt.`,
		'info-anmerkung-geloescht': (e) => `hat die Anmerkung zu ${kindTeil(e, 'dativ')} gelöscht.`,
		'protokoll-angesehen': (e) =>
			e.kindId
				? `hat das Protokoll von ${kindTeil(e, 'dativ')} angesehen.`
				: 'hat das Protokoll angesehen.',
		'kind-protokoll-freigegeben': (e) =>
			`hat das Protokoll von ${kindTeil(e, 'dativ')} für die Familie freigegeben.`,
		'kind-protokoll-zurueckgenommen': (e) =>
			`hat die Freigabe des Protokolls von ${kindTeil(e, 'dativ')} zurückgenommen.`,
		'kind-protokoll-geschickt': (e) => `hat das Protokoll von ${kindTeil(e, 'dativ')} verschickt.`,
		'protokoll-archiv-heruntergeladen': () => 'hat das Protokoll-Archiv heruntergeladen.',
		'protokoll-archiv-geloescht': () => 'hat das Protokoll-Archiv gelöscht.'
	};
	return `${e.werName} ${saetze[e.aktion](e)}`;
}

/** Kurzform je Aktion für Bündel, ohne Kind, z. B. „eine Notfallkarte geöffnet“. */
const BUENDEL_PHRASEN: Partial<Record<ProtokollAktion, string>> = {
	'notfallkarte-geoeffnet': 'eine Notfallkarte geöffnet',
	'abzeichen-vergeben': 'ein Abzeichen vergeben',
	'abzeichen-entfernt': 'ein Abzeichen abgenommen',
	'kueche-namen-angesehen': 'die Namen zu den Allergien in der Küchenübersicht angesehen',
	'abholung-angesehen': 'eine Abholung angesehen',
	'hinweis-geaendert': 'einen Hinweis für die Leitung geändert',
	'vorschlag-gemacht': 'einen Vorschlag gemacht',
	'kind-angelegt': 'ein Kind angelegt',
	'einladung-erstellt': 'eine Einladung erstellt',
	'gruppencode-erstellt': 'einen Gruppen-Code erstellt',
	'anmeldung-bestaetigt': 'eine Anmeldung bestätigt',
	'anmeldung-abgelehnt': 'eine Anmeldung abgelehnt',
	'wechsel-vorgeschlagen': 'einen Gruppenwechsel vorgeschlagen',
	'wechsel-angenommen': 'einen Gruppenwechsel angenommen',
	'wechsel-abgelehnt': 'einen Gruppenwechsel abgelehnt',
	'wechsel-zurueckgezogen': 'einen Gruppenwechsel zurückgezogen',
	'aus-gruppe-genommen': 'ein Kind aus einer Gruppe genommen',
	'nicht-mehr-dabei': 'ein Kind als nicht mehr dabei gemeldet',
	'gruppe-bearbeitet': 'eine Gruppe bearbeitet',
	'kind-zugeordnet': 'ein Kind einer Gruppe zugeordnet',
	'kind-bearbeitet': 'Daten eines Kindes bearbeitet',
	'einwilligung-erteilt': 'eine Einwilligung erteilt',
	'einwilligung-widerrufen': 'eine Einwilligung widerrufen',
	'vorschlag-bestaetigt': 'einen Vorschlag bestätigt',
	'vorschlag-abgelehnt': 'einen Vorschlag abgelehnt',
	'kind-angemeldet': 'ein Kind angemeldet',
	'einladung-eingeloest': 'eine Einladung eingelöst',
	'elternteil-eingeladen': 'ein Elternteil eingeladen',
	'loeschung-beantragt': 'eine Löschung beantragt',
	'daten-bestaetigt': 'Daten bestätigt',
	'sichtbarkeit-geaendert': 'eine Sichtbarkeit geändert',
	'gruppe-angelegt': 'eine Gruppe angelegt',
	'person-angelegt': 'eine Person angelegt',
	'info-eingeladen': 'Eltern eingeladen',
	'info-geaendert': 'eine Sicht geändert',
	'info-geloest': 'eine Kopplung gelöst',
	'info-anmerkung': 'eine Anmerkung gesetzt',
	'info-anmerkung-geloescht': 'eine Anmerkung gelöscht',
	'protokoll-angesehen': 'das Protokoll angesehen'
};

/** Kurzform für Bündel: „hat 14× eine Notfallkarte geöffnet“ (ohne Kind). */
export function buendelSatz(aktion: ProtokollAktion, anzahl: number): string {
	const phrase = BUENDEL_PHRASEN[aktion] ?? aktion.replace(/-/g, ' ');
	return `hat ${anzahl}× ${phrase}`;
}

export type ProtokollFilter = {
	personId?: string; // e.wer
	kindId?: string;
	gruppeId?: string; // e.gruppeIds enthält sie ODER e.gruppeId === sie
	zeitraum: 'woche' | 'monat' | 'jahr'; // Untergrenze: stichtag − 7 Tage / − 30 Tage / − 1 Kalenderjahr, KEINE Obergrenze (neue Einträge tragen das echte Datum, siehe Zustandskette 11)
	nurHeikle: boolean;
};

/** Ist `jahr` ein Schaltjahr? */
function istSchaltjahr(jahr: number): boolean {
	return (jahr % 4 === 0 && jahr % 100 !== 0) || jahr % 400 === 0;
}

/**
 * `tag` minus `jahre` Kalenderjahre, über die Jahreszahl (keine 365-Tage-
 * Rechnung). Der 29.02. wird zum 28.02., außer das Zieljahr ist selbst ein
 * Schaltjahr (dann bleibt der 29.02. gültig).
 */
export function minusJahre(tag: string, jahre: number): string {
	const [j, m, t] = tag.split('-').map(Number);
	const zielJahr = j - jahre;
	const tagZiel = m === 2 && t === 29 && !istSchaltjahr(zielJahr) ? 28 : t;
	return `${String(zielJahr).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(tagZiel).padStart(2, '0')}`;
}

/** Grenze „1 Jahr live“: Tag des Eintrags ≥ stichtag − 1 Kalenderjahr (29.02. → 28.02.). Tag aus `zeit` per tagSchluessel. */
export function istLive(e: ProtokollEintrag, stichtag: string): boolean {
	return tagVon(e) >= minusJahre(stichtag, 1);
}

/** Nicht live und Tag ≥ stichtag − 4 Kalenderjahre (1 + 3). */
export function istArchiv(e: ProtokollEintrag, stichtag: string): boolean {
	return !istLive(e, stichtag) && tagVon(e) >= minusJahre(stichtag, 4);
}

/** Tag < stichtag − 4 Kalenderjahre: darf nach Bestätigung durch den Admin gelöscht werden. */
export function istLoeschbar(e: ProtokollEintrag, stichtag: string): boolean {
	return tagVon(e) < minusJahre(stichtag, 4);
}

/** Einträge vor der Grenze `geloeschtBis` (Tag, exklusiv) gelten als gelöscht. */
export function nichtGeloescht(e: ProtokollEintrag, geloeschtBis: string | undefined): boolean {
	return geloeschtBis === undefined || tagVon(e) >= geloeschtBis;
}

/** Filtert live-Einträge, neueste zuerst. */
export function protokollFiltern(
	eintraege: readonly ProtokollEintrag[],
	filter: ProtokollFilter,
	stichtag: string
): ProtokollEintrag[] {
	const liveGrenze = minusJahre(stichtag, 1);
	const zeitraumGrenze =
		filter.zeitraum === 'woche'
			? tagPlus(stichtag, -7)
			: filter.zeitraum === 'monat'
				? tagPlus(stichtag, -30)
				: liveGrenze;
	const untergrenze = zeitraumGrenze > liveGrenze ? zeitraumGrenze : liveGrenze;
	return eintraege
		.filter((e) => tagVon(e) >= untergrenze)
		.filter((e) => filter.personId === undefined || e.wer === filter.personId)
		.filter((e) => filter.kindId === undefined || e.kindId === filter.kindId)
		.filter(
			(e) =>
				filter.gruppeId === undefined ||
				e.gruppeIds?.includes(filter.gruppeId) ||
				e.gruppeId === filter.gruppeId
		)
		.filter((e) => !filter.nurHeikle || istHeikel(e.aktion))
		.sort((a, b) => b.zeit - a.zeit);
}

export type ProtokollZeile =
	| { art: 'einzeln'; eintrag: ProtokollEintrag; heikel: boolean }
	| {
			art: 'buendel';
			wer: string;
			werName: string;
			aktion: ProtokollAktion;
			tag: string;
			eintraege: ProtokollEintrag[];
	  };

/**
 * Bündelt (Spez. §6.1): Nicht heikle Einträge derselben Person mit derselben
 * Aktion am selben Tag werden ab 2 Stück zu einem Bündel (Reihenfolge: Zeit
 * des neuesten Eintrags). Heikle Einträge stehen immer einzeln. Eingabe neueste
 * zuerst, Ausgabe ebenso.
 */
export function protokollBuendeln(eintraege: readonly ProtokollEintrag[]): ProtokollZeile[] {
	const gruppen = new Map<string, ProtokollEintrag[]>();
	for (const e of eintraege) {
		if (istHeikel(e.aktion)) continue;
		const schluessel = `${e.wer}|${e.aktion}|${tagVon(e)}`;
		const liste = gruppen.get(schluessel);
		if (liste) liste.push(e);
		else gruppen.set(schluessel, [e]);
	}

	const zeilen: ProtokollZeile[] = [];
	for (const e of eintraege) {
		if (istHeikel(e.aktion)) {
			zeilen.push({ art: 'einzeln', eintrag: e, heikel: true });
			continue;
		}
		const schluessel = `${e.wer}|${e.aktion}|${tagVon(e)}`;
		const gruppe = gruppen.get(schluessel)!;
		// Nur beim ersten (= neuesten) Eintrag der Gruppe eine Zeile erzeugen.
		if (gruppe[0] !== e) continue;
		if (gruppe.length >= 2) {
			zeilen.push({
				art: 'buendel',
				wer: e.wer,
				werName: e.werName,
				aktion: e.aktion,
				tag: tagVon(e),
				eintraege: gruppe
			});
		} else {
			zeilen.push({ art: 'einzeln', eintrag: e, heikel: false });
		}
	}
	return zeilen;
}

const zeileTag = (z: ProtokollZeile): string => (z.art === 'buendel' ? z.tag : tagVon(z.eintrag));

/** Zeilen nach Tag gruppiert für die Zeitleiste: [{ tag, zeilen }], neueste zuerst. */
export function nachTag(zeilen: ProtokollZeile[]): { tag: string; zeilen: ProtokollZeile[] }[] {
	const ergebnis: { tag: string; zeilen: ProtokollZeile[] }[] = [];
	for (const z of zeilen) {
		const tag = zeileTag(z);
		const letzte = ergebnis.at(-1);
		if (letzte && letzte.tag === tag) letzte.zeilen.push(z);
		else ergebnis.push({ tag, zeilen: [z] });
	}
	return ergebnis;
}
