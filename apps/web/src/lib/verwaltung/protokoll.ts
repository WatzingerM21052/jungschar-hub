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
 * Gruppe aus dem Schnappschuss (`gruppeName`, Paket 6, Fix-Runde 1): bleibt
 * auch nach einer gelöschten/aufgelösten Gruppe lesbar. Ältere Einträge ohne
 * Schnappschuss (vor Paket 6) fallen auf den live-Resolver `gruppenName`
 * zurück, ganz ohne `gruppeId` steht „eine Gruppe“.
 */
function gruppeTeil(e: ProtokollEintrag, gruppenName: (id: string) => string): string {
	if (e.gruppeName) return e.gruppeName;
	if (e.gruppeId) return gruppenName(e.gruppeId);
	return 'eine Gruppe';
}

/**
 * Ein ganzer deutscher Satz je Eintrag (Spez. §6, nie der Inhalt: nur Person,
 * Aktion, Kind und Gruppe). Kind mit Gruppen in Klammern aus dem Schnappschuss
 * (`kindName`, `gruppenNamen`), Zielperson aus `zielPersonName`, eine Gruppe
 * ohne Kind zuerst aus `gruppeName` (Schnappschuss), sonst über den Parameter
 * `gruppenName` (live, für ältere Einträge ohne Schnappschuss).
 */
export function protokollSatz(e: ProtokollEintrag, gruppenName: (id: string) => string): string {
	const gruppe = (e: ProtokollEintrag) => gruppeTeil(e, gruppenName);
	/** „ in die Gruppe Adler“ u. ä., wenn der Eintrag eine Gruppe nennt (ältere Einträge: leer). */
	const inGruppe = (e: ProtokollEintrag, vor: string) =>
		e.gruppeId || e.gruppeName ? `${vor} ${gruppe(e)}` : '';
	/** „das Abzeichen „Lager““, ältere Einträge ohne Schnappschuss: „ein Abzeichen“. */
	const abzeichen = (e: ProtokollEintrag) =>
		e.abzeichenName ? `das Abzeichen „${e.abzeichenName}“` : 'ein Abzeichen';
	/** „ (GL → Verantwortliche*r)“, ältere Einträge: leer. */
	const klammer = (e: ProtokollEintrag) => (e.aenderung ? ` (${e.aenderung})` : '');
	const saetze: Record<ProtokollAktion, (e: ProtokollEintrag) => string> = {
		'notfallkarte-geoeffnet': (e) => `hat die Notfallkarte von ${kindTeil(e, 'dativ')} geöffnet.`,
		'abzeichen-vergeben': (e) => `hat ${kindTeil(e, 'dativ')} ${abzeichen(e)} vergeben.`,
		'abzeichen-entfernt': (e) => `hat ${kindTeil(e, 'dativ')} ${abzeichen(e)} abgenommen.`,
		'kueche-namen-angesehen': (e) =>
			e.aktionName
				? `hat die Namen zu den Allergien in der Küchenübersicht von „${e.aktionName}“ angesehen.`
				: 'hat die Namen zu den Allergien in der Küchenübersicht angesehen.',
		'abholung-angesehen': (e) => `hat die Abholung von ${kindTeil(e, 'dativ')} angesehen.`,
		'hinweis-geaendert': (e) =>
			`hat den Hinweis für die Leitung von ${kindTeil(e, 'dativ')} geändert.`,
		'vorschlag-gemacht': (e) => `hat einen Vorschlag für ${kindTeil(e)} gemacht.`,
		'kind-angelegt': (e) => `hat ${kindTeil(e)} angelegt.`,
		'einladung-erstellt': (e) => `hat eine Einladung für ${kindTeil(e)} erstellt.`,
		'gruppencode-erstellt': (e) => `hat einen Gruppen-Code für die Gruppe ${gruppe(e)} erstellt.`,
		'anmeldung-bestaetigt': (e) => `hat die Anmeldung von ${kindTeil(e, 'dativ')} bestätigt.`,
		'aktion-angemeldet': (e) =>
			`hat ${kindTeil(e)}${e.aktionName ? ` zu „${e.aktionName}“` : ''} angemeldet.`,
		'aktion-abgemeldet': (e) =>
			`hat ${kindTeil(e)}${e.aktionName ? ` von „${e.aktionName}“` : ''} abgemeldet.`,
		'anmeldung-abgelehnt': (e) => `hat eine Anmeldung für die Gruppe ${gruppe(e)} abgelehnt.`,
		'wechsel-vorgeschlagen': (e) =>
			`hat einen Gruppenwechsel für ${kindTeil(e)}${inGruppe(e, ' in die Gruppe')} vorgeschlagen.`,
		'wechsel-angenommen': (e) =>
			`hat den Gruppenwechsel von ${kindTeil(e, 'dativ')}${inGruppe(e, ' in die Gruppe')} angenommen.`,
		'wechsel-abgelehnt': (e) =>
			`hat den Gruppenwechsel von ${kindTeil(e, 'dativ')}${inGruppe(e, ' in die Gruppe')} abgelehnt.`,
		'wechsel-zurueckgezogen': (e) =>
			`hat den vorgeschlagenen Gruppenwechsel von ${kindTeil(e, 'dativ')}${inGruppe(e, ' in die Gruppe')} zurückgezogen.`,
		'aus-gruppe-genommen': (e) => `hat ${kindTeil(e)} aus der Gruppe${inGruppe(e, '')} genommen.`,
		'nicht-mehr-dabei': (e) =>
			`hat ${kindTeil(e)}${inGruppe(e, ' in der Gruppe')} als nicht mehr dabei gemeldet.`,
		'gruppe-bearbeitet': (e) =>
			e.gruppeNameVorher
				? `hat die Gruppe ${e.gruppeNameVorher} in ${gruppe(e)} umbenannt.`
				: `hat die Gruppe ${gruppe(e)} bearbeitet.`,
		'kind-zugeordnet': (e) =>
			e.gruppeId
				? `hat ${kindTeil(e)} der Gruppe ${gruppe(e)} zugeordnet.`
				: `hat ${kindTeil(e)} einer Gruppe zugeordnet.`,
		'kind-bearbeitet': (e) => `hat die Daten von ${kindTeil(e, 'dativ')} bearbeitet.`,
		'einwilligung-erteilt': (e) => `hat eine Einwilligung für ${kindTeil(e)} erteilt.`,
		'einwilligung-widerrufen': (e) => `hat eine Einwilligung für ${kindTeil(e)} widerrufen.`,
		// Design-Runde D2: nie mit den Punkten, die stehen nur im Datensatz.
		'foto-zustimmung-geaendert': (e) => `hat die Foto-Zustimmung für ${kindTeil(e)} geändert.`,
		'vorschlag-bestaetigt': (e) => `hat einen Vorschlag für ${kindTeil(e)} bestätigt.`,
		'vorschlag-abgelehnt': (e) => `hat einen Vorschlag für ${kindTeil(e)} abgelehnt.`,
		'kind-angemeldet': (e) => `hat ein Kind für die Gruppe ${gruppe(e)} angemeldet.`,
		'einladung-eingeloest': (e) => `hat die Einladung von ${kindTeil(e, 'dativ')} eingelöst.`,
		'elternteil-eingeladen': (e) => `hat ein Elternteil zu ${kindTeil(e, 'dativ')} eingeladen.`,
		'loeschung-beantragt': (e) => `hat die Löschung von ${kindTeil(e, 'dativ')} beantragt.`,
		'daten-bestaetigt': (e) => `hat die Daten von ${kindTeil(e, 'dativ')} bestätigt.`,
		'sichtbarkeit-geaendert': (e) => `hat die Sichtbarkeit für ${kindTeil(e)} geändert.`,
		'gruppe-angelegt': (e) => `hat die Gruppe ${gruppe(e)} angelegt.`,
		'gruppe-geloescht': (e) => `hat die Gruppe ${gruppe(e)} gelöscht.`,
		'gruppe-aufgeloest': (e) => `hat die Gruppe ${gruppe(e)} aufgelöst.`,
		'gl-ernannt': (e) => `hat ${zielPersonTeil(e)} zur GL der Gruppe ${gruppe(e)} ernannt.`,
		'gl-entfernt': (e) => `hat ${zielPersonTeil(e)} als GL der Gruppe ${gruppe(e)} entfernt.`,
		'person-angelegt': (e) => `hat ${zielPersonTeil(e)} als Person angelegt.`,
		'rolle-genommen': (e) => `hat ${zielPersonTeil(e, 'dativ')} die Leitungsrolle genommen.`,
		'stufe-geaendert': (e) =>
			`hat die Stufe von ${zielPersonTeil(e, 'dativ')} geändert${klammer(e)}.`,
		'loeschung-bestaetigt': (e) => `hat die Löschung von ${kindTeil(e, 'dativ')} bestätigt.`,
		'loeschung-abgelehnt': (e) => `hat die Löschung von ${kindTeil(e, 'dativ')} abgelehnt.`,
		'kind-geloescht': (e) => `hat ${kindTeil(e)} gelöscht.`,
		wiederhergestellt: (e) =>
			e.kindId
				? `hat ${kindTeil(e)} wiederhergestellt.`
				: e.gruppeId
					? `hat die Gruppe ${gruppe(e)} wiederhergestellt.`
					: 'hat eine Löschung wiederhergestellt.',
		'aufloesung-beantragt': (e) => `hat die Auflösung der Gruppe ${gruppe(e)} beantragt.`,
		'aufloesung-bestaetigt': (e) => `hat die Auflösung der Gruppe ${gruppe(e)} bestätigt.`,
		'aufloesung-zurueckgezogen': (e) => `hat die Auflösung der Gruppe ${gruppe(e)} zurückgezogen.`,
		'massen-loeschung': (e) => `hat die Gruppe ${gruppe(e)} samt Kindern gelöscht.`,
		'ohne-elternkonto-gesetzt': (e) =>
			`hat „Ohne Konto der Erziehungsberechtigten“ für ${kindTeil(e)} eingeschaltet.`,
		'ohne-elternkonto-entfernt': (e) =>
			`hat „Ohne Konto der Erziehungsberechtigten“ für ${kindTeil(e)} ausgeschaltet.`,
		'papier-hochgeladen': (e) => `hat eine Papier-Erklärung für ${kindTeil(e)} hochgeladen.`,
		'papier-ersetzt': (e) => `hat eine Papier-Erklärung für ${kindTeil(e)} ersetzt.`,
		'papier-geloescht': (e) => `hat eine Papier-Erklärung für ${kindTeil(e)} gelöscht.`,
		'papier-widerrufen': (e) => `hat eine Papier-Erklärung für ${kindTeil(e)} widerrufen.`,
		'rechte-geaendert': (e) =>
			`hat die Rechte von ${zielPersonTeil(e, 'dativ')} geändert${klammer(e)}.`,
		'minis-vergeben': (e) => `hat ${zielPersonTeil(e)} die Minis-Verantwortung gegeben.`,
		'minis-entzogen': (e) => `hat ${zielPersonTeil(e, 'dativ')} die Minis-Verantwortung entzogen.`,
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
		'protokoll-archiv-geloescht': () => 'hat das Protokoll-Archiv gelöscht.',
		// Paket 7: Admin-Übergabe (Zielperson = wer zusätzlich Admin werden soll).
		'uebergabe-beantragt': (e) => `hat beantragt, dass ${zielPersonTeil(e)} zusätzlich Admin wird.`,
		'uebergabe-bestaetigt': (e) =>
			`hat den Antrag bestätigt, dass ${zielPersonTeil(e)} zusätzlich Admin wird.`,
		'uebergabe-zurueckgezogen': (e) =>
			`hat den Antrag zurückgezogen, dass ${zielPersonTeil(e)} zusätzlich Admin wird.`,
		'uebergabe-widersprochen': (e) =>
			`hat dem Antrag widersprochen, dass ${zielPersonTeil(e)} zusätzlich Admin wird.`,
		'uebergabe-vollzogen': (e) =>
			`hat ${zielPersonTeil(e)} zusätzlich zum Admin gemacht, weil niemand widersprochen hat.`,
		'uebergabe-verfallen': (e) =>
			`hat den Antrag, dass ${zielPersonTeil(e)} zusätzlich Admin wird, als verfallen beendet.`,
		'uebergabe-beendet': (e) =>
			`hat den Antrag, dass ${zielPersonTeil(e)} zusätzlich Admin wird, beendet, weil sich die Rolle einer beteiligten Person geändert hat.`,
		'uebergabe-sperre-aufgehoben': (e) =>
			`hat die Sperre nach dem Widerspruch zum Antrag für ${zielPersonTeil(e)} aufgehoben.`,
		'admin-herabgestuft': (e) =>
			`hat ${zielPersonTeil(e)} vom Admin auf „Verantwortliche*r“ herabgestuft.`,
		'ursprung-weitergegeben': (e) =>
			`hat die Ursprungs-Rolle an ${zielPersonTeil(e)} weitergegeben.`,
		'ursprung-hinzugefuegt': (e) =>
			`hat ${zielPersonTeil(e)} zusätzlich zum Ursprungs-Admin gemacht.`,
		'ursprung-abgegeben': () => 'hat die eigene Ursprungs-Rolle abgegeben.',
		'uebergabe-zugestimmt': (e) =>
			`hat dem Antrag sofort zugestimmt, ${zielPersonTeil(e)} ist jetzt zusätzlich Admin.`,
		'admin-ernannt': (e) => `hat ${zielPersonTeil(e)} zum Admin gemacht.`,
		'termin-geloescht': (e) =>
			`hat einen Termin der Gruppe ${gruppe(e)} gelöscht (steht im Archiv).`,
		'gruppeninfo-zurueckgezogen': (e) =>
			`hat eine Info an die Gruppe ${gruppe(e)} zurückgezogen (steht im Archiv).`,
		'elternbrief-zurueckgezogen': () => 'hat einen Elternbrief zurückgezogen (steht im Archiv).',
		'fundstueck-ausgetragen': () => 'hat ein Fundstück ausgetragen (steht im Archiv).',
		// Echte Konten (Entscheidung 0027).
		'album-geloescht': () => 'hat ein Album gelöscht.',
		'album-zurueckgeholt': () => 'hat ein gelöschtes Album zurückgeholt.',
		'anhang-geloescht': () => 'hat einen Anhang gelöscht.',
		'anhang-zurueckgeholt': () => 'hat einen gelöschten Anhang zurückgeholt.',
		'erkennung-ausgeschaltet': () => 'hat Fotos zum Erkennen ausgeschaltet.',
		'erkennung-eingeschaltet': () => 'hat Fotos zum Erkennen eingeschaltet.',
		'fotos-ausgeschaltet': () => 'hat Fotos in Alben ausgeschaltet.',
		'fotos-eingeschaltet': () => 'hat Fotos in Alben eingeschaltet.',
		'fotos-freigabe-zurueck': () => 'hat die Freigabe von Fotos zurückgenommen.',
		'fotos-freigegeben': () => 'hat Fotos freigegeben.',
		'fotos-geloescht': () => 'hat Fotos gelöscht.',
		'fotos-zurueckgeholt': () => 'hat gelöschte Fotos zurückgeholt.',
		'anfrage-gestellt': (e) => `hat eine Anfrage an die Gruppe ${gruppe(e)} geschickt.`,
		'endgueltig-geloescht': (e) =>
			`hat ${e.gruppeId && !e.kindId ? `die Gruppe ${gruppe(e)}` : kindTeil(e)} endgültig gelöscht.`,
		'loeschung-zurueckgezogen': (e) => `hat den Antrag zurückgezogen, ${kindTeil(e)} zu löschen.`,
		'papierkorb-frist': (e) => `hat die Frist im Papierkorb für ${kindTeil(e)} geändert.`,
		'papierkorb-fristen': () => 'hat die Fristen für den Papierkorb geändert.',
		'einladung-zurueckgezogen': () => 'hat eine Einladung zurückgezogen.',
		'elternbrief-geschickt': () => 'hat einen Elternbrief geschickt.',
		'fundstueck-geloescht': () => 'hat ein Fundstück gelöscht.',
		'fundstueck-zurueckgeholt': () => 'hat ein Fundstück ins Fundbüro zurückgeholt.',
		'info-geschickt': () => 'hat eine Info an die Familien geschickt.',
		'konto-entfernt': () => 'hat ein Konto gelöscht.',
		'kueche-karte-angesehen': (e) =>
			`hat für die Küche${e.aktionName ? ` von „${e.aktionName}“` : ''} die Angaben zum Essen von ${kindTeil(e, 'dativ')} angesehen.`,
		'leitung-beigetreten': (e) =>
			`hat eine Einladung in die Leitung${inGruppe(e, ' der Gruppe')} angenommen.`,
		'leitung-eingeladen': (e) =>
			`hat jemanden in die Leitung${inGruppe(e, ' der Gruppe')} eingeladen.`,
		'minis-gruppe-gesetzt': (e) =>
			e.gruppeId
				? `hat die Gruppe ${gruppe(e)} als Minis festgelegt.`
				: 'hat festgelegt, dass keine Gruppe die Minis sind.',
		'notfallkarte-gespeichert': (e) =>
			`hat die Notfallkarte von ${kindTeil(e, 'dativ')} ausgefüllt.`,
		'passwort-link-erstellt': (e) =>
			`hat ${zielPersonTeil(e, 'dativ')} einen Link für ein neues Passwort erstellt.`,
		'passwort-link-verwendet': () => 'hat über einen Link ein neues Passwort gesetzt.',
		'post-zurueckgezogen': () =>
			'hat eine Nachricht an die Familien zurückgezogen (steht im Archiv).',
		'rollen-geaendert': (e) => `hat die Rollen von ${zielPersonTeil(e, 'dativ')} geändert.`,
		'wieder-dabei': (e) => `hat ${kindTeil(e)} als wieder dabei gemeldet.`,
		unbekannt: () => 'hat etwas geändert.'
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
	'aktion-angemeldet': 'zu einer Aktion angemeldet',
	'aktion-abgemeldet': 'von einer Aktion abgemeldet',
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
	'foto-zustimmung-geaendert': 'eine Foto-Zustimmung geändert',
	'vorschlag-bestaetigt': 'einen Vorschlag bestätigt',
	'vorschlag-abgelehnt': 'einen Vorschlag abgelehnt',
	'kind-angemeldet': 'ein Kind angemeldet',
	'einladung-eingeloest': 'eine Einladung eingelöst',
	'elternteil-eingeladen': 'ein Elternteil eingeladen',
	'loeschung-beantragt': 'eine Löschung beantragt',
	'loeschung-abgelehnt': 'eine Löschung abgelehnt',
	'daten-bestaetigt': 'Daten bestätigt',
	'sichtbarkeit-geaendert': 'eine Sichtbarkeit geändert',
	'gruppe-angelegt': 'eine Gruppe angelegt',
	'person-angelegt': 'eine Person angelegt',
	'aufloesung-beantragt': 'eine Auflösung beantragt',
	'aufloesung-zurueckgezogen': 'eine Auflösung zurückgezogen',
	'papier-hochgeladen': 'eine Papier-Erklärung hochgeladen',
	'papier-ersetzt': 'eine Papier-Erklärung ersetzt',
	'papier-widerrufen': 'eine Papier-Erklärung widerrufen',
	'trennen-eingeladen': 'einen Trennen-Link erstellt',
	'info-eingeladen': 'Eltern eingeladen',
	'info-geaendert': 'eine Sicht geändert',
	'info-geloest': 'eine Kopplung gelöst',
	'info-anmerkung': 'eine Anmerkung gesetzt',
	'info-anmerkung-geloescht': 'eine Anmerkung gelöscht',
	'protokoll-angesehen': 'das Protokoll angesehen',
	'album-geloescht': 'ein Album gelöscht',
	'album-zurueckgeholt': 'ein Album zurückgeholt',
	'anhang-geloescht': 'einen Anhang gelöscht',
	'anhang-zurueckgeholt': 'einen Anhang zurückgeholt',
	'erkennung-ausgeschaltet': 'Fotos zum Erkennen ausgeschaltet',
	'erkennung-eingeschaltet': 'Fotos zum Erkennen eingeschaltet',
	'fotos-ausgeschaltet': 'Fotos in Alben ausgeschaltet',
	'fotos-eingeschaltet': 'Fotos in Alben eingeschaltet',
	'fotos-freigabe-zurueck': 'eine Foto-Freigabe zurückgenommen',
	'fotos-freigegeben': 'Fotos freigegeben',
	'fotos-geloescht': 'Fotos gelöscht',
	'fotos-zurueckgeholt': 'Fotos zurückgeholt',
	'anfrage-gestellt': 'eine Anfrage geschickt',
	'einladung-zurueckgezogen': 'eine Einladung zurückgezogen',
	'elternbrief-geschickt': 'einen Elternbrief geschickt',
	'fundstueck-ausgetragen': 'ein Fundstück ausgetragen',
	'fundstueck-geloescht': 'ein Fundstück gelöscht',
	'fundstueck-zurueckgeholt': 'ein Fundstück zurückgeholt',
	'info-geschickt': 'eine Info an die Familien geschickt',
	'kueche-karte-angesehen': 'Angaben zum Essen für die Küche angesehen',
	'minis-gruppe-gesetzt': 'die Minis-Gruppe festgelegt',
	'notfallkarte-gespeichert': 'eine Notfallkarte ausgefüllt',
	'post-zurueckgezogen': 'eine Nachricht an die Familien zurückgezogen',
	'wieder-dabei': 'ein Kind als wieder dabei gemeldet',
	unbekannt: 'etwas geändert'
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
 * Rechnung). Das Abziehen auf den 28.02. ist **nur** nötig, wenn der 29.02.
 * im Zieljahr gar nicht existiert — also wenn das Zieljahr selbst **kein**
 * Schaltjahr ist (z. B. Stichtag 2026-02-29 minus 1 Jahr → 2025-02-28).
 * Bleibt das Zieljahr dagegen ein Schaltjahr (z. B. 2028-02-29 minus 4 Jahre
 * → 2024-02-29, 2024 ist ein Schaltjahr), gibt es den 29.02. dort wirklich
 * und wird unverändert übernommen.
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
